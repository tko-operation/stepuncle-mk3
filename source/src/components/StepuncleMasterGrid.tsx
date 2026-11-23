import React from 'react';
import { 
  Orbit, Box, Zap, Activity, Disc, Settings2, Trash2, Infinity, Play, Square, Cpu, Pause, Circle, Download
} from "lucide-react";
import { FXState } from '../types';
import { 
  RelativityUnit, CosmicDustOption, TesseractUnit, 
  SpectralDelayUnit, AlchemyUnit, DemetrWarpSampler,
  HyperPlanetaryStepuncle, DSPOverdriveUnit, StereoImageUnit,
  StepSequencerUnit, BinaryInjectUnit
} from './Units';
import { StackEmTerminal } from './StackEmTerminal';
import { StepuncleArchive } from './StepuncleArchive';
import { MixerSlider, AtmoButton, AtmoPanel, AtmoPresetVault, AtmoToggle, SystemStatusPanel, AIHintsPanel } from './StepuncleUI';

import { audioEngine } from '../services/AudioEngine';

import { SpectrumVisualizer, WaveformVisualizer, TelemetryPebbles } from './TelemVisualizers';

export const StepuncleMasterGrid = ({ fx }: { fx: FXState }) => {
  const [showLog, setShowLog] = React.useState(false);
  const [showIO, setShowIO] = React.useState(false);
  const [showInfo, setShowInfo] = React.useState(false);
  const [activeView, setActiveView] = React.useState<'RACK' | 'STACK_EM' | 'ARCHIVE'>('RACK');
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [isPaused, setIsPaused] = React.useState(false);
  const [isRecording, setIsRecording] = React.useState(false);

  // I/O Hardware Management States
  const [ioMaster, setIoMaster] = React.useState(0.8);
  const [ioBuffer, setIoBuffer] = React.useState(1024);
  const [ioSampleRate, setIoSampleRate] = React.useState(44.1);

  // Sync Master Volume with Engine
  React.useEffect(() => {
    audioEngine.setMasterVolume(ioMaster);
  }, [ioMaster]);

  // Esc Key Listener
  React.useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowLog(false);
        setShowIO(false);
        setShowInfo(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const handlePlay = () => {
    if (isPaused) {
      audioEngine.resume();
      setIsPaused(false);
    } else if (!fx.isPlaying) {
      audioEngine.resumeContext();
      fx.setIsPlaying(true);
    }
  };

  const handlePause = () => {
    if (fx.isPlaying && !isPaused) {
      audioEngine.pause();
      setIsPaused(true);
    } else if (isPaused) {
      audioEngine.resume();
      setIsPaused(false);
    }
  };

  const handleStop = () => {
    audioEngine.stop();
    if (isPaused) {
      audioEngine.resume(); // Unsuspend context so it's clean
    }
    fx.setIsPlaying(false);
    setIsPaused(false);
  };
  
  const handleRecord = async () => {
    if (isRecording) {
      const blob = await audioEngine.stopRecording();
      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `STEPUNCLE_REC_${Date.now()}.webm`;
        link.click();
        URL.revokeObjectURL(url);
      }
      setIsRecording(false);
    } else {
      audioEngine.resumeContext();
      audioEngine.startRecording();
      setIsRecording(true);
    }
  };

  const handleGenerateWave = async () => {
    if (isGenerating) return;
    
    // Resume context if needed
    audioEngine.resumeContext();
    
    setIsGenerating(true);
    
    // Visual log for user confidence
    console.log('>>> MASTER_RENDER_INITIATED: 16-BIT PCM WAV // 4.8s @ 44.1kHz');

    try {
      const blob = await audioEngine.renderWAV(fx.params);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `STEPUNCLE_MASTER_EXPORT_${Date.now()}.wav`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      console.log('>>> MASTER_RENDER_COMPLETE: Bitstream dispatched');
    } catch (e) {
      console.error('AudioEngine: Master render failed', e);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="w-full mx-auto p-0 sm:p-6 lg:p-10 space-y-6 sm:space-y-8 bg-transparent max-w-[1600px]">
      
      {/* TIER 1: THE MASTER RACK / OLED TELEMETRY */}
      <section className="space-y-6 bg-atmo-bg p-4 sm:p-8 rounded-3xl border-t border-white/10 border-l border-white/5 border-b border-black/80 border-r border-black/40 hifi-extruded shadow-atmo relative overflow-hidden">
        {/* Bolt Detail */}
        <div className="absolute top-4 left-4 w-2 h-2 rounded-full bg-black/60 hifi-recessed" />
        <div className="absolute top-4 right-4 w-2 h-2 rounded-full bg-black/60 hifi-recessed" />
        
        <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end border-b border-black/80 pb-6 gap-6 relative z-10">
          <div className="flex flex-col sm:flex-row gap-6 items-baseline relative z-10 w-full lg:w-auto">
            <h1 className="text-3xl sm:text-5xl lg:text-7xl font-black italic tracking-tighter leading-none text-atmo-steel-light drop-shadow-[2px_2px_0px_rgba(0,0,0,1)] sm:drop-shadow-[4px_4px_0px_rgba(0,0,0,1)]">
              STEPUNCLE<span className="text-atmo-led-warn">.</span>
            </h1>
            <div className="flex flex-col gap-2">
              <div className="flex flex-col">
                <span className="text-[10px] font-mono tracking-[0.6em] uppercase text-atmo-led-warn font-black">Atmo-Edition v4.2</span>
                <span className="text-[8px] font-mono text-atmo-aluminum uppercase mt-1 opacity-40">Industrial_Hifi // Machined_Hardware</span>
              </div>
              <div className="flex flex-col lg:flex-row gap-4">
                <SystemStatusPanel />
                <AIHintsPanel />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 w-full lg:w-auto">
            <div className="flex items-center bg-black/40 border border-white/5 rounded-xl p-1 hifi-recessed">
               <button 
                 onClick={() => setActiveView('RACK')}
                 className={`px-4 py-2 text-[10px] font-black font-mono transition-all rounded-lg ${activeView === 'RACK' ? 'bg-atmo-accent text-white shadow-[0_0_15px_cyan]' : 'text-atmo-steel-dark hover:text-atmo-aluminum'}`}
               >
                 RACK
               </button>
               <button 
                 onClick={() => setActiveView('STACK_EM')}
                 className={`px-4 py-2 text-[10px] font-black font-mono transition-all rounded-lg ${activeView === 'STACK_EM' ? 'bg-atmo-led-warn text-white shadow-[0_0_15px_orange]' : 'text-atmo-steel-dark hover:text-atmo-aluminum'}`}
               >
                 STACK'EM
               </button>
               <button 
                 onClick={() => setActiveView('ARCHIVE')}
                 className={`px-4 py-2 text-[10px] font-black font-mono transition-all rounded-lg ${activeView === 'ARCHIVE' ? 'bg-atmo-accent text-atmo-bg shadow-[0_0_15px_cyan]' : 'text-atmo-steel-dark hover:text-atmo-aluminum'}`}
               >
                 ARCHIVE
               </button>
            </div>
            <div className="flex items-center bg-black/40 border border-white/5 rounded-xl p-1 hifi-recessed">
              {/* Play Button */}
              <AtmoButton
                variant={fx.isPlaying && !isPaused ? "accent" : "secondary"}
                onClick={handlePlay}
                className="flex-1 lg:flex-none flex items-center justify-center !py-2 px-6 sm:px-8 border-none shadow-none"
                title="INITIATE"
              >
                <Play className={`w-4 h-4 sm:w-5 sm:h-5 ${fx.isPlaying && !isPaused ? 'fill-current' : ''}`} />
              </AtmoButton>

              {/* Pause Button */}
              <AtmoButton
                variant={isPaused ? "accent" : "secondary"}
                onClick={handlePause}
                disabled={!fx.isPlaying}
                className="flex-1 lg:flex-none flex items-center justify-center !py-2 px-6 sm:px-8 border-none shadow-none"
                title="PAUSE"
              >
                <Pause className={`w-4 h-4 sm:w-5 sm:h-5 ${isPaused ? 'fill-current' : ''}`} />
              </AtmoButton>

              {/* Stop Button */}
              <AtmoButton
                variant="warn"
                onClick={handleStop}
                disabled={!fx.isPlaying && !isPaused}
                className="flex-1 lg:flex-none flex items-center justify-center !py-2 px-6 sm:px-8 border-none shadow-none hover:bg-atmo-led-warn/20"
                title="TERMINATE"
              >
                <Square className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
              </AtmoButton>

              {/* Record Button */}
              <AtmoButton
                variant={isRecording ? "secondary" : "secondary"}
                onClick={handleRecord}
                className={`flex-1 lg:flex-none flex items-center justify-center !py-2 px-6 sm:px-8 border-none shadow-none transition-all ${isRecording ? 'text-atmo-led-warn animate-pulse' : 'text-atmo-steel-dark hover:text-atmo-led-warn'}`}
                title={isRecording ? "STOP_RECORDING" : "START_RECORDING"}
              >
                 <Circle className={`w-4 h-4 sm:w-5 sm:h-5 ${isRecording ? 'fill-current' : ''}`} />
              </AtmoButton>
            </div>
          </div>
        </header>

        {/* MASTER OLED DISPLAY */}
        <div className="oled-display oled-scanlines h-64 sm:h-80 md:h-64 rounded-xl border border-white/5 relative group p-4 sm:p-6 hifi-recessed">
           <div className="absolute inset-0 bg-gradient-to-b from-atmo-accent/5 to-transparent pointer-events-none" />
           <div className="relative h-full flex flex-col justify-between">
              <div className="flex justify-between items-start gap-4">
                 <div className="space-y-1">
                    <div className="text-[10px] font-mono font-black text-atmo-accent oled-content tracking-widest uppercase">System_Status: {isRecording ? 'RECORDING' : (isPaused ? 'PAUSED' : (fx.isPlaying ? 'READY' : 'HALTED'))}</div>
                    <div className="text-[8px] font-mono text-atmo-accent/40 oled-content uppercase">Node_Authorization: GRANTED</div>
                 </div>
                 <div className="text-right shrink-0">
                    <div className="text-sm sm:text-[20px] font-mono font-black text-atmo-accent oled-content tracking-tighter italic whitespace-nowrap">ATMOSYNTH // SPECTRAL</div>
                    <div className="text-[8px] font-mono text-atmo-accent/30 oled-content uppercase">Kernel_ver: 0xFA42</div>
                 </div>
              </div>
              
              {/* Visualizer center-piece */}
              <div className="flex-1 flex items-center justify-center relative overflow-hidden">
                 <div className="absolute inset-0 z-0 opacity-50">
                    <SpectrumVisualizer color="rgba(0, 191, 255, 0.6)" bars={128} />
                 </div>
                 <div className="absolute inset-0 z-0 opacity-20">
                    <WaveformVisualizer color="rgba(0, 191, 255, 0.4)" />
                 </div>
                 
                 {isGenerating ? (
                   <div className="relative z-30 flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-500">
                      <div className="text-2xl font-mono text-atmo-accent oled-content font-black italic tracking-[0.5em]">BUFFER_WRITE</div>
                      <div className="w-64 h-2 bg-atmo-accent/10 rounded-full overflow-hidden hifi-recessed border border-white/5">
                         <div className="h-full bg-atmo-accent oled-content animate-[progress_2s_ease-in-out_infinite]" style={{ width: '100%' }} />
                      </div>
                      <div className="text-[8px] font-mono text-atmo-accent/60 uppercase">Encoding: 16-BIT PCM / 44.1kHz</div>
                   </div>
                 ) : (
                   <>
                    <div className={`relative w-32 h-32 rounded-full border-2 border-dashed border-atmo-accent/20 flex items-center justify-center z-10 ${fx.isPlaying ? 'animate-[spin_20s_linear_infinite]' : ''}`}>
                        <div className={`w-24 h-24 rounded-full border border-atmo-accent/40 flex items-center justify-center ${fx.isPlaying ? 'animate-[spin_10s_linear_infinite_reverse]' : ''}`}>
                          <Cpu className={`w-8 h-8 text-atmo-accent oled-content ${fx.isPlaying ? 'animate-pulse' : ''}`} />
                        </div>
                    </div>

                    <TelemetryPebbles active={fx.isPlaying} />
                   </>
                 )}
              </div>

              <div className="flex justify-between items-end border-t border-atmo-accent/10 pt-4 overflow-x-auto gap-4 scrollbar-none">
                 <div className="flex gap-8 sm:gap-16 shrink-0">
                    <div className="flex flex-col">
                       <span className="text-[8px] font-mono text-atmo-accent/40 uppercase tracking-widest">Orbit_Theta</span>
                       <span className="text-lg sm:text-xl font-mono text-atmo-accent oled-content">{(Math.sin(Date.now() * 0.001) * 360).toFixed(2)}°</span>
                    </div>
                    <div className="flex flex-col">
                       <span className="text-[8px] font-mono text-atmo-accent/40 uppercase tracking-widest">Spectral_Entropy</span>
                       <span className="text-lg sm:text-xl font-mono text-atmo-accent oled-content">0.{(Math.random() * 999).toFixed(0).padStart(3, '0')}</span>
                    </div>
                 </div>
                 <div className="flex items-center gap-4 shrink-0">
                    <div className="h-4 w-32 sm:w-48 bg-atmo-accent/10 rounded-sm overflow-hidden hifi-recessed border border-white/5">
                       <SpectrumVisualizer color="rgba(0, 191, 255, 0.8)" bars={32} />
                    </div>
                    <span className="text-[10px] font-mono text-atmo-accent oled-content">BUF_82%</span>
                 </div>
              </div>
           </div>
        </div>
      </section>


      {/* CORE DISPLAY ZONE */}
      {activeView === 'RACK' ? (
        <>
          {/* TIER 2: THE STEPUNCLE CORE (Sequencer & Timing) */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
             <StepSequencerUnit fx={fx} />
             <AtmoPanel title="Global Modulation Hub" colorClass="text-atmo-led-warn">
                <div className="grid grid-cols-2 gap-6">
                   <MixerSlider 
                     label="Master_Rate" 
                     value={fx.params.planetary?.speed || 1} 
                     min={0.1} max={5} 
                     onChange={(v) => fx.updateParam("planetary", {...fx.params.planetary, speed: v})} 
                   />
                   <MixerSlider 
                     label="Gate_Lag" 
                     value={fx.params.sequencer?.gateLag || 0.015} 
                     min={0.001} max={0.5} step={0.001}
                     onChange={(v) => fx.updateParam("sequencer", {...fx.params.sequencer, gateLag: v})}
                   />
                </div>
                <div className="flex justify-around pt-2">
                   <AtmoToggle 
                     label="Logic_Lock" 
                     active={fx.isPlaying} 
                     onChange={(v) => fx.setIsPlaying(v)}
                   />
                   <AtmoToggle 
                     label="Gate_En" 
                     active={fx.params.sequencer?.enabled}
                     onChange={(v) => fx.updateParam("sequencer", {...fx.params.sequencer, enabled: v})}
                   />
                   <AtmoToggle label="Phase_Inv" />
                   <AtmoToggle label="MFE" active />
                </div>
             </AtmoPanel>
          </section>

          {/* TIER 3: SIGNAL PROCESSING & DIMENSIONAL WARP */}
          <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
             {/* COLUMN 1: Industrial Warp & Gravity */}
             <div className="space-y-8">
                <DemetrWarpSampler fx={fx} />
                <RelativityUnit fx={fx} />
                <BinaryInjectUnit fx={fx} />
             </div>
             
             {/* COLUMN 2: Geometry & Transmutation */}
             <div className="space-y-8">
                <TesseractUnit fx={fx} />
                <AlchemyUnit fx={fx} />
                <DSPOverdriveUnit fx={fx} />
             </div>
             
             {/* COLUMN 3: Spectral Imaging & Memory */}
             <div className="space-y-8">
                <SpectralDelayUnit fx={fx} />
                <StereoImageUnit fx={fx} />
                <div className="space-y-8">
                   <AtmoPanel title="Signal Memory Banks" colorClass="text-atmo-accent">
                      <AtmoPresetVault fx={fx} />
                   </AtmoPanel>
                   <CosmicDustOption fx={fx} />
                </div>
             </div>
          </section>
        </>
      ) : activeView === 'STACK_EM' ? (
        <StackEmTerminal fx={fx} />
      ) : (
        <StepuncleArchive />
      )}

      {/* FOOTER: Global Telemetry */}
      <footer className="mt-12 pt-8 border-t-2 border-atmo-steel-dark flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex gap-12">
            <div className="text-center">
              <div className="text-2xl font-mono text-atmo-steel-light">{(fx.params.planetary?.speed || 0).toFixed(3)}</div>
              <div className="text-[9px] font-mono text-atmo-steel-dark uppercase tracking-widest mt-1">Clock_Velocity</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-mono text-atmo-steel-light">{(fx.params.planetary?.mass || 0).toFixed(2)}</div>
              <div className="text-[9px] font-mono text-atmo-steel-dark uppercase tracking-widest mt-1">Entropy_Ratio</div>
            </div>
        </div>
        
        <div className="flex gap-4">
          <AtmoButton variant="secondary" className="!px-6" onClick={() => setShowInfo(true)}>Project_Doc</AtmoButton>
          <AtmoButton variant="secondary" className="!px-6" onClick={() => setShowLog(true)}>Sys_Log</AtmoButton>
          <AtmoButton variant="secondary" className="!px-6" onClick={() => setShowIO(true)}>I/O_Config</AtmoButton>
          <AtmoButton 
            variant="accent" 
            className={`!px-10 ${isGenerating ? 'animate-pulse' : ''}`}
            onClick={handleGenerateWave}
            disabled={isGenerating}
          >
            {isGenerating ? "GENERATING..." : "GENERATE_WAVE"}
          </AtmoButton>
        </div>
      </footer>

      {/* FOOTER MODALS */}
      {showInfo && (
        <div 
          className="fixed inset-0 z-[110] flex items-start justify-center p-4 sm:p-8 bg-black/95 backdrop-blur-xl animate-fade-in overflow-y-auto cursor-pointer"
          onClick={() => setShowInfo(false)}
        >
          <div 
            className="w-full max-w-4xl bg-atmo-bg border-[10px] border-atmo-steel-dark p-8 sm:p-12 relative hifi-extruded rounded-3xl blueprint-grid animate-scale-in my-8 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
             {/* Sticky Close Button */}
             <div className="sticky top-0 z-50 flex justify-end mb-4">
                <AtmoButton 
                  variant="warn" 
                  onClick={() => setShowInfo(false)} 
                  className="!py-2 !px-8 font-black tracking-widest uppercase shadow-[0_0_20px_#ffb000cc]"
                >
                  Terminate_Doc
                </AtmoButton>
             </div>

             {/* Scanner line detail */}
             <div className="absolute inset-x-0 top-0 h-px bg-atmo-accent opacity-20 animate-scanline pointer-events-none" />
             
              <div className="flex justify-between items-start border-b-2 border-atmo-led-warn pb-8 mb-8 relative z-10">
                 <div className="space-y-2">
                    <h2 className="text-4xl sm:text-6xl font-black italic text-atmo-steel-light tracking-tighter">ATMOSYNTH<span className="text-atmo-led-warn">.</span></h2>
                    <p className="text-xs font-mono text-atmo-led-warn font-black uppercase tracking-[0.4em]">Machined Hardware // Technical_Manual v4.2 // MK_III_PROTO</p>
                 </div>
              </div>

              <div className="space-y-12 relative z-10 font-mono pb-12">
                 {/* 01: ARCHITECTURAL NEXUS */}
                 <section className="space-y-6">
                    <div className="flex items-center gap-4">
                       <span className="text-atmo-accent font-black text-xl">01</span>
                       <h3 className="text-atmo-steel-light font-black uppercase tracking-widest text-lg border-b border-atmo-steel-dark flex-1 pb-1">Architectural_Nexus // Core_DSP</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                       <div className="p-6 bg-black/40 border border-white/5 rounded-xl hifi-recessed space-y-4">
                          <p className="text-[11px] leading-relaxed text-atmo-aluminum">
                             The <span className="text-atmo-accent font-bold italic">STEPUNCLE MK III</span> is a high-fidelity, browser-native signal processing environment. Executing directly on the <span className="text-atmo-led-warn font-bold">Web Audio API Metal</span>, it implements a 32-bit float internal bus with 4D-pole modulation and orbital M/S phase-locking.
                          </p>
                          <div className="grid grid-cols-2 gap-4 text-[9px] uppercase font-black text-atmo-led-warn/80">
                             <div className="p-2 border border-atmo-led-warn/20 rounded">Internal_Bus: 32-BIT FLOAT</div>
                             <div className="p-2 border border-atmo-led-warn/20 rounded">Master_Out: -6dBFS CALIBRATED</div>
                             <div className="p-2 border border-atmo-led-warn/20 rounded">Engine: ATMO_KERN_0xFA</div>
                             <div className="p-2 border border-atmo-led-warn/20 rounded">Latency: DETERMINISTIC</div>
                          </div>
                       </div>
                       <div className="p-6 bg-atmo-accent/5 border border-atmo-accent/20 rounded-xl space-y-3">
                          <h4 className="text-atmo-accent text-xs font-black uppercase">Spectral Isolation Matrix</h4>
                          <p className="text-[10px] text-atmo-aluminum/80 italic leading-relaxed">
                             Our proprietary M/S matrix isolates the "Orbital Drift" modulation to the side-channel (L-R), ensuring that the phantom center remains structurally intact. This prevents phase-cancellation issues common in wide-field granular synthesis.
                          </p>
                       </div>
                    </div>
                 </section>

                 {/* 02: OPERATIONAL PROTOCOLS */}
                 <section className="space-y-6">
                    <div className="flex items-center gap-4">
                       <span className="text-atmo-accent font-black text-xl">02</span>
                       <h3 className="text-atmo-steel-light font-black uppercase tracking-widest text-lg border-b border-atmo-steel-dark flex-1 pb-1">Operational_Protocols // Usage</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                       <div className="space-y-2">
                          <span className="text-atmo-accent text-[10px] font-black uppercase">Stage 1: Inject</span>
                          <p className="text-[9px] text-atmo-aluminum/60 leading-relaxed">Select DEMO strings or use "BINARY_INJECT" to load external WAV/MP3 bitstreams. The system decodes data into a 32-bit read-buffer for non-destructive manipulation.</p>
                       </div>
                       <div className="space-y-2">
                          <span className="text-atmo-accent text-[10px] font-black uppercase">Stage 2: Modulate</span>
                          <p className="text-[9px] text-atmo-aluminum/60 leading-relaxed">Adjust "TESSERACT_FOLD" to shift spectral poles. Use "ORBITAL_SEQUENCE" to map amplitude variations to planetary-simulated gravitational orbits.</p>
                       </div>
                       <div className="space-y-2">
                          <span className="text-atmo-accent text-[10px] font-black uppercase">Stage 3: Export</span>
                          <p className="text-[9px] text-atmo-aluminum/60 leading-relaxed">Execute "TERMINATE // MASTER_EXPORT" to initiate an offline 16-bit PCM WAV render. This process captures 4.8s of deterministic DSP output.</p>
                       </div>
                    </div>
                 </section>

                 {/* 03: MODULE_DEEP_DIVE */}
                 <section className="space-y-6">
                    <div className="flex items-center gap-4">
                       <span className="text-atmo-accent font-black text-xl">03</span>
                       <h3 className="text-atmo-steel-light font-black uppercase tracking-widest text-lg border-b border-atmo-steel-dark flex-1 pb-1">Module_Deep_Dive // Technical_Specs</h3>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                       {[
                          { name: "Demetr Warp", spec: "X16 Buffer Injection", detail: "Granulizer running 16 concurrent grain voices with jitter-based temporal randomization." },
                          { name: "Tesseract Fold", spec: "4D Pole Modulation", detail: "6-pole allpass phaser chain with non-linear feedback and W-axis spectral shifting." },
                          { name: "Quantum DSP", spec: "Bit-Depth Destruction", detail: "Simulates digital bit-crushing while preserving 32-bit floating point headroom via parallel routing." },
                          { name: "Spectra Alchemy", spec: "Lead-to-Gold Resonance", detail: "A series of comb filters tuned to resonant frequencies of planetary mass signatures." }
                       ].map(mod => (
                          <div key={mod.name} className="p-4 bg-white/[0.03] border border-white/10 rounded-lg hover:border-atmo-accent/40 transition-colors group">
                             <div className="flex justify-between items-start mb-2">
                                <span className="text-atmo-steel-light font-black text-xs uppercase tracking-wider">{mod.name}</span>
                                <span className="text-[8px] text-atmo-led-warn font-black bg-atmo-led-warn/10 px-2 py-0.5 rounded">{mod.spec}</span>
                             </div>
                             <p className="text-[9px] text-atmo-aluminum/40 group-hover:text-atmo-aluminum transition-colors">{mod.detail}</p>
                          </div>
                       ))}
                    </div>
                 </section>

                 {/* 04: SIGNAL_INTEGRITY */}
                 <section className="p-8 bg-atmo-led-warn/5 border border-atmo-led-warn/30 rounded-3xl space-y-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                       <Settings2 className="w-24 h-24 text-atmo-led-warn animate-spin-slow" />
                    </div>
                    <div className="space-y-2 relative z-10">
                       <h4 className="text-atmo-led-warn text-sm font-black uppercase flex items-center gap-2">
                          <Activity className="w-4 h-4" />
                          Signal_Integrity & Critical_Safety
                       </h4>
                       <div className="text-[10px] text-atmo-aluminum/80 space-y-4 italic leading-relaxed">
                          <p>● <span className="text-atmo-led-warn font-bold">Gain Staging:</span> All internal nodes are calibrated to -6dBFS headroom. Use the I/O Master Out to manage output levels.</p>
                          <p>● <span className="text-atmo-led-warn font-bold">Thermal Throttling:</span> The Atmosynth core simulates hardware thermal noise. High temperatures (&gt;75°C) increase signal entropy.</p>
                          <p>● <span className="text-atmo-led-warn font-bold">Stereo Correlation:</span> Orbital Drift modulation is Side-only. Monitor width to maintain mono integrity.</p>
                       </div>
                    </div>
                 </section>

                 <div className="flex justify-between items-center opacity-40 pt-4">
                    <div className="text-[8px] font-black uppercase tracking-widest text-atmo-aluminum">
                       MK_III // ATMOSYNTH_REDACTED // 0x42_42_42
                    </div>
                    <div className="flex items-center gap-2">
                       <div className="w-1.5 h-1.5 bg-atmo-accent rounded-full animate-ping" />
                       <span className="text-[8px] font-mono text-atmo-accent">SYSTEM_LIVE: OK</span>
                    </div>
                 </div>
              </div>
          </div>
        </div>
      )}

      {showLog && (
        <div 
          className="fixed inset-0 z-[110] flex items-center justify-center p-8 bg-black/90 backdrop-blur-md animate-fade-in cursor-pointer"
          onClick={() => setShowLog(false)}
        >
          <div 
            className="w-full max-w-2xl bg-black border-[4px] border-atmo-steel-dark p-6 hifi-recessed rounded-xl font-mono animate-scale-in cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
             <div className="flex justify-between items-center border-b border-atmo-steel-dark pb-3 mb-4">
                <span className="text-atmo-accent text-xs font-black italic">SYSTEM_LOG // STREAM_0xFA</span>
                <AtmoButton variant="secondary" onClick={() => setShowLog(false)} className="!py-1 !px-3 font-mono">X</AtmoButton>
             </div>
             <div className="space-y-1 h-[400px] overflow-y-auto text-[10px] text-atmo-accent/60 custom-scrollbar">
                <div>[00:00:01] KERNEL_INIT: OK</div>
                <div>[00:00:02] V_MEMORY_ALLOC: 256MB GRANTED</div>
                <div>[00:00:03] DSP_CORE_0: STABLE</div>
                <div>[00:00:04] TESSERACT_ALIGNMENT: 0.999%</div>
                <div>[00:01:22] ORBITAL_SEQUENCE_START: OK</div>
                <div>[00:05:44] THERMAL_THRESHOLD: 42°C</div>
                <div>[00:10:12] SIGNAL_ENTROPY_PEAK: DETECTED</div>
                <div>[00:15:33] BUFFER_X16_FLUSH: COMPLETE</div>
                <div className="animate-pulse text-atmo-accent opacity-100 italic">{" >> "} LISTENING FOR TELEMETRY...</div>
             </div>
          </div>
        </div>
      )}

      {showIO && (
        <div 
          className="fixed inset-0 z-[110] flex items-center justify-center p-8 bg-black/90 backdrop-blur-md animate-fade-in cursor-pointer"
          onClick={() => setShowIO(false)}
        >
           <div 
            className="animate-scale-in cursor-default"
            onClick={(e) => e.stopPropagation()}
           >
              <AtmoPanel title="I/O Configuration // Hardware" colorClass="text-atmo-accent">
                 <div className="w-[350px] space-y-6 p-4">
                    <div className="space-y-4">
                       <MixerSlider 
                          label="Master Out" 
                          value={ioMaster} 
                          min={0} 
                          max={1.5} 
                          unit="dB" 
                          onChange={setIoMaster}
                       />
                       <MixerSlider 
                          label="Rec_Buffer" 
                          value={ioBuffer} 
                          min={256} 
                          max={4096} 
                          step={256} 
                          unit="smpl" 
                          onChange={setIoBuffer}
                       />
                       <MixerSlider 
                          label="Sample_Rate" 
                          value={ioSampleRate} 
                          min={44.1} 
                          max={96.0} 
                          step={0.1}
                          unit="kHz" 
                          onChange={setIoSampleRate}
                       />
                    </div>
                    <div className="pt-4 border-t border-atmo-steel-dark flex justify-between items-center">
                       <div className="flex gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-atmo-accent shadow-[0_0_5px_cyan]" />
                          <span className="text-[8px] font-mono text-atmo-accent uppercase">ASIO_SYNC: OK</span>
                       </div>
                       <AtmoButton variant="secondary" onClick={() => setShowIO(false)}>Close_IO</AtmoButton>
                    </div>
                 </div>
              </AtmoPanel>
           </div>
        </div>
      )}
    </div>
  );
};
