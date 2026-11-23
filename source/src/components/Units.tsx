import React, { useState, useEffect } from 'react';
import { 
  Orbit, Box, Zap, Disc, Cpu, HardDrive, Maximize, 
  Scissors, Repeat, Layers, Activity, Infinity, 
  Wind, Sparkles, Waves, FlaskConical, Scale, Search, Music, RefreshCw
} from "lucide-react";
import { FXState } from '../types';
import { FXUnit, MixerSlider, AtmoPanel, AtmoToggle, AtmoButton, AtmoKnob } from './StepuncleUI';
import { DEMO_SAMPLES } from '../constants';
import { audioEngine } from '../services/AudioEngine';

import { SpectrumVisualizer, WaveformVisualizer, TesseractDataVisualizer, StereoFieldVisualizer, AlchemyTransmutationVisualizer } from './TelemVisualizers';

// Provided Component: DemetrWarpSampler
export const DemetrWarpSampler = ({ fx }: { fx: FXState }) => {
  const handleRecon = () => {
    audioEngine.resumeContext();
    audioEngine.update(fx.params, fx.isPlaying, fx.currentStep);
  };

  return (
    <AtmoPanel title="Demetr // Warp Sampler" colorClass="text-atmo-led-warn">
      
      <div className="flex justify-between items-center mb-4 gap-4">
        <p className="text-[9px] text-atmo-aluminum leading-tight italic flex-1">
          Buffer-injection granulizer. Slices incoming signal into spectral pebbles before temporal re-assembly.
        </p>
        <div className="flex gap-2 items-center">
          <button 
            onClick={handleRecon}
            title="Re-Initialize Audio Engine"
            className="p-1.5 rounded-full border border-atmo-led-warn/30 text-atmo-led-warn/70 hover:bg-atmo-led-warn/10 hover:text-atmo-led-warn transition-all"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
          <AtmoToggle 
            label="Module" 
            active={fx.params.sampler?.enabled} 
            onChange={(active) => fx.updateParam("sampler", { ...fx.params.sampler, enabled: active })} 
          />
        </div>
      </div>

    {/* OLED Screen Interface */}
    <div className="relative h-24 sm:h-28 oled-display oled-scanlines group p-2 sm:p-3">
      <div className="absolute inset-0 bg-gradient-to-b from-atmo-led-warn/5 to-transparent pointer-events-none" />
      <div className="absolute inset-0 flex flex-col items-center justify-center space-y-1 z-20">
        <h4 className="text-[8px] sm:text-[10px] font-mono text-atmo-led-warn oled-content font-black tracking-[0.2em] sm:tracking-[0.3em] uppercase text-center px-2">
          [ {DEMO_SAMPLES.find(s => s.url === fx.params.sampler?.sampleUrl)?.name || (fx.params.sampler?.sampleUrl ? 'EXTERNAL_BITSTREAM' : 'NO_SIGNAL')} ]
        </h4>
        {fx.params.sampler?.sampleUrl?.startsWith('blob:') && (
          <div className="text-[6px] font-mono text-atmo-accent animate-pulse mt-1 tracking-widest">
            BITSTREAM_VERIFIED // MK_III_LOADED
          </div>
        )}
        <div className="flex gap-1 h-12 sm:h-16 items-end pb-1 overflow-hidden w-full px-4">
           <SpectrumVisualizer color="rgba(255, 176, 0, 0.8)" bars={16} />
        </div>
      </div>
      <div className="absolute top-1 sm:top-2 left-2 sm:left-4 text-[6px] sm:text-[7px] font-mono font-bold text-atmo-led-warn/40 uppercase tracking-[0.3em] sm:tracking-[0.4em] oled-content">BUF_X16</div>
      <div className="absolute bottom-1 sm:bottom-2 left-2 sm:left-4 text-[6px] sm:text-[7px] font-mono font-bold text-atmo-led-warn/40 uppercase tracking-[0.3em] sm:tracking-[0.4em] oled-content">SPECTRAL_V0.9</div>
    </div>

    {/* Sample Library Interface */}
    <div className="space-y-3 mt-4 border-t border-atmo-steel-dark pt-3">
      <div className="flex justify-between items-center px-1">
        <span className="text-[9px] font-bold text-atmo-steel-dark uppercase tracking-widest flex items-center gap-2">
          <Music className="w-3 h-3 text-atmo-led-warn" />
          Binary Library
        </span>
        <span className="text-[8px] font-mono text-atmo-led-warn uppercase opacity-60">Source_v0.9</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {DEMO_SAMPLES.map(sample => (
          <button
            key={sample.id}
            onClick={() => fx.updateParam("sampler", { ...fx.params.sampler, sampleUrl: sample.url })}
            className={`
              p-2 rounded border font-mono text-[9px] transition-all text-left relative overflow-hidden
              ${fx.params.sampler?.sampleUrl === sample.url 
                ? 'bg-atmo-led-warn/20 border-atmo-led-warn text-atmo-led-warn shadow-[0_0_10px_rgba(var(--atmo-led-warn-rgb),0.2)]' 
                : 'bg-black/20 border-atmo-steel-dark text-atmo-steel-dark hover:border-atmo-aluminum hover:text-atmo-aluminum'
              }
            `}
          >
            <div className="relative z-10 flex items-center justify-between">
              <span>{sample.name}</span>
              {fx.params.sampler?.sampleUrl === sample.url && (
                <div className="w-1 h-1 rounded-full bg-atmo-led-warn animate-ping" />
              )}
            </div>
            {fx.params.sampler?.sampleUrl === sample.url && (
              <div className="absolute inset-0 bg-atmo-led-warn/5 animate-pulse" />
            )}
          </button>
        ))}
      </div>
    </div>

    {/* Atmo-teeman Nupit - Machined Knobs */}
    <div className="grid grid-cols-3 gap-2 pt-6 border-t border-atmo-steel-dark justify-items-center">
       <AtmoKnob label="GRAIN" value={fx.params.sampler?.size || 0.1} min={0.01} max={0.5} 
          onChange={(v) => fx.updateParam("sampler", {...fx.params.sampler, size: v})} />
       <AtmoKnob label="POSITION" value={fx.params.sampler?.pos || 0} min={0} max={1} 
          onChange={(v) => fx.updateParam("sampler", {...fx.params.sampler, pos: v})} />
       <AtmoKnob label="WARP" value={fx.params.sampler?.pitch || 1} min={0.25} max={4} 
          onChange={(v) => fx.updateParam("sampler", {...fx.params.sampler, pitch: v})} />
    </div>

    {/* Atmo-teeman kytkinrivi */}
    <div className="flex justify-around pt-3">
        <AtmoToggle label="RE" active />
        <AtmoToggle label="∞" />
        <AtmoToggle label="MFE" />
    </div>

  </AtmoPanel>
  );
};

// BinaryInjectUnit: Interface for external audio loading
export const BinaryInjectUnit = ({ fx }: { fx: FXState }) => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<'READY' | 'LOADING' | 'ACTIVE'>('READY');

  const handleFile = (file: File) => {
    // Safety check: 50MB limit to prevent browser OOM crashes
    const MAX_SIZE = 50 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      console.error('BinaryInject: File too large (>50MB)');
      setStatus('READY');
      alert(`SYSTEM_ERROR: Bitstream too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Max payload: 50MB.`);
      return;
    }

    setStatus('LOADING');
    try {
      const url = URL.createObjectURL(file);
      // Ensure we preserve existing sampler settings but update the binary source
      fx.updateParam("sampler", { 
        ...fx.params.sampler, 
        sampleUrl: url,
        enabled: true 
      });
      setStatus('ACTIVE');
      // Reset status back to READY after a short delay for UX
      setTimeout(() => setStatus('READY'), 2000);
    } catch (e) {
      console.error('BinaryInject: Sync error', e);
      setStatus('READY');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
      // RESET input so the same file can be injected again (important for reloading modified assets)
      if (e.target) e.target.value = '';
    }
  };

  return (
    <AtmoPanel title="Binary // Inject" colorClass="text-atmo-led-warn">
      <div className="space-y-4">
        <div className="flex justify-between items-center px-1">
          <p className="text-[9px] text-atmo-aluminum leading-tight italic max-w-[65%]">
            Load external bitstreams into the read-buffer. WAV/MP3/MP4 containers supported.
          </p>
          <div className={`px-2 py-0.5 rounded text-[8px] font-black font-mono border ${
            status === 'LOADING' ? 'bg-atmo-led-warn/20 border-atmo-led-warn text-atmo-led-warn animate-pulse' :
            status === 'ACTIVE' ? 'bg-atmo-accent/20 border-atmo-accent text-atmo-accent' :
            'bg-atmo-steel-dark/20 border-atmo-steel-dark text-atmo-steel-dark'
          }`}>
            STATUS: {status}
          </div>
        </div>

        <div 
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            e.currentTarget.classList.add('border-atmo-led-warn', 'bg-atmo-led-warn/10');
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.currentTarget.classList.remove('border-atmo-led-warn', 'bg-atmo-led-warn/10');
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.currentTarget.classList.remove('border-atmo-led-warn', 'bg-atmo-led-warn/10');
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          className="group relative h-32 border-2 border-dashed border-atmo-steel-dark rounded-xl flex flex-col items-center justify-center gap-3 bg-black/20 hover:border-atmo-led-warn hover:bg-atmo-led-warn/5 transition-all cursor-pointer overflow-hidden hifi-recessed"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_rgba(var(--atmo-led-warn-rgb),0.05)_0%,_transparent_80%)] opacity-0 group-hover:opacity-100 transition-opacity" />
          
          <HardDrive className={`w-8 h-8 transition-colors ${status === 'LOADING' ? 'text-atmo-led-warn animate-bounce' : 'text-atmo-steel-dark group-hover:text-atmo-led-warn'}`} />
          <div className="flex flex-col items-center text-center">
            <span className="text-[10px] font-black font-mono text-atmo-steel-light uppercase tracking-[0.2em] group-hover:text-atmo-led-warn transition-colors">
              {status === 'LOADING' ? 'DECODING_BITSTREAM...' : 'CLICK_TO_INJECT'}
            </span>
            <span className="text-[7px] font-mono text-atmo-aluminum uppercase tracking-widest mt-1 opacity-60">
              OR_DRAG_DATA_STREAM
            </span>
          </div>
          
          <div className="absolute bottom-0 left-0 w-full h-[1px] bg-atmo-led-warn/30 opacity-0 group-hover:opacity-100 group-hover:animate-scanline" />
        </div>

        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileUpload} 
          accept="audio/*, .wav, .mp3, .mp4, .m4a" 
          className="hidden" 
        />

        <div className="flex items-center gap-2 p-2 bg-black/40 rounded border border-atmo-steel-dark hifi-recessed">
          <div className={`w-1.5 h-1.5 rounded-full ${fx.params.sampler?.sampleUrl?.startsWith('blob:') ? 'bg-atmo-led-warn animate-pulse shadow-[0_0_8px_orange]' : 'bg-atmo-steel-dark'}`} />
          <span className="text-[7px] font-mono text-atmo-aluminum uppercase tracking-[0.2em]">
            External_Buffer: {fx.params.sampler?.sampleUrl?.startsWith('blob:') ? 'ACTIVE' : 'READY'}
          </span>
        </div>
      </div>
    </AtmoPanel>
  );
};

// StepSequencerUnit: The master timing logic grid
export const StepSequencerUnit = ({ fx }: { fx: FXState }) => {
  const toggleStep = (index: number) => {
    const nextSteps = [...(fx.params.sequencer?.steps || new Array(16).fill(false))];
    nextSteps[index] = !nextSteps[index];
    fx.updateParam("sequencer", { ...fx.params.sequencer, steps: nextSteps });
  };

  const steps = fx.params.sequencer?.steps || new Array(16).fill(false);

  return (
    <AtmoPanel title="Stepuncle // Pattern Grid" colorClass="text-atmo-accent">
      <div className="flex justify-between items-center mb-4 gap-4">
        <p className="text-[9px] text-atmo-aluminum leading-tight italic flex-1">
          16-Node logic array. Orchestrates trigger-events across the modulation bus.
        </p>
        <AtmoToggle 
          label="Sync" 
          active={fx.params.sequencer?.enabled} 
          onChange={(active) => fx.updateParam("sequencer", { ...fx.params.sequencer, enabled: active })} 
        />
      </div>

      <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
        {steps.map((active, i) => {
          const isCurrent = fx.isPlaying && fx.currentStep === i;
          return (
            <button
              key={i}
              onClick={() => toggleStep(i)}
              className={`
                aspect-square rounded-sm transition-all flex flex-col items-center justify-center relative overflow-hidden
                border-t border-white/10 border-l border-white/5 border-b border-black/80 border-r border-black/40
                ${active 
                  ? 'bg-atmo-accent/20 border-atmo-accent shadow-[0_0_20px_rgba(var(--atmo-accent-rgb),1),inset_1px_1px_2px_rgba(255,255,255,0.4)]' 
                  : 'bg-black/60 hifi-recessed text-atmo-steel-dark hover:border-atmo-aluminum/20 opacity-80'
                }
                ${isCurrent ? 'scale-105 z-10 brightness-125' : 'scale-100'}
              `}
            >
              <div className="absolute inset-0 micro-bevel pointer-events-none opacity-30" />
              {/* Backlight Bleed Effect */}
              {active && (
                <div className="absolute -inset-2 bg-atmo-accent/30 blur-xl animate-pulse pointer-events-none" />
              )}
              
              <span className={`text-[7px] font-mono font-black relative z-10 ${active ? 'text-white' : 'opacity-40'}`}>
                {String(i + 1).padStart(2, '0')}
              </span>

              {/* Indicator LED (Physical Lens) */}
              <div className={`
                w-1 h-1 rounded-full mt-1 relative z-10 border border-black/40
                ${active ? 'bg-white shadow-[0_0_8px_#fff,0_0_15px_rgba(var(--atmo-accent-rgb),1)]' : 'bg-[#1a1c1e]'}
                ${isCurrent ? 'animate-pulse' : ''}
              `} />
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex justify-between items-center px-1 border-t border-atmo-steel-dark pt-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-atmo-accent animate-ping" />
          <span className="text-[9px] font-mono text-atmo-accent uppercase tracking-widest">
            Seq_Lock: {fx.isPlaying ? 'ACTIVE' : 'IDLE'}
          </span>
        </div>
        <div className="text-[8px] font-mono text-atmo-steel-dark uppercase tracking-tighter">
          Gate_Velocity: {((fx.params.sequencer?.gateLag || 0.015) * 1000).toFixed(2)}ms
        </div>
      </div>
    </AtmoPanel>
  );
};

// Provided Component: HyperPlanetaryStepuncle (Updated for Atmo-theme)
export const HyperPlanetaryStepuncle = ({ fx }: { fx: FXState }) => {
  const [orbitTheta, setOrbitTheta] = useState(0);
  
  // High-frequency orbit animation (Visual Only)
  useEffect(() => {
    if (!fx.isPlaying || fx.params.planetary?.enabled === false) return;
    let frameId: number;
    const loop = (time: number) => {
      const theta = time * 0.001 * (fx.params.planetary?.speed || 0.5);
      setOrbitTheta(theta);
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, [fx.isPlaying, fx.params.planetary?.speed]);

    // Parameter Sync on Global Step
    useEffect(() => {
      if (!fx.isPlaying || fx.params.planetary?.enabled === false) return;
      
      const theta = performance.now() * 0.001 * (fx.params.planetary?.speed || 0.5);
      
      const ax = Math.cos(theta);
      const ay = Math.sin(theta);
      const bx = Math.cos(theta * 1.618);
      const bz = Math.sin(theta * 1.618);
      const dist = Math.sqrt(Math.pow(ax - bx, 2) + Math.pow(ay - 0, 2) + Math.pow(0 - bz, 2));
  
      // Use delta update to avoid infinite loop by removing tesseract from dependency array
      fx.updateParam("tesseract", {
        x: ax,
        y: ay,
        z: bz,
        w: dist
      });
    }, [fx.currentStep, fx.isPlaying, fx.params.planetary?.speed, fx.updateParam, fx.params.planetary?.enabled]);

  return (
    <AtmoPanel title="Stepuncle: Orbital" colorClass="text-atmo-accent">
      <div className="flex justify-between items-center mb-4">
        <div className="flex flex-col">
          <p className="text-[9px] text-atmo-led-warn leading-tight italic uppercase tracking-tighter">
            {fx.isPlaying ? ">>> ORBITAL_SEQUENCE_ACTIVE" : ">>> SEQUENCE_LOCKED"}
          </p>
          <p className="text-[8px] text-atmo-aluminum italic mt-1">16-step warp sequencer. Maps voltage to planetary gravity.</p>
        </div>
        <AtmoToggle 
          label="Power" 
          active={fx.params.planetary?.enabled} 
          onChange={(active) => fx.updateParam("planetary", { ...fx.params.planetary, enabled: active })} 
        />
      </div>
      
        <div className="oled-display oled-scanlines h-64 sm:h-80 md:h-64 rounded-xl border border-white/5 relative group p-4 sm:p-6 hifi-recessed flex items-center justify-center overflow-hidden">
           <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_rgba(var(--atmo-accent-rgb),0.05)_0%,_transparent_80%)]" />
           <div className="absolute inset-0 z-0 opacity-40">
              <SpectrumVisualizer color="rgba(0, 191, 255, 0.4)" bars={64} />
           </div>
           
           {/* Step Ring */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {Array.from({ length: 16 }).map((_, i) => {
            const angle = (i / 16) * Math.PI * 2;
            const x = Math.cos(angle) * 80;
            const y = Math.sin(angle) * 80;
            const isActive = fx.currentStep === i && fx.isPlaying;
            return (
              <div 
                key={i}
                className={`absolute w-1.5 h-1.5 rounded-full transition-all duration-100 ${isActive ? 'bg-atmo-accent scale-150 shadow-[0_0_8px_#00bfff]' : 'bg-atmo-steel-dark/50'}`}
                style={{ transform: `translate(${x}px, ${y}px)` }}
              />
            );
          })}
        </div>

        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_rgba(var(--atmo-accent-rgb),0.05)_0%,_transparent_80%)]" />
        <div 
          className="absolute w-10 h-10 border-2 border-mixer-red rounded shadow-[0_0_20px_#ff2d5599]"
          style={{ transform: `translate(${Math.cos(orbitTheta)*70}px, ${Math.sin(orbitTheta)*35}px) rotate(${orbitTheta*25}deg)` }}
        />
        <div 
          className="absolute w-6 h-6 border-2 border-atmo-accent rounded shadow-[0_0_15px_#00bfff99]"
          style={{ transform: `translate(${Math.cos(orbitTheta*1.618)*90}px, ${Math.sin(orbitTheta*1.618)*45}px) rotate(${orbitTheta*-35}deg)` }}
        />
        <div className="absolute bottom-4 text-[9px] font-mono text-atmo-steel-dark uppercase tracking-[0.5em]">θ = {(orbitTheta % (2*Math.PI)).toFixed(3)}</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-atmo-steel-dark items-end">
        <div className="grid grid-cols-2 gap-4 justify-items-center">
          <AtmoKnob label="VELOCITY" value={fx.params.planetary?.speed || 0.5} min={0.01} max={2} step={0.01} onChange={(v) => fx.updateParam("planetary", {...fx.params.planetary, speed: v})} />
          <AtmoKnob label="MASS" value={fx.params.planetary?.mass || 0.5} min={0.1} max={5} step={0.1} onChange={(v) => fx.updateParam("planetary", {...fx.params.planetary, mass: v})} />
        </div>
        
        <div className="p-4 bg-black/20 rounded-xl border border-atmo-steel-dark hifi-recessed">
           <div className="flex justify-between text-[9px] font-mono text-atmo-steel-dark uppercase mb-2">
              <span>Phase Shift</span>
              <span className="text-atmo-accent">{Math.abs(Math.cos(orbitTheta)).toFixed(3)}</span>
           </div>
           <div className="h-1.5 bg-black/40 rounded-full overflow-hidden">
              <div className="h-full bg-atmo-accent transition-all duration-300" style={{ width: `${Math.abs(Math.cos(orbitTheta)) * 100}%` }} />
           </div>
           <div className="mt-4 flex justify-around">
             <AtmoButton 
               variant={fx.isPlaying ? "accent" : "secondary"} 
               onClick={() => fx.setIsPlaying(!fx.isPlaying)}
               className="!px-3 !py-1"
             >
               {fx.isPlaying ? "Stop" : "Play"}
             </AtmoButton>
           </div>
        </div>
      </div>
    </AtmoPanel>
  );
};

// Provided Component: DSPOverdriveUnit
export const DSPOverdriveUnit = ({ fx }: { fx: FXState }) => {
  return (
    <AtmoPanel title="Signal Chain // Quantum" colorClass="text-atmo-led-warn">
      <div className="flex justify-between items-center mb-4">
        <p className="text-[9px] text-atmo-aluminum leading-tight italic">
          High-frequency extraction via dimensional oversampling and bit-depth quantization.
        </p>
        <AtmoToggle 
          label="DSP" 
          active={fx.params.dsp?.enabled} 
          onChange={(active) => fx.updateParam("dsp", { ...fx.params.dsp, enabled: active })} 
        />
      </div>
      <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 transition-all duration-300 ${fx.params.dsp?.enabled ? 'opacity-100' : 'opacity-20 pointer-events-none'}`}>
        <div className="space-y-4">
          <AtmoKnob label="WARP" value={fx.params.dsp?.warp || 1} min={1} max={16} step={1} 
            onChange={(v) => fx.updateParam("dsp", { ...fx.params.dsp, warp: v })} />
          <MixerSlider 
            label="Distortion Curve" 
            value={fx.params.dsp?.warp || 1} 
            min={1} max={16} step={1} 
            onChange={(v) => fx.updateParam("dsp", { ...fx.params.dsp, warp: v })} 
          />
          <div className="flex justify-between text-[7px] font-mono text-atmo-led-warn/40 uppercase px-2">
            <span>Interp: Hyper</span>
            <span>Aliasing: 0%</span>
          </div>
        </div>

        <div className="space-y-4 pt-0">
          <AtmoKnob label="TUNNEL" value={fx.params.dsp?.bits || 16} min={1} max={32} step={1} 
            onChange={(v) => fx.updateParam("dsp", { ...fx.params.dsp, bits: v })} />
          <div className="h-6 bg-black/40 oled-display oled-scanlines flex flex-col justify-around p-1">
             {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-0.5 bg-atmo-led-warn/10 rounded-full overflow-hidden">
                   <div 
                      className={`h-full bg-atmo-led-warn ${fx.isPlaying ? 'animate-pulse' : ''}`} 
                      style={{ width: `${Math.random() * 100}%` }} 
                   />
                </div>
             ))}
          </div>
        </div>
      </div>
    </AtmoPanel>
  );
};

// Provided Component: StereoImageUnit
export const StereoImageUnit = ({ fx }: { fx: FXState }) => {
  return (
    <AtmoPanel title="Spatial Imaging // W-Spread" icon={Maximize} colorClass="text-atmo-accent">
      <div className="flex justify-between items-start mb-4">
        <p className="text-[9px] text-atmo-aluminum italic max-w-[70%]">
          W-dimension spatial expansion. Mid/Side extremism mapped to gravitational mass.
        </p>
        <AtmoToggle 
          label="Stereo" 
          active={fx.params.stereo?.enabled} 
          onChange={(active) => fx.updateParam("stereo", { ...fx.params.stereo, enabled: active })} 
        />
      </div>
      <div className={`space-y-6 transition-opacity ${fx.params.stereo?.enabled ? 'opacity-100' : 'opacity-20 pointer-events-none'}`}>
        <div className="relative h-16 sm:h-20 bg-black/40 rounded border border-atmo-steel-dark overflow-hidden hifi-recessed flex items-center justify-center">
          <div className="absolute inset-0 opacity-20">
             <SpectrumVisualizer color="rgba(0, 191, 255, 0.4)" bars={32} />
          </div>
          <div className="absolute inset-0 z-20">
             <StereoFieldVisualizer 
               width={fx.params.stereo?.width ?? 1} 
               drift={fx.params.stereo?.drift ?? 0.5} 
             />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 justify-items-center">
          <AtmoKnob 
            label="WIDTH" 
            value={fx.params.stereo?.width || 1} 
            min={0} max={2} step={0.01}
            onChange={(v) => fx.updateParam("stereo", { ...fx.params.stereo, width: v })} 
          />
          <AtmoKnob 
            label="DRIFT" 
            value={fx.params.stereo?.drift || 0.5} 
            min={0} max={1} step={0.01} 
            onChange={(v) => fx.updateParam("stereo", { ...fx.params.stereo, drift: v })} 
          />
        </div>

        <div className="flex justify-between items-center bg-black/20 p-2 rounded border border-atmo-steel-dark hifi-recessed">
          <span className="text-[7px] font-black uppercase text-atmo-accent/60 tracking-widest">Mid/Side Mode: Active</span>
          <div className="flex gap-1">
            <div className="w-1 h-2 bg-atmo-accent animate-[pulse_1s_infinite_0.1s]" />
            <div className="w-1 h-2 bg-atmo-accent animate-[pulse_1s_infinite_0.2s]" />
            <div className="w-1 h-2 bg-atmo-accent animate-[pulse_1s_infinite_0.3s]" />
          </div>
        </div>
      </div>
    </AtmoPanel>
  );
};

// Provided Component: EmergentSamplerUnit
export const EmergentSamplerUnit = ({ fx }: { fx: FXState }) => {
  return (
    <FXUnit title="Warp Sampler" icon={Scissors} colorClass="text-mixer-warm" subtitle="Granular Buffer Engine">
      <div className="space-y-4">
        <div className="relative h-20 bg-black/60 rounded-lg border border-mixer-warm/30 overflow-hidden group">
          <div className="absolute inset-0 flex items-center justify-around px-2 opacity-40">
            {Array.from({ length: 32 }).map((_, i) => (
              <div key={i} className="w-1 bg-mixer-warm rounded-full" style={{ height: `${Math.random() * 80 + 10}%` }} />
            ))}
          </div>
          <div 
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_10px_white] z-10" 
            style={{ left: `${(fx.params.sampler?.pos || 0.5) * 100}%` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-mixer-warm/10 to-transparent" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-4">
            <MixerSlider 
              label="Grain Size" 
              value={fx.params.sampler?.size || 0.1} 
              min={0.01} max={0.5} step={0.01} unit="s"
              onChange={(v) => fx.updateParam("sampler", { ...fx.params.sampler, size: v })} 
            />
            <MixerSlider 
              label="Position" 
              value={fx.params.sampler?.pos || 0} 
              min={0} max={1} step={0.01} 
              onChange={(v) => fx.updateParam("sampler", { ...fx.params.sampler, pos: v })} 
            />
          </div>
          <div className="space-y-4">
            <MixerSlider 
              label="Density" 
              value={fx.params.sampler?.density || 10} 
              min={1} max={50} step={1} unit="gr"
              onChange={(v) => fx.updateParam("sampler", { ...fx.params.sampler, density: v })} 
            />
            <MixerSlider 
              label="Pitch Warp" 
              value={fx.params.sampler?.pitch || 1} 
              min={0.25} max={4} step={0.01} unit="x"
              onChange={(v) => fx.updateParam("sampler", { ...fx.params.sampler, pitch: v })} 
            />
          </div>
        </div>

        <div className="flex gap-2">
          <AtmoButton variant="secondary" className="flex-1 !py-1 !px-2">
            <Repeat className="w-3 h-3 inline mr-1" /> Reverse
          </AtmoButton>
          <AtmoButton variant="secondary" className="flex-1 !py-1 !px-2">
            <Layers className="w-3 h-3 inline mr-1" /> Multi-Tap
          </AtmoButton>
        </div>
      </div>
    </FXUnit>
  );
};

// Newly Implemented Units (derived from grid naming)

export const RelativityUnit = ({ fx }: { fx: FXState }) => {
  return (
    <AtmoPanel title="General Relativity // Lorentz" colorClass="text-atmo-led-warn">
      <div className="flex justify-between items-start mb-4">
        <p className="text-[9px] text-atmo-aluminum italic max-w-[70%]">Time dilation effects via Lorentz simulation.</p>
        <AtmoToggle 
          label="Gravity" 
          active={fx.params.blackhole?.enabled} 
          onChange={(active) => fx.updateParam("blackhole", { ...fx.params.blackhole, enabled: active })} 
        />
      </div>
      <div className={`space-y-4 transition-opacity flex flex-col items-center gap-4 ${fx.params.blackhole?.enabled ? 'opacity-100' : 'opacity-20 pointer-events-none'}`}>
        <div className="w-full h-12 bg-black/40 rounded-lg border border-atmo-steel-dark hifi-recessed oled-scanlines relative flex items-center justify-center overflow-hidden">
           <div className="absolute inset-x-2 h-px bg-atmo-led-warn/20" />
           <div className="relative z-10 w-full h-full opacity-60">
              <WaveformVisualizer color="rgba(255, 176, 0, 0.6)" />
           </div>
           {/* Gravitational Distortion Overlay */}
           <div className="absolute inset-0 bg-[radial-gradient(circle,transparent_40%,rgba(0,0,0,0.8)_100%)]" />
        </div>
        <AtmoKnob 
          label="DILATION" 
          value={fx.params.blackhole?.pull || 0} 
          min={0} max={2} step={0.01} 
          onChange={(v) => fx.updateParam("blackhole", { ...fx.params.blackhole, pull: v })} 
        />
        <div className="flex items-center gap-2 p-2 bg-black/20 rounded border border-atmo-steel-dark mt-2 w-full hifi-recessed">
          <Waves className="w-3 h-3 text-atmo-led-warn animate-pulse oled-content" />
          <span className="text-[7px] font-mono text-atmo-led-warn/40 uppercase tracking-widest">GRAVITATIONAL WAVES: {fx.params.blackhole?.enabled ? 'STABLE' : 'NULL'}</span>
        </div>
      </div>
    </AtmoPanel>
  );
};

export const CosmicDustOption = ({ fx }: { fx: FXState }) => {
  return (
    <AtmoPanel title="Cosmic Dust // Scatter" colorClass="text-atmo-accent">
       <div className="flex items-center justify-between text-[8px] font-bold text-white uppercase mb-4">
          <span className="text-atmo-aluminum/60">Stellar Void</span>
          <div className="w-12 h-4 bg-atmo-accent/5 border border-atmo-accent/20 rounded flex items-center justify-center hifi-recessed">
            <div className="w-1.5 h-1.5 bg-atmo-accent rounded-full animate-ping shadow-[0_0_8px_cyan]" />
          </div>
       </div>
       <p className="text-[9px] text-atmo-aluminum italic leading-relaxed">Scatters harmonic residue across the stereo field using light-pressure simulation.</p>
    </AtmoPanel>
  );
};

export const TesseractUnit = ({ fx }: { fx: FXState }) => {
  return (
    <AtmoPanel title="Tesseract Fold // 4D Geometry" colorClass="text-atmo-accent">
      <div className="flex justify-between items-center mb-4">
        <span className="text-[9px] text-atmo-aluminum italic">Dimensional coordinate mapping.</span>
        <AtmoToggle 
          label="Power" 
          active={fx.params.tesseract?.enabled} 
          onChange={(active) => fx.updateParam("tesseract", { ...fx.params.tesseract, enabled: active })} 
        />
      </div>
      <div className={`space-y-4 transition-opacity ${fx.params.tesseract?.enabled ? 'opacity-100' : 'opacity-20 pointer-events-none'}`}>
        <div className="h-32 bg-black oled-display oled-scanlines relative flex items-center justify-center p-2 overflow-hidden">
           <div className="absolute inset-0 opacity-10">
              <SpectrumVisualizer color="rgba(0, 191, 255, 0.2)" bars={16} />
           </div>
           <div className="relative w-full h-full flex items-center justify-center">
              <TesseractDataVisualizer 
                x={fx.params.tesseract?.x || 0}
                y={fx.params.tesseract?.y || 0}
                z={fx.params.tesseract?.z || 0}
                w={fx.params.tesseract?.w || 0}
                fold={fx.params.tesseract?.fold || 0.5}
              />
           </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
          <div className="p-2 oled-display oled-scanlines border border-white/5">
             <span className="text-atmo-accent/40 block text-[7px] font-black uppercase mb-1">Axis_W</span>
             <span className="text-atmo-accent oled-content font-black">{(fx.params.tesseract?.w || 0).toFixed(4)}</span>
          </div>
          <div className="p-2 oled-display oled-scanlines border border-white/5">
             <span className="text-atmo-accent/40 block text-[7px] font-black uppercase mb-1">Axis_Z</span>
             <span className="text-atmo-accent oled-content font-black">{(fx.params.tesseract?.z || 0).toFixed(4)}</span>
          </div>
        </div>
        <MixerSlider 
          label="Dimensional Fold" 
          value={fx.params.tesseract?.fold || 0.5} 
          min={0} max={1} step={0.01} 
          onChange={(v) => fx.updateParam("tesseract", { ...fx.params.tesseract, fold: v })} 
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <MixerSlider 
            label="Axis X" 
            value={fx.params.tesseract?.x || 0} 
            min={-1} max={1} step={0.01} 
            onChange={(v) => fx.updateParam("tesseract", { ...fx.params.tesseract, x: v })} 
          />
          <MixerSlider 
            label="Axis Y" 
            value={fx.params.tesseract?.y || 0} 
            min={-1} max={1} step={0.01} 
            onChange={(v) => fx.updateParam("tesseract", { ...fx.params.tesseract, y: v })} 
          />
          <MixerSlider 
            label="Axis Z" 
            value={fx.params.tesseract?.z || 0} 
            min={-1} max={1} step={0.01} 
            onChange={(v) => fx.updateParam("tesseract", { ...fx.params.tesseract, z: v })} 
          />
          <MixerSlider 
            label="Axis W" 
            value={fx.params.tesseract?.w || 0} 
            min={-1} max={1} step={0.01} 
            onChange={(v) => fx.updateParam("tesseract", { ...fx.params.tesseract, w: v })} 
          />
        </div>
      </div>
    </AtmoPanel>
  );
};

export const SpectralDelayUnit = ({ fx }: { fx: FXState }) => {
  return (
    <AtmoPanel title="Spectral Alchemy // Prism" colorClass="text-atmo-led-warn">
       <div className="flex justify-between items-center mb-4">
          <span className="text-[9px] text-atmo-aluminum italic">Harmonic time splitting.</span>
          <AtmoToggle 
            label="Module" 
            active={fx.params.spectral?.enabled} 
            onChange={(active) => fx.updateParam("spectral", { ...fx.params.spectral, enabled: active })} 
          />
       </div>
       <div className={`space-y-4 transition-opacity ${fx.params.spectral?.enabled ? 'opacity-100' : 'opacity-20 pointer-events-none'}`}>
         {/* Internal Spectral Visualization */}
         <div className="h-20 bg-black/40 rounded-lg border border-atmo-steel-dark overflow-hidden hifi-recessed relative">
            <div className="absolute inset-0 bg-gradient-to-t from-atmo-led-warn/10 to-transparent" />
            <div className="absolute inset-0 opacity-40">
               <SpectrumVisualizer color="rgba(255, 176, 0, 0.5)" bars={24} />
            </div>
            {/* Split Indicators */}
            <div className="absolute inset-0 flex justify-around pointer-events-none px-4">
               <div className="w-[1px] h-full bg-atmo-led-warn/20" />
               <div className="w-[1px] h-full bg-atmo-led-warn/20" />
            </div>
            <div className="absolute bottom-1 left-2 text-[6px] font-mono text-atmo-led-warn/40 uppercase tracking-widest">
               Band_Split: 3-Way // Res: {(fx.params.spectral?.resonance || 0).toFixed(2)}
            </div>
         </div>

         <div className="grid grid-cols-2 gap-4">
           <AtmoKnob label="RESONANCE" value={fx.params.spectral?.resonance || 0.5} min={0} max={1} step={0.01}
            onChange={(v) => fx.updateParam("spectral", { ...fx.params.spectral, resonance: v })} />
           <AtmoKnob label="PRISM FEED" value={fx.params.spectral?.feedback || 0.5} min={0} max={0.99} step={0.01}
            onChange={(v) => fx.updateParam("spectral", { ...fx.params.spectral, feedback: v })} />
         </div>
         <MixerSlider label="Prism Wash" value={fx.params.spectral?.wash || 0.2} min={0} max={1} step={0.01} 
          onChange={(v) => fx.updateParam("spectral", { ...fx.params.spectral, wash: v })} />
         <MixerSlider label="Spectral Shift" value={fx.params.spectral?.shift || 0} min={-12} max={12} step={1} unit="st"
          onChange={(v) => fx.updateParam("spectral", { ...fx.params.spectral, shift: v })} />
       </div>
    </AtmoPanel>
  );
};

export const AlchemyUnit = ({ fx }: { fx: FXState }) => {
  return (
    <AtmoPanel title="Harmonic Alchemy // Core" colorClass="text-atmo-accent">
       <div className="flex justify-between items-center mb-4">
          <span className="text-[9px] text-atmo-aluminum italic">Transmute harmonic density.</span>
          <AtmoToggle 
            label="Alchemy" 
            active={fx.params.alchemy?.enabled} 
            onChange={(active) => fx.updateParam("alchemy", { ...fx.params.alchemy, enabled: active })} 
          />
       </div>
       <div className={`space-y-6 flex flex-col items-center transition-opacity ${fx.params.alchemy?.enabled ? 'opacity-100' : 'opacity-20 pointer-events-none'}`}>
         <div className="w-full h-16 sm:h-20 bg-black hifi-recessed rounded-lg overflow-hidden relative group">
            <div className="absolute inset-0 opacity-40">
               <SpectrumVisualizer color="rgba(0, 191, 255, 0.3)" bars={24} />
            </div>
            <div className="absolute inset-0 z-10 transition-transform duration-500 group-hover:scale-105">
               <AlchemyTransmutationVisualizer 
                  mix={fx.params.alchemy?.mix ?? 0.2} 
                  active={!!(fx.isPlaying && fx.params.alchemy?.enabled)} 
               />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-atmo-accent/10 to-transparent pointer-events-none" />
            <div className="absolute bottom-1 right-2 text-[6px] font-mono text-atmo-accent opacity-40 uppercase tracking-widest">
               Density_Flux: {((fx.params.alchemy?.mix ?? 0) * 100).toFixed(0)}%
            </div>
         </div>
         <AtmoKnob label="REACTION" value={fx.params.alchemy?.mix || 0.2} min={0} max={1} step={0.01} 
          onChange={(v) => fx.updateParam("alchemy", { ...fx.params.alchemy, mix: v })} />
          
         <div className="bg-black/40 p-2 rounded border border-atmo-steel-dark flex items-center gap-3 w-full hifi-recessed group cursor-help">
            <FlaskConical className="w-3.5 h-3.5 text-atmo-accent group-hover:rotate-12 transition-transform oled-content" />
            <div className="flex flex-col">
              <span className="text-[7px] font-black uppercase text-atmo-accent opacity-60 tracking-[0.2em]">Synthesis: PHILOSOPHER</span>
              <span className="text-[6px] font-mono text-atmo-aluminum/40 uppercase">Isotope_Stability: {fx.isPlaying ? 'FLUX' : 'CRITICAL'}</span>
            </div>
         </div>
       </div>
    </AtmoPanel>
  );
};
