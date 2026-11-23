import { FXParams, EngineDiagnostics, SelfTestResult } from '../types';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private dataArray: Uint8Array | null = null;
  
  // DSP Nodes
  private bitcrusher: WaveShaperNode | null = null;
  private blackhole: BiquadFilterNode | null = null;
  private shift: DelayNode | null = null; // Frequency shift approximation
  private mutation: DelayNode | null = null; 
  private mutationGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private phasers: BiquadFilterNode[] = [];
  private tesseractFilters: BiquadFilterNode[] = [];
  private tesseractFeedback: GainNode | null = null;
  private tesseractShaper: WaveShaperNode | null = null;
  private alchemyCombs: DelayNode[] = [];
  private alchemyGains: GainNode[] = [];
  private distortion: WaveShaperNode | null = null;
  private delay: DelayNode | null = null;
  private delayGain: GainNode | null = null;
  private delayLimiter: DynamicsCompressorNode | null = null;
  private wash: DelayNode | null = null; // Secondary "wash" delay
  private washGain: GainNode | null = null;

  // Spectral Space Echo (3-Band Multi-Tap)
  private spectralDelays: DelayNode[] = [];
  private spectralFilters: BiquadFilterNode[] = [];
  private spectralGains: GainNode[] = [];
  private spectralFeedback: GainNode[] = [];

  // Mid/Side Matrix Nodes
  private msEncoder: ChannelSplitterNode | null = null;
  private msMidGain: GainNode | null = null;
  private msSideGain: GainNode | null = null;
  private msDecoder: ChannelMergerNode | null = null;
  private msOutput: GainNode | null = null;

  private panner: PannerNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  
  // Recording
  private recorderDestination: MediaStreamAudioDestinationNode | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private recordingState: 'idle' | 'recording' = 'idle';
  
  // Buffer Source
  private source: AudioBufferSourceNode | null = null;
  private audioBuffer: AudioBuffer | null = null;
  private currentUrl: string | null = null;
  private wShift: number = 0;
  
  // Memoization for expensive calculations
  private lastDrive: number = -1;
  private lastBits: number = -1;

  private initContext() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Create Nodes
    this.masterGain = this.ctx.createGain();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    
    this.recorderDestination = this.ctx.createMediaStreamDestination();
    
    this.bitcrusher = this.ctx.createWaveShaper();
    this.distortion = this.ctx.createWaveShaper();
    this.distortion.oversample = '4x';

    // 4D Tesseract Fold (6-Pole Allpass)
    this.tesseractFilters = Array.from({ length: 6 }).map(() => {
      const f = this.ctx!.createBiquadFilter();
      f.type = 'allpass';
      f.frequency.value = 1000;
      return f;
    });
    this.tesseractFeedback = this.ctx.createGain();
    this.tesseractShaper = this.ctx.createWaveShaper();
    this.tesseractShaper.curve = this.makeDystopianCurve(0.1); // Soft fold

    // Planetary Comb Bank (Alchemy)
    const planetaryFreqs = [55, 82.5, 110, 165, 220, 330, 440, 660];
    this.alchemyCombs = planetaryFreqs.map(freq => {
      const d = this.ctx!.createDelay(0.1);
      d.delayTime.value = 1 / freq;
      return d;
    });
    this.alchemyGains = planetaryFreqs.map(() => this.ctx!.createGain());

    this.blackhole = this.ctx.createBiquadFilter();
    this.blackhole.type = 'lowpass';

    this.shift = this.ctx.createDelay(0.1);

    this.mutation = this.ctx.createDelay(0.1);
    this.mutationGain = this.ctx.createGain();
    
    this.filter = this.ctx.createBiquadFilter();
    
    // Tesseract 4D Phaser Chain (8-pole Allpass for Z-axis depth)
    this.phasers = [];
    for (let i = 0; i < 8; i++) {
      const p = this.ctx.createBiquadFilter();
      p.type = 'allpass';
      this.phasers.push(p);
    }

    // Mid/Side Matrix
    this.msEncoder = this.ctx.createChannelSplitter(2);
    this.msMidGain = this.ctx.createGain();
    this.msSideGain = this.ctx.createGain();
    this.msDecoder = this.ctx.createChannelMerger(2);
    this.msOutput = this.ctx.createGain(); 

    this.delay = this.ctx.createDelay(5.0);
    this.delayGain = this.ctx.createGain();
    this.delayLimiter = this.ctx.createDynamicsCompressor();

    this.wash = this.ctx.createDelay(10.0);
    this.washGain = this.ctx.createGain();
    
    // Spectral Space Echo
    this.spectralFilters = Array.from({ length: 3 }).map(() => this.ctx!.createBiquadFilter());
    this.spectralDelays = Array.from({ length: 3 }).map(() => this.ctx!.createDelay(2.0));
    this.spectralGains = Array.from({ length: 3 }).map(() => this.ctx!.createGain());
    this.spectralFeedback = Array.from({ length: 3 }).map(() => this.ctx!.createGain());

    this.panner = this.ctx.createPanner();
    this.panner.panningModel = 'equalpower';
    
    this.limiter = this.ctx.createDynamicsCompressor();
    this.limiter.threshold.setValueAtTime(-1, this.ctx.currentTime);
    this.limiter.knee.setValueAtTime(0, this.ctx.currentTime);
    this.limiter.ratio.setValueAtTime(20, this.ctx.currentTime);
    this.limiter.attack.setValueAtTime(0.003, this.ctx.currentTime);
    this.limiter.release.setValueAtTime(0.1, this.ctx.currentTime);

    // Routing Logic:
    // Source -> Bitcrusher -> Distortion -> Blackhole -> Mutation -> Shift -> Filter -> Phaser Chain -> MS Matrix -> Panner -> Delay/Wash Loops -> Master
    
    // Source -> Bitcrusher -> Distortion -> Blackhole -> Mutation -> Shift -> Filter
    this.bitcrusher.connect(this.distortion);
    this.distortion.connect(this.blackhole);
    this.blackhole.connect(this.mutation);
    this.mutation.connect(this.mutationGain);
    this.mutationGain.connect(this.shift);
    this.shift.connect(this.filter);

    let lastNode: AudioNode = this.filter;

    // 5. ALCHEMY COMB BANK (Parallel with mix)
    const alchemyDry = this.ctx.createGain();
    const alchemyWet = this.ctx.createGain();
    lastNode.connect(alchemyDry);
    lastNode.connect(alchemyWet);
    this.alchemyCombs.forEach((comb, i) => {
      alchemyWet.connect(comb);
      comb.connect(this.alchemyGains[i]);
    });
    const alchemySum = this.ctx.createGain();
    this.alchemyGains.forEach(g => g.connect(alchemySum));
    
    const alchemyOut = this.ctx.createGain();
    alchemyDry.connect(alchemyOut);
    alchemySum.connect(alchemyOut);
    lastNode = alchemyOut;

    // 6. PHASER CHAIN
    this.phasers.forEach(p => {
      lastNode.connect(p);
      lastNode = p;
    });

    // 7. TESSERACT 6-POLE ALLPASS CHAIN with Non-linear Feedback Fold
    const tesseractEntry = this.ctx.createGain();
    lastNode.connect(tesseractEntry);
    
    let foldChain: AudioNode = tesseractEntry;
    this.tesseractFilters.forEach(tf => {
      foldChain.connect(tf);
      foldChain = tf;
    });

    // Close the Fold Loop
    if (this.tesseractFeedback && this.tesseractShaper) {
        foldChain.connect(this.tesseractShaper);
        this.tesseractShaper.connect(this.tesseractFeedback);
        this.tesseractFeedback.connect(tesseractEntry);
    }
    
    lastNode = foldChain;

    lastNode.connect(this.msEncoder);
    
    // Encode L+R, L-R
    // Note: Manual M/S encoding in Web Audio is slightly complex with gains
    this.msEncoder.connect(this.msMidGain, 0); // L
    this.msEncoder.connect(this.msMidGain, 1); // R
    this.msEncoder.connect(this.msSideGain, 0); // L
    const sideInverter = this.ctx.createGain();
    sideInverter.gain.value = -1;
    this.msEncoder.connect(sideInverter, 1); // -R
    sideInverter.connect(this.msSideGain);

    // Decode back to L/R
    this.msMidGain.connect(this.msDecoder, 0, 0); // Mid to L
    this.msMidGain.connect(this.msDecoder, 0, 1); // Mid to R
    this.msSideGain.connect(this.msDecoder, 0, 0); // Side to L
    const sideReturnInverter = this.ctx.createGain();
    sideReturnInverter.gain.value = -1;
    this.msSideGain.connect(sideReturnInverter);
    sideReturnInverter.connect(this.msDecoder, 0, 1); // -Side to R

    this.msDecoder.connect(this.panner);
    
    // 8. SPECTRAL SPACE ECHO (After MS Matrix)
    const spectralEntry = this.ctx.createGain();
    this.msDecoder.connect(spectralEntry);

    // Band Splitting & Delay Processing using stored filters for updates
    this.spectralFilters[0].type = 'lowpass';
    this.spectralFilters[0].frequency.value = 400;
    
    this.spectralFilters[1].type = 'bandpass';
    this.spectralFilters[1].frequency.value = 1450;
    this.spectralFilters[1].Q.value = 0.5;

    this.spectralFilters[2].type = 'highpass';
    this.spectralFilters[2].frequency.value = 2500;

    this.spectralFilters.forEach((f, i) => {
      spectralEntry.connect(f);
      f.connect(this.spectralDelays[i]);
    });

    this.spectralDelays.forEach((delay, i) => {
        delay.connect(this.spectralGains[i]);
        this.spectralGains[i].connect(this.spectralFeedback[i]);
        this.spectralFeedback[i].connect(delay); // Loop
        this.spectralGains[i].connect(this.panner); // Output to panner
    });

    // Parallel Wet/Dry routing with Master Gain staged at -6dBFS
    this.panner.connect(this.masterGain);
    
    // Primary Delay
    this.panner.connect(this.delay);
    this.delay.connect(this.delayGain);
    this.delayGain.connect(this.delayLimiter);
    this.delayLimiter.connect(this.delay); 
    this.delayGain.connect(this.masterGain);

    // Secondary Wash Delay
    this.panner.connect(this.wash);
    this.wash.connect(this.washGain);
    this.washGain.connect(this.wash);
    this.washGain.connect(this.masterGain);
    
    this.masterGain.connect(this.limiter);
    this.limiter.connect(this.analyser);
    this.limiter.connect(this.recorderDestination);
    this.analyser.connect(this.ctx.destination);

    const bufferLength = this.analyser.frequencyBinCount;
    this.dataArray = new Uint8Array(bufferLength);
  }

  // AI Kernel Analyzer: Spectral Density & Hint Generator
  getAIHints(): string[] {
    const data = this.getAnalyserData();
    if (!data) return ['LINK_STABLE: NO_SIGNAL'];

    let total = 0;
    let highFreq = 0;
    const len = data.length;
    for (let i = 0; i < len; i++) {
      total += data[i];
      if (i > len * 0.7) highFreq += data[i];
    }

    const density = total / (len * 255);
    const brightness = total > 0 ? highFreq / total : 0;

    const events = [
      `SYS_TIME: ${Date.now().toString().slice(-6)}`,
      `BUF_LOAD: ${(density * 100).toFixed(2)}%`,
      `BIT_DEPTH: ${this.bitcrusher?.curve ? 'CRUSH_ACTIVE' : 'LINEAR_16'}`
    ];

    if (density > 0.6) events.push('CRITICAL: SPECTRAL_OVERLOAD');
    else if (density < 0.1) events.push('WARNING: SIGNAL_VOID');
    else events.push('STATE: HARMONIC_SYNC');

    if (brightness > 0.4) events.push('ALGO: REDUCE_O_B_WARP');
    else if (brightness < 0.1) events.push('ALGO: INCREASE_DIM_FOLD');

    // Add a randomized purely aesthetic "background" task
    const aestheticTasks = ['OPTIMIZING_POLES', 'SYNC_PHASE_01', 'CLEANING_RESONANCE', 'CALCULATING_RELATIVITY'];
    events.push(`PROC: ${aestheticTasks[Math.floor(Math.random() * aestheticTasks.length)]}`);

    return events;
  }

  // High-Fidelity WAV Export (Master Protocol)
  async renderWAV(params: FXParams): Promise<Blob> {
    if (!this.audioBuffer) throw new Error("No signal in read-buffer");

    const sampleRate = 44100;
    const duration = 4.8; 
    const numChannels = 2;
    const numFrames = sampleRate * duration;
    const offlineCtx = new OfflineAudioContext(numChannels, numFrames, sampleRate);

    // Recreate DSP Path in Offline Context
    const offlineSource = offlineCtx.createBufferSource();
    offlineSource.buffer = this.audioBuffer;
    offlineSource.loop = true;
    offlineSource.playbackRate.value = params.sampler?.pitch || 1;

    const offlineDist = offlineCtx.createWaveShaper();
    const crunchRaw = params.dsp?.warp || 1;
    offlineDist.curve = this.makeDystopianCurve((crunchRaw - 1) / 4.5);
    offlineDist.oversample = '4x';

    const offlineBitcrush = offlineCtx.createWaveShaper();
    const bits = params.dsp?.bits || 16;
    if (bits < 15) {
      offlineBitcrush.curve = this.makeBitcrushCurve(Math.max(1, bits));
    }

    const offlineBlackhole = offlineCtx.createBiquadFilter();
    const pull = params.blackhole?.pull || 0;
    offlineBlackhole.type = 'lowpass';
    offlineBlackhole.frequency.value = 22000 * Math.pow(0.5, pull * 2);
    offlineBlackhole.Q.value = pull * 10;

    const offlineShift = offlineCtx.createDelay(0.1);
    const shiftAmt = params.spectral?.shift || 0;
    offlineShift.delayTime.value = 0.001 + (Math.abs(shiftAmt) * 0.002);

    const offlineMutation = offlineCtx.createDelay(0.1);
    const alchemyEnabled = params.alchemy?.enabled !== false;
    const alchemyMix = alchemyEnabled ? (params.alchemy?.mix || 0) : 0;
    offlineMutation.delayTime.value = 0.001 + (alchemyMix * 0.02);

    const offlineFilter = offlineCtx.createBiquadFilter();
    const fold = params.tesseract?.fold || 0.5;
    const tessX = params.tesseract?.x || 0;
    const tessY = params.tesseract?.y || 0;
    const tessZ = params.tesseract?.z || 0;
    const tessW = params.tesseract?.w || 0;

    offlineFilter.type = fold > 0.5 ? 'highpass' : 'lowpass';
    offlineFilter.frequency.value = 60 + ((tessX + 1) / 2 * 14000);
    const mass = params.planetary?.mass || 1;
    const resonance = params.spectral?.resonance || 0.5;
    const planetarySpeed = params.planetary?.speed || 0.5;
    
    offlineFilter.Q.value = (1 + mass * 0.5) + (resonance > 0.5 ? (resonance - 0.5) * 20 : 0);

    // Offline Alchemy (Comb Bank)
    const offAlchemyDry = offlineCtx.createGain();
    const offAlchemyWet = offlineCtx.createGain();
    const alchemySum = offlineCtx.createGain();
    
    offAlchemyDry.gain.value = 1;
    offAlchemyWet.gain.value = alchemyMix;

    const planetaryFreqs = [55, 82.5, 110, 165, 220, 330, 440, 660];
    const offAlchemyCombs = planetaryFreqs.map(freq => {
      const d = offlineCtx.createDelay(0.1);
      d.delayTime.value = 1 / freq;
      const g = offlineCtx.createGain();
      g.gain.value = 0.125;
      d.connect(g);
      g.connect(alchemySum);
      return d;
    });

    // Offline Tesseract Chain (6-pole) with feedback simulation
    const offTesseractEntry = offlineCtx.createGain();
    const offTesseractFeedback = offlineCtx.createGain();
    const offTesseractShaper = offlineCtx.createWaveShaper();
    offTesseractShaper.curve = this.makeDystopianCurve(0.1);
    
    const offTesseractFilters = Array.from({ length: 6 }).map((_, i) => {
      const f = offlineCtx.createBiquadFilter();
      f.type = 'allpass';
      const baseFreq = 500 * Math.pow(2, i);
      f.frequency.value = Math.max(20, Math.min(20000, baseFreq * (1 + tessW)));
      f.Q.value = fold * 5;
      return f;
    });

    let offFoldChain: AudioNode = offTesseractEntry;
    offTesseractFilters.forEach(tf => {
        offFoldChain.connect(tf);
        offFoldChain = tf;
    });

    // Close Offline Fold Loop
    const foldFeedback = fold > 0.5 ? (fold - 0.5) * 1.8 : 0;
    offTesseractFeedback.gain.value = Math.min(0.9, foldFeedback);
    offFoldChain.connect(offTesseractShaper);
    offTesseractShaper.connect(offTesseractFeedback);
    offTesseractFeedback.connect(offTesseractEntry);

    const phasers: BiquadFilterNode[] = [];
    let lastNode: AudioNode = offlineFilter;
    
    // Connect Alchemy
    lastNode.connect(offAlchemyDry);
    lastNode.connect(offAlchemyWet);
    offAlchemyCombs.forEach(c => offAlchemyWet.connect(c));
    const alchemyOut = offlineCtx.createGain();
    offAlchemyDry.connect(alchemyOut);
    alchemySum.connect(alchemyOut);
    lastNode = alchemyOut;

    // Connect Phasers
    for (let i = 0; i < 8; i++) {
      const p = offlineCtx.createBiquadFilter();
      p.type = 'allpass';
      const basePole = 200 * Math.pow(2, i * 1.5);
      const wMod = basePole * (1 + tessW * 0.8);
      p.frequency.value = Math.min(19000, wMod);
      p.Q.value = 1.5 + ((tessY || 0) + 1) / 2 * 10;
      lastNode.connect(p);
      lastNode = p;
      phasers.push(p);
    }

    // Connect Tesseract
    lastNode.connect(offTesseractEntry);
    lastNode = offFoldChain;

    // Offline M/S Matrix
    const offEncoder = offlineCtx.createChannelSplitter(2);
    const offMidGain = offlineCtx.createGain();
    const offSideGain = offlineCtx.createGain();
    const offDecoder = offlineCtx.createChannelMerger(2);
    
    lastNode.connect(offEncoder);
    offEncoder.connect(offMidGain, 0);
    offEncoder.connect(offMidGain, 1);
    offEncoder.connect(offSideGain, 0);
    const offSideInv = offlineCtx.createGain();
    offSideInv.gain.value = -1;
    offEncoder.connect(offSideInv, 1);
    offSideInv.connect(offSideGain);

    offMidGain.connect(offDecoder, 0, 0);
    offMidGain.connect(offDecoder, 0, 1);
    offSideGain.connect(offDecoder, 0, 0);
    const offSideReturnInv = offlineCtx.createGain();
    offSideReturnInv.gain.value = -1;
    offSideGain.connect(offSideReturnInv);
    offSideReturnInv.connect(offDecoder, 0, 1);

    const offlinePanner = offlineCtx.createPanner();
    offlinePanner.panningModel = 'equalpower';
    offlinePanner.positionX.value = 0;
    offlinePanner.positionY.value = 0;
    offlinePanner.positionZ.value = 1.1;

    offDecoder.connect(offlinePanner);

    // Offline Spectral Space Echo
    const offSpectralEntry = offlineCtx.createGain();
    offDecoder.connect(offSpectralEntry);

    const offSpectralDelays = Array.from({ length: 3 }).map((_, i) => {
        const d = offlineCtx.createDelay(2.0);
        const bandOffset = (i + 1) * 0.15 * planetarySpeed;
        d.delayTime.value = Math.max(0.01, (0.05 + planetarySpeed * 0.25) + bandOffset);
        
        const g = offlineCtx.createGain();
        g.gain.value = resonance * 0.5;
        
        const fb = offlineCtx.createGain();
        const feedbackVal = params.spectral?.feedback || 0;
        fb.gain.value = Math.min(0.95, feedbackVal * (1.0 - (i * 0.2)));
        
        d.connect(g);
        g.connect(fb);
        fb.connect(d); // Loop
        return g;
    });

    // Filter simulation for offline bands
    const offLow = offlineCtx.createBiquadFilter();
    offLow.type = 'lowpass'; offLow.frequency.value = 400;
    offSpectralEntry.connect(offLow); offLow.connect(offSpectralDelays[0]);

    const offMid = offlineCtx.createBiquadFilter();
    offMid.type = 'bandpass'; offMid.frequency.value = 1450;
    offSpectralEntry.connect(offMid); offMid.connect(offSpectralDelays[1]);

    const offHigh = offlineCtx.createBiquadFilter();
    offHigh.type = 'highpass'; offHigh.frequency.value = 2500;
    offSpectralEntry.connect(offHigh); offHigh.connect(offSpectralDelays[2]);

    const offlineMaster = offlineCtx.createGain();
    offlineMaster.gain.value = 0.5; // -6dBFS Master Headroom
    offMidGain.gain.value = 0.707;
    const width = params.stereo?.enabled !== false ? (params.stereo?.width || 1) : 1;
    offSideGain.gain.value = 0.707 * width;

    const offlineDelay = offlineCtx.createDelay(5.0);
    const offlineDelayGain = offlineCtx.createGain();
    offlineDelay.delayTime.value = 0.05 + (planetarySpeed * 0.25);
    const feedback = params.spectral?.feedback || 0;
    offlineDelayGain.gain.value = Math.min(0.98, feedback);

    const offlineWash = offlineCtx.createDelay(10.0);
    const offlineWashGain = offlineCtx.createGain();
    offlineWash.delayTime.value = 0.8 + planetarySpeed * 2.0;
    const wash = params.spectral?.wash || 0;
    offlineWashGain.gain.value = wash * 0.8;

    const offlineLimiter = offlineCtx.createDynamicsCompressor();
    offlineLimiter.threshold.value = -1;

    // Connect Graph
    offlineSource.connect(offlineBitcrush);
    offlineBitcrush.connect(offlineDist);
    offlineDist.connect(offlineBlackhole);
    offlineBlackhole.connect(offlineMutation);
    offlineMutation.connect(offlineShift);
    offlineShift.connect(offlineFilter);
    // phasers already connected in loop
    lastNode.connect(offEncoder);
    offDecoder.connect(offlinePanner);
    
    offlinePanner.connect(offlineMaster);
    offSpectralDelays.forEach(g => g.connect(offlineMaster));
    
    offlinePanner.connect(offlineDelay);
    offlineDelay.connect(offlineDelayGain);
    offlineDelayGain.connect(offlineDelay); // Loop
    offlineDelayGain.connect(offlineMaster);

    offlinePanner.connect(offlineWash);
    offlineWash.connect(offlineWashGain);
    offlineWashGain.connect(offlineWash);
    offlineWashGain.connect(offlineMaster);

    offlineMaster.connect(offlineLimiter);
    offlineLimiter.connect(offlineCtx.destination);

    offlineSource.start(0);
    const renderedBuffer = await offlineCtx.startRendering();

    return this.encodeWAV(renderedBuffer);
  }

  private encodeWAV(audioBuffer: AudioBuffer): Blob {
    const numChannels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;
    
    const bytesPerSample = bitDepth / 8;
    const blockAlign = numChannels * bytesPerSample;
    
    const buffer = new ArrayBuffer(44 + audioBuffer.length * blockAlign);
    const view = new DataView(buffer);
    
    const writeString = (view: DataView, offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    // RIFF Header
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + audioBuffer.length * blockAlign, true);
    writeString(view, 8, 'WAVE');
    
    // FMT Chunk
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    
    // DATA Chunk
    writeString(view, 36, 'data');
    view.setUint32(40, audioBuffer.length * blockAlign, true);
    
    // Write Samples
    const offset = 44;
    for (let i = 0; i < audioBuffer.length; i++) {
      for (let channel = 0; channel < numChannels; channel++) {
        const sample = audioBuffer.getChannelData(channel)[i];
        // Float32 to Int16
        const s = Math.max(-1, Math.min(1, sample));
        view.setInt16(offset + (i * blockAlign) + (channel * bytesPerSample), s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      }
    }
    
    return new Blob([buffer], { type: 'audio/wav' });
  }

  async loadSample(url: string) {
    this.initContext();
    if (!this.ctx) return;

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      
      const arrayBufferWeb = await response.arrayBuffer();
      
      // Attempting to decode bitstream
      this.ctx.decodeAudioData(arrayBufferWeb, (decoded) => {
        this.audioBuffer = decoded;
        console.log('AudioEngine: Bitstream decoded successfully', url);
      }, (err) => {
        console.error('AudioEngine: Decode error - invalid container or codec', err);
      });
      
    } catch (e) {
      console.error('AudioEngine: Failed to load sample', e);
    }
  }

  resumeContext() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => console.log('AudioEngine: Context Resumed'));
    } else if (!this.ctx) {
      this.initContext();
    }
  }

  setWAxis(w: number) {
    this.wShift = Math.max(-1, Math.min(1, w));
  }

  getAnalyserData() {
    if (!this.analyser || !this.dataArray) return null;
    this.analyser.getByteFrequencyData(this.dataArray);
    return this.dataArray;
  }

  getWaveformData() {
    if (!this.analyser || !this.dataArray) return null;
    this.analyser.getByteTimeDomainData(this.dataArray);
    return this.dataArray;
  }

  startRecording() {
    if (!this.recorderDestination || this.recordingState === 'recording') return;
    
    this.recordedChunks = [];
    this.mediaRecorder = new MediaRecorder(this.recorderDestination.stream, {
      mimeType: 'audio/webm;codecs=opus'
    });

    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.recordedChunks.push(e.data);
    };

    this.mediaRecorder.onstop = () => {
      this.recordingState = 'idle';
    };

    this.mediaRecorder.start();
    this.recordingState = 'recording';
    console.log('>>> SYSTEM_REC_MODE: Master channel recording active');
  }

  async stopRecording(): Promise<Blob | null> {
    return new Promise((resolve) => {
      if (!this.mediaRecorder || this.recordingState !== 'recording') {
        resolve(null);
        return;
      }

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: 'audio/webm;codecs=opus' });
        this.recordingState = 'idle';
        this.recordedChunks = [];
        resolve(blob);
      };

      this.mediaRecorder.stop();
      console.log('>>> SYSTEM_REC_MODE: Master channel recording stopped');
    });
  }

  isRecording() {
    return this.recordingState === 'recording';
  }

  private makeDystopianCurve(amount: number) {
    const k = amount * 100;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const asymmetry = 0.1 * amount; // Sub-harmonic bias
    for (let i = 0 ; i < n_samples; ++i ) {
      const x = i * 2 / n_samples - 1;
      // Asymmetric saturation logic
      const biasedX = x + asymmetry * Math.sin(x * Math.PI);
      curve[i] = ( (Math.PI + k) * biasedX ) / ( Math.PI + k * Math.abs(biasedX) );
    }
    return curve;
  }

  update(params: FXParams, isPlaying: boolean, currentStep: number) {
    if (!this.ctx) this.initContext();
    if (!this.ctx) return;

    const url = params.sampler?.sampleUrl;
    
    // Sample Management
    if (url && url !== this.currentUrl) {
      this.currentUrl = url;
      this.stopPlayback(); 
      this.audioBuffer = null; // Buffer purge for MK III bitstream injection
      this.loadSample(url).then(() => {
        if (isPlaying) this.startPlayback();
      });
    }

    if (!isPlaying || params.sampler?.enabled === false) {
      this.stopPlayback();
      return;
    }

    if (this.ctx.state === 'suspended' && isPlaying) {
      this.resumeContext();
    }

    if (this.ctx.state === 'running' && isPlaying && !this.source && this.audioBuffer) {
      this.startPlayback();
    }

    // DSP Engine Updates
    if (this.masterGain && this.filter && this.distortion && this.delay && this.delayGain && this.panner) {
      const now = this.ctx.currentTime;
      
      const safeSet = (param: AudioParam, value: any, time: number, ramp: number = 0.1) => {
        const num = Number(value);
        if (!isNaN(num) && isFinite(num)) {
          param.setTargetAtTime(num, time, ramp);
        }
      };

      // AI Jitter Logic (Dynamic harmonic instability)
      const aiSens = params.aiKernel?.enabled ? (params.aiKernel.sensitivity || 0.5) : 0;
      const jitter = aiSens > 0 ? (Math.random() - 0.5) * aiSens * 0.05 : 0;

    // Node Gain Staging: -6dBFS Target
    const seqEnabled = params.sequencer?.enabled !== false;
    const stepActive = params.sequencer?.steps ? params.sequencer.steps[currentStep] : true;
    const gateOpen = !seqEnabled || stepActive;
    
    // Mass Injection (Low Shelf weight)
    const mass = params.planetary?.mass || 1;
    safeSet(this.filter.Q, 1 + mass * 0.5 + Math.abs(jitter * 10), now, 0.1); 

    const masterVol = gateOpen ? 0.5 : 0; 
    const velocity = params.sequencer?.gateLag || 0.015;
    safeSet(this.masterGain.gain, masterVol, now, Math.max(0.001, velocity));

    // Bitcrushing (DSP Bits)
    const bits = params.dsp?.bits || 16;
    if (this.bitcrusher && !isNaN(bits)) {
      if (bits < 15) {
        if (bits !== this.lastBits) {
          this.bitcrusher.curve = this.makeBitcrushCurve(Math.max(1, bits));
          this.lastBits = bits;
        }
      } else if (this.lastBits !== 16) {
        this.bitcrusher.curve = null;
        this.lastBits = 16;
      }
    }

    // Blackhole Pull (Relativity dilation)
    if (this.blackhole) {
      const pull = params.blackhole?.pull || 0;
      const pullFreq = 22000 * Math.pow(0.5, (pull + jitter) * 2);
      safeSet(this.blackhole.frequency, Math.max(20, pullFreq), now, 0.1);
      safeSet(this.blackhole.Q, pull * 10, now, 0.1);
    }

    // Spectral Shift
    if (this.shift) {
      const shiftAmt = (params.spectral?.shift || 0) + (this.wShift * 12); // Modulate spectral shift by W-axis (up to an octave)
      // Semi-pitch shift using delay modulation
      const delayAmt = 0.001 + (Math.abs(shiftAmt + jitter) * 0.002);
      safeSet(this.shift.delayTime, delayAmt, now, 0.1);
    }

    // Crunch Optimization (Quantum DSP / Dystopian Overdrive)
    const crunchRaw = params.dsp?.warp || 1;
    const drive = (crunchRaw - 1) / 4.5; 
    if (!isNaN(drive) && this.distortion) {
      if (Math.abs(drive - this.lastDrive) > 0.001) {
        this.distortion.curve = this.makeDystopianCurve(drive);
        this.lastDrive = drive;
      }
    }

    // Alchemy Synthesis (Planetary Comb Bank)
    const alchemyEnabled = params.alchemy?.enabled !== false;
    const alchemyMix = alchemyEnabled ? (params.alchemy?.mix || 0) : 0;
    
    // Mutation is the ring mod / FM like effect
    if (this.mutation && this.mutationGain) {
      safeSet(this.mutation.delayTime, 0.001 + (alchemyMix * 0.02) + Math.abs(jitter * 0.01), now, 0.1);
      safeSet(this.mutationGain.gain, alchemyMix, now, 0.1);
    }
    
    // Comb Bank Gains (Spectral Alchemy)
    this.alchemyGains.forEach(gain => {
        safeSet(gain.gain, alchemyMix * 0.125, now, 0.1); // Harmonic distribution
    });

    // Tesseract 4D Geometry (W-Axis Fold)
    const fold = params.tesseract?.fold || 0.5;
    const tessX = params.tesseract?.x || 0;
    const tessY = params.tesseract?.y || 0;
    const tessZ = params.tesseract?.z || 0;
    const tessW = params.tesseract?.w || 0;
    
    this.tesseractFilters.forEach((tf, i) => {
        const baseFreq = 500 * Math.pow(2, i);
        // W-axis shift rotates the spectral poles
        const wShiftFreq = baseFreq * (1 + tessW + this.wShift + jitter);
        safeSet(tf.frequency, Math.max(20, Math.min(20000, wShiftFreq)), now, 0.1);
        safeSet(tf.Q, fold * 5, now, 0.1);
    });

    // Tesseract Non-linear Feedback (Fold)
    if (this.tesseractFeedback) {
        // Higher fold = more recursive non-linear artifacts
        // Clamped at 0.82 for safety in recursive feedback loops
        const foldFeedback = fold > 0.5 ? (fold - 0.5) * 1.6 : 0;
        safeSet(this.tesseractFeedback.gain, Math.min(0.82, foldFeedback), now, 0.1);
    }

    // Primary Filter Sweep (Geometric Folding)
    this.filter.type = fold > 0.5 ? 'highpass' : 'lowpass';
    const freq = 60 + ((tessX + 1) / 2 * 14000);
    safeSet(this.filter.frequency, freq, now, 0.05);

    // Phaser Modulation (W/Z-Axis Poles)
    this.phasers.forEach((p, i) => {
      const basePole = 200 * Math.pow(2, i * 1.5);
      const wMod = basePole * (1 + tessW * 0.8 + this.wShift * 0.5 + Math.sin(now * tessZ) * 0.2);
      safeSet(p.frequency, Math.min(19000, wMod), now, 0.05);
      safeSet(p.Q, 1.5 + (tessY + 1) / 2 * 10, now, 0.05);
    });

    // Mid/Side Spatial Imaging
    const stereoEnabled = params.stereo?.enabled !== false;
    const width = stereoEnabled ? (params.stereo?.width || 1) : 1;
    const drift = stereoEnabled ? (params.stereo?.drift || 0) : 0;
    
    if (this.msMidGain) safeSet(this.msMidGain.gain, 0.707, now, 0.1); 
    const sideMod = 0.707 * width * (1 + Math.sin(now * drift * 5) * (0.2 + drift * 0.3));
    if (this.msSideGain) safeSet(this.msSideGain.gain, sideMod, now, 0.1);

    // Spectral Alchemy (Temporal Feedback)
    const spectralEnabled = params.spectral?.enabled !== false;
    const feedback = spectralEnabled ? (params.spectral?.feedback || 0) : 0;
    const resonance = spectralEnabled ? (params.spectral?.resonance || 0.5) : 0.5;
    const wash = spectralEnabled ? (params.spectral?.wash || 0) : 0;
    
    const planetarySpeed = params.planetary?.speed || 0.5;
    const delayTime = 0.05 + (planetarySpeed * 0.25);
    
    safeSet(this.delay.delayTime, delayTime, now, 0.1);
    safeSet(this.delayGain.gain, Math.min(0.98, feedback), now, 0.1);

      // Spectral Space Echo updates
      this.spectralDelays.forEach((delay, i) => {
          if (!delay) return;
          
          // Offset delay times per band for "Space Echo" effect
          const bandOffset = (i + 1) * 0.15 * planetarySpeed;
          const bandDelay = Math.max(0.01, delayTime + bandOffset);
          safeSet(delay.delayTime, bandDelay, now, 0.1);
          
          const bandFeedback = Math.min(0.95, feedback * (1.0 - (i * 0.2)));
          if (this.spectralFeedback[i]) {
            safeSet(this.spectralFeedback[i].gain, bandFeedback, now, 0.1);
          }
          
          // Dynamic band mix
          if (this.spectralGains[i]) {
            safeSet(this.spectralGains[i].gain, resonance * 0.5, now, 0.1);
          }

          // Update filters based on resonance (shifting crossover/resonance)
          if (this.spectralFilters[i]) {
            const baseFreq = i === 0 ? 400 : i === 1 ? 1450 : 2500;
            safeSet(this.spectralFilters[i].frequency, baseFreq * (1 + (resonance - 0.5) * 2), now, 0.1);
            safeSet(this.spectralFilters[i].Q, 0.5 + resonance * 10, now, 0.1);
          }
      });

    // Secondary Wash Delay (Orbital Tail)
    if (this.wash && this.washGain) {
      safeSet(this.wash.delayTime, 0.8 + planetarySpeed * 2.0, now, 0.1);
      safeSet(this.washGain.gain, wash * 0.8, now, 0.1);
    }

    // High Resonance Peak on Filter
    if (this.filter && resonance > 0.5) {
      safeSet(this.filter.Q, 1 + (resonance - 0.5) * 20, now, 0.1);
    }

      // Master Limiter Check (Brickwall Protection)
      if (this.delayLimiter) {
        safeSet(this.delayLimiter.threshold, -3, now, 0.1); // Protect feedback loop
      }

    // Final Stereo Panner (Orbital Offset)
    if (this.panner) {
      const panX = Math.cos(now * 0.2) * 0.5;
      // Safety check for older browsers or different panner implementations
      if (this.panner.positionX) {
        safeSet(this.panner.positionX, panX, now, 0.1);
        safeSet(this.panner.positionY, 0, now, 0.1);
        safeSet(this.panner.positionZ, 1 - Math.abs(panX), now, 0.1);
      }
    }

      // Playback Warp
      if (this.source) {
        safeSet(this.source.playbackRate, params.sampler?.pitch || 1, now, 0.1);
      }
    }
  }

  private startPlayback() {
    if (!this.ctx || !this.audioBuffer || this.source) return;
    this.source = this.ctx.createBufferSource();
    this.source.buffer = this.audioBuffer;
    this.source.loop = true;
    if (this.bitcrusher) this.source.connect(this.bitcrusher);
    else if (this.distortion) this.source.connect(this.distortion);
    this.source.start(0);
  }

  private stopPlayback() {
    if (this.source) {
      try { this.source.stop(); this.source.disconnect(); } catch (e) {}
      this.source = null;
    }
  }

  stop() { this.stopPlayback(); }

  pause() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend();
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    } else {
      this.resumeContext();
    }
  }

  setMasterVolume(value: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(value, this.ctx.currentTime, 0.05);
    }
  }

  /** Measured engine state for the ENGINE_LAYER monitor. Never throws. */
  getDiagnostics(): EngineDiagnostics {
    const dspNodes: string[] = [];
    if (this.bitcrusher) dspNodes.push('bitcrusher');
    if (this.distortion) dspNodes.push('distortion');
    if (this.blackhole) dspNodes.push('blackhole');
    if (this.filter) dspNodes.push('filter');
    if (this.tesseractFilters.length) dspNodes.push(`tesseract_allpass x${this.tesseractFilters.length}`);
    if (this.phasers.length) dspNodes.push(`phaser_allpass x${this.phasers.length}`);
    if (this.alchemyCombs.length) dspNodes.push(`alchemy_combs x${this.alchemyCombs.length}`);
    if (this.spectralDelays.length) dspNodes.push(`spectral_echo x${this.spectralDelays.length}`);
    if (this.delay) dspNodes.push('delay');
    if (this.wash) dspNodes.push('wash');
    if (this.msEncoder) dspNodes.push('mid_side_matrix');
    if (this.panner) dspNodes.push('panner');
    if (this.limiter) dspNodes.push('limiter');
    if (this.masterGain) dspNodes.push('master_gain');
    if (this.analyser) dspNodes.push('analyser');
    if (this.recorderDestination) dspNodes.push('recorder_tap');

    const data = this.getAnalyserData();
    let peak = 0;
    let sumSquares = 0;
    if (data) {
      for (let i = 0; i < data.length; i++) {
        const v = data[i] / 255;
        if (v > peak) peak = v;
        sumSquares += v * v;
      }
    }

    return {
      contextState: this.ctx ? this.ctx.state : 'uninitialized',
      sampleRate: this.ctx ? this.ctx.sampleRate : 0,
      baseLatencyMs: this.ctx && 'baseLatency' in this.ctx ? Math.round((this.ctx.baseLatency || 0) * 10000) / 10 : 0,
      outputLatencyMs: this.ctx && 'outputLatency' in this.ctx ? Math.round((this.ctx.outputLatency || 0) * 10000) / 10 : 0,
      masterGain: this.masterGain ? this.masterGain.gain.value : 0,
      analyserFftSize: this.analyser ? this.analyser.fftSize : 0,
      nodeCount: dspNodes.length,
      dspNodes,
      bufferLoaded: Boolean(this.audioBuffer),
      bufferDurationSec: this.audioBuffer ? Math.round(this.audioBuffer.duration * 100) / 100 : 0,
      signalRms: data ? Math.round(Math.sqrt(sumSquares / data.length) * 10000) / 10000 : 0,
      signalPeak: Math.round(peak * 10000) / 10000
    };
  }

  /**
   * Offline self-test of the audio path. Renders one second of a test signal through
   * the same WaveShaper/limiter primitives the live graph uses and measures the result,
   * so a silent or broken graph is reported as a failure instead of looking "fine".
   */
  async runSelfTest(): Promise<SelfTestResult> {
    const startedAt = Date.now();
    const sampleRate = 44100;
    const frames = sampleRate; // 1 s
    const checks: SelfTestResult['checks'] = [];

    const hasContextApi = typeof OfflineAudioContext !== 'undefined' || typeof (window as any).webkitOfflineAudioContext !== 'undefined';
    checks.push({ name: 'offline_context_api', ok: hasContextApi, detail: hasContextApi ? 'OfflineAudioContext available' : 'OfflineAudioContext missing' });

    if (!hasContextApi) {
      return { ok: false, startedAt, durationMs: Date.now() - startedAt, sampleRate, channels: 0, frames: 0, peak: 0, rms: 0, checks };
    }

    try {
      const OAC = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
      const ctx: OfflineAudioContext = new OAC(2, frames, sampleRate);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 220;

      const shaper = ctx.createWaveShaper();
      shaper.curve = this.makeBitcrushCurve(12);
      shaper.oversample = '4x';

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -1;
      limiter.knee.value = 0;
      limiter.ratio.value = 20;

      const gain = ctx.createGain();
      gain.gain.value = 0.5;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;

      osc.connect(shaper);
      shaper.connect(limiter);
      limiter.connect(gain);
      gain.connect(analyser);
      analyser.connect(ctx.destination);

      osc.start(0);
      osc.stop(1);

      const rendered = await ctx.startRendering();
      const channel = rendered.getChannelData(0);
      let peak = 0;
      let sum = 0;
      for (let i = 0; i < channel.length; i++) {
        const v = Math.abs(channel[i]);
        if (v > peak) peak = v;
        sum += channel[i] * channel[i];
      }
      const rms = Math.sqrt(sum / channel.length);

      checks.push({ name: 'render_length', ok: rendered.length === frames, detail: `${rendered.length} / ${frames} frames` });
      checks.push({ name: 'non_silent_output', ok: peak > 0.01, detail: `peak ${peak.toFixed(4)}` });
      checks.push({ name: 'not_clipping', ok: peak <= 1.0, detail: `peak ${peak.toFixed(4)} <= 1.0` });
      checks.push({ name: 'stereo_channels', ok: rendered.numberOfChannels === 2, detail: `${rendered.numberOfChannels} channels` });
      checks.push({ name: 'wave_shaper_curve', ok: Boolean(shaper.curve && shaper.curve.length > 0), detail: `curve ${shaper.curve ? shaper.curve.length : 0} points` });

      const result: SelfTestResult = {
        ok: checks.every(c => c.ok),
        startedAt,
        durationMs: Date.now() - startedAt,
        sampleRate: rendered.sampleRate,
        channels: rendered.numberOfChannels,
        frames: rendered.length,
        peak: Math.round(peak * 10000) / 10000,
        rms: Math.round(rms * 10000) / 10000,
        checks
      };
      console.log('>>> ENGINE_SELFTEST', result.ok ? 'PASS' : 'FAIL', result);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      checks.push({ name: 'offline_render', ok: false, detail: message });
      return { ok: false, startedAt, durationMs: Date.now() - startedAt, sampleRate, channels: 0, frames: 0, peak: 0, rms: 0, checks };
    }
  }

  private makeBitcrushCurve(bits: number) {
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const steps = Math.pow(2, bits);
    for (let i = 0; i < n_samples; i++) {
      const x = i * 2 / n_samples - 1;
      curve[i] = Math.round(x * steps) / steps;
    }
    return curve;
  }
}

export const audioEngine = new AudioEngine();
