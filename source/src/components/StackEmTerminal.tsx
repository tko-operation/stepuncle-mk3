import React, { useState, useEffect } from 'react';
import { 
  Terminal, Cpu, Network, Zap, Activity, Brain, 
  Layers, Maximize2, Minimize2, Move, Save, Trash2
} from "lucide-react";
import { FXState, FXParams } from '../types';
import { AtmoPanel, AtmoKnob, AtmoToggle, AtmoButton, MixerSlider } from './StepuncleUI';
import { StepuncleEngineMonitor } from './StepuncleEngineMonitor';
import { audioEngine } from '../services/AudioEngine';
import { SpectrumVisualizer, WaveformVisualizer } from './TelemVisualizers';

const HarmonicStabilityMeter = ({ hints }: { hints: string[] }) => {
  const isCritical = hints.some(h => h.includes('CRITICAL') || h.includes('VOID'));
  const isWarning = hints.some(h => h.includes('HIGH') || h.includes('FLUX'));
  
  let color = 'bg-atmo-accent';
  let label = 'STABLE';
  let percentage = 100;

  if (isCritical) {
    color = 'bg-mixer-red';
    label = 'CRITICAL';
    percentage = 35 + Math.random() * 10;
  } else if (isWarning) {
    color = 'bg-atmo-led-warn';
    label = 'UNSTABLE';
    percentage = 65 + Math.random() * 15;
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center text-[8px] font-black font-mono uppercase tracking-widest">
        <span className="text-atmo-aluminum/60">Orbital_Stability</span>
        <span className={isCritical ? 'text-mixer-red' : isWarning ? 'text-atmo-led-warn' : 'text-atmo-accent'}>{label}</span>
      </div>
      <div className="h-4 bg-black/40 rounded-full border border-white/5 p-1 flex items-center relative overflow-hidden hifi-recessed">
        <div 
          className={`h-full rounded-full transition-all duration-1000 ${color} shadow-[0_0_10px_currentColor]`}
          style={{ width: `${percentage}%` }}
        />
        <div className="absolute inset-0 blueprint-grid opacity-10" />
      </div>
    </div>
  );
};

const NeuralFluxVisualizer = ({ hints, active }: { hints: string[], active: boolean }) => {
  const isCritical = hints.some(h => h.includes('CRITICAL') || h.includes('VOID') || h.includes('HIGH'));
  const colorClass = isCritical ? (hints.some(h => h.includes('CRITICAL')) ? 'bg-mixer-red' : 'bg-atmo-led-warn') : 'bg-atmo-accent';
  const shadowClass = isCritical ? (hints.some(h => h.includes('CRITICAL')) ? 'shadow-[0_0_15px_rgba(255,50,50,0.5)]' : 'shadow-[0_0_15px_rgba(255,165,0,0.5)]') : 'shadow-[0_0_15px_rgba(0,191,255,0.5)]';

  return (
    <div className={`flex gap-1 h-8 items-end transition-all duration-1000 ${active ? 'opacity-100' : 'opacity-20'}`}>
      {Array.from({ length: 32 }).map((_, i) => {
        const height = active ? Math.random() * 100 : 10;
        return (
          <div 
            key={i} 
            className={`w-1 rounded-t-sm transition-all duration-300 ${colorClass} ${shadowClass}`}
            style={{ 
              height: `${height}%`,
              opacity: 0.3 + (height / 100) * 0.7
            }}
          />
        );
      })}
    </div>
  );
};

export const StackEmTerminal = ({ fx }: { fx: FXState }) => {
  const [activeTab, setActiveTab] = useState<'SIGNAL' | 'MOD' | 'MORPH' | 'AI' | 'ENGINE'>('SIGNAL');
  const [hoverHint, setHoverHint] = useState<string | null>(null);

  const hints = fx.params.aiKernel?.hints || ['SYSTEM_INIT: STANDBY'];

  const handleSaveSnapshot = (slot: 'A' | 'B') => {
    const currentParams = JSON.parse(JSON.stringify(fx.params));
    fx.updateParam('morphing', {
      ...fx.params.morphing,
      [`snapshot${slot}`]: currentParams,
      enabled: true
    });
  };

  const modSources = ['LFO_1', 'LFO_2', 'ENV_AMP', 'ENV_MOD', 'CHAOS', 'RAND_STEP', 'PLANETARY', 'VELOCITY'];
  const modTargets = ['dsp.warp', 'dsp.bits', 'stereo.width', 'spectral.feedback', 'spectral.shift', 'sampler.pitch', 'tesseract.fold', 'alchemy.mix'];

  // All 16 patch slots are editable and persisted in params.modulation.slots.
  const slots = Array.from({ length: 16 }).map((_, index) => {
    const stored = fx.params.modulation?.slots?.[index];
    return {
      source: stored?.source || modSources[index % modSources.length],
      target: stored?.target || modTargets[index % modTargets.length],
      amount: typeof stored?.amount === 'number' ? stored.amount : 0.5,
      enabled: stored?.enabled ?? index < 4
    };
  });

  const updateSlot = (index: number, patch: Partial<typeof slots[number]>) => {
    const next = slots.map((slot, i) => (i === index ? { ...slot, ...patch } : slot));
    fx.updateParam('modulation', { ...fx.params.modulation, slots: next, enabled: fx.params.modulation?.enabled ?? true });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* HEADER: KERNEL TELEMETRY */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <AtmoPanel title="STEPUNCLE_AI_KRNL // HINTS" colorClass="text-atmo-accent">
          <div className="oled-display oled-scanlines h-32 p-3 space-y-2 overflow-y-auto scrollbar-none flex flex-col justify-center">
            {hints.map((hint, i) => (
              <div key={i} className="flex items-center gap-2 text-[9px] font-mono text-atmo-accent oled-content font-black">
                <Brain className="w-3 h-3 shrink-0" />
                <span className="animate-pulse">{hint}</span>
              </div>
            ))}
            {!fx.isPlaying && (
              <div className="text-[8px] font-mono text-atmo-accent/40 uppercase italic">
                Awaiting signal for spectral heuristic...
              </div>
            )}
          </div>
        </AtmoPanel>

        <div className="md:col-span-2 bg-black/40 border border-atmo-steel-dark rounded-3xl p-6 hifi-recessed flex items-center justify-between gap-8">
           <div className="flex-1 space-y-2">
              <h3 className="text-[10px] font-black font-mono text-atmo-led-warn uppercase tracking-[0.3em]">Module_Orchestration_Grid</h3>
              <p className="text-[9px] text-atmo-aluminum italic leading-relaxed">STEPUNCLE Standard v4.2 Signal Chain. 18 logic-slots mapped to dimensional nodes.</p>
           </div>
           <div className="grid grid-cols-6 gap-1">
              {Array.from({ length: 18 }).map((_, i) => (
                <div 
                  key={i} 
                  className={`w-3 h-3 rounded-full border border-atmo-steel-dark transition-all duration-500 ${fx.isPlaying ? 'animate-pulse' : ''}`}
                  style={{ 
                    backgroundColor: fx.isPlaying ? `rgba(var(--atmo-accent-rgb), ${0.1 + Math.random() * 0.4})` : 'transparent',
                    boxShadow: fx.isPlaying ? `0 0 5px rgba(var(--atmo-accent-rgb), 0.5)` : 'none'
                  }}
                />
              ))}
           </div>
        </div>
      </div>

      {/* MAIN INTERFACE: TABBED MODULES */}
      <div className="bg-atmo-bg border-[4px] border-atmo-steel-dark rounded-3xl hifi-extruded overflow-hidden shadow-atmo">
        <nav className="flex border-b border-atmo-steel-dark bg-black/20">
          {(['SIGNAL', 'MOD', 'MORPH', 'AI', 'ENGINE'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`
                flex-1 py-4 text-[10px] font-black font-mono tracking-[0.3em] transition-all uppercase relative
                ${activeTab === tab ? 'text-atmo-accent bg-atmo-accent/5' : 'text-atmo-steel-dark hover:text-atmo-aluminum'}
              `}
            >
              [ {tab}_LAYER ]
              {activeTab === tab && <div className="absolute bottom-0 inset-x-0 h-1 bg-atmo-accent shadow-[0_0_10px_cyan]" />}
            </button>
          ))}
        </nav>

        <div className="p-8 min-h-[400px]">
          {activeTab === 'SIGNAL' && (
            <div className="space-y-8">
               <div className="flex justify-between items-center mb-8">
                  <div className="space-y-1">
                     <h2 className="text-2xl font-black italic text-atmo-steel-light uppercase tracking-tighter">Signal_Flow_Map</h2>
                     <p className="text-[10px] font-mono text-atmo-aluminum uppercase tracking-widest opacity-60">Full Signal Chain Visualization</p>
                  </div>
                  <AtmoToggle label="Oversampling 4x" active />
               </div>

               <div className="relative h-64 border border-white/5 bg-black/40 rounded-xl hifi-recessed flex items-center justify-center p-8">
                   <div className="absolute inset-0 opacity-10">
                      <WaveformVisualizer color="rgba(0, 191, 255, 0.4)" />
                   </div>
                   
                   {/* Simplified Signal Chain Graph */}
                   <div className="flex items-center gap-4 z-10 w-full justify-between overflow-x-auto pb-4 scrollbar-none">
                      {['SAMPLER', 'BITCRUSH', 'DYSTOPIA', 'GRAVITY', 'ALCHEMY', 'SHIFT', 'FILTER', 'PHASER', 'TESS_FOLD', 'M/S_MATRIX', 'SPACE_ECHO', 'SPATIAL', 'REVERB'].map((label, i) => (
                        <React.Fragment key={label}>
                          <div 
                            className={`bg-black/60 p-3 rounded-lg border border-atmo-steel-dark group cursor-help hover:border-atmo-accent transition-all relative shrink-0 ${fx.isPlaying ? 'animate-in fade-in' : ''}`}
                            onMouseEnter={() => setHoverHint(label)}
                            onMouseLeave={() => setHoverHint(null)}
                            style={{
                                boxShadow: fx.isPlaying ? `0 0 ${10 + Math.random() * 20}px rgba(var(--atmo-accent-rgb), 0.2)` : 'none',
                                transform: fx.isPlaying ? `scale(${1 + Math.random() * 0.05})` : 'scale(1)'
                            }}
                          >
                            <span className="text-[7px] font-mono text-atmo-accent uppercase tracking-tighter">{label}</span>
                            <div className={`mt-2 w-full h-1 rounded-full ${fx.isPlaying ? 'bg-atmo-accent animate-pulse shadow-[0_0_10px_cyan]' : 'bg-atmo-steel-dark'}`} />
                            
                            {/* Hover Status */}
                            {hoverHint === label && (
                              <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-32 bg-atmo-bg border border-atmo-accent p-2 text-[6px] font-mono text-atmo-accent rounded shadow-atmo z-50 animate-in fade-in zoom-in">
                                NODE_STATUS: OPTIMAL
                                LATENCY: {i * 1.2}ms
                                LOAD: {(Math.random() * 5).toFixed(2)}%
                              </div>
                            )}
                          </div>
                          {i < 12 && <div className={`h-[1px] flex-1 ${fx.isPlaying ? 'bg-atmo-accent/40 shadow-[0_0_5px_cyan]' : 'bg-atmo-steel-dark'}`} />}
                        </React.Fragment>
                      ))}
                   </div>
               </div>
            </div>
          )}

          {activeTab === 'MOD' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center px-2">
                <span className="text-[10px] font-black uppercase text-atmo-led-warn tracking-[0.4em]">Neural Patch Bay // 16-Slots (all editable)</span>
                <AtmoToggle label="Neural Link" active={fx.params.modulation?.enabled} onChange={(v) => fx.updateParam('modulation', { ...fx.params.modulation, enabled: v })} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {slots.map((slot, i) => (
                    <div key={i} className={`p-4 rounded-xl border hifi-recessed flex items-center justify-between gap-4 ${slot.enabled ? 'bg-black/40 border-atmo-steel-dark' : 'bg-black/20 border-atmo-steel-dark/50 opacity-60'}`}>
                       <div className="flex flex-col gap-2">
                          <label className="text-[7px] font-black uppercase text-atmo-aluminum/60">Slot {i + 1} · Source</label>
                          <select 
                            className="bg-atmo-bg border border-atmo-steel-dark text-[9px] font-mono text-atmo-accent p-1 rounded"
                            value={slot.source}
                            onChange={(event) => updateSlot(i, { source: event.target.value })}
                          >
                            {modSources.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                       </div>
                       <div className="w-4 h-px bg-atmo-steel-dark shrink-0" />
                       <div className="flex-1">
                          <MixerSlider label="Amount" value={slot.amount} min={-1} max={1} step={0.01} onChange={(value) => updateSlot(i, { amount: value })} />
                       </div>
                       <div className="w-4 h-px bg-atmo-steel-dark shrink-0" />
                       <div className="flex flex-col gap-2">
                          <label className="text-[7px] font-black uppercase text-atmo-aluminum/60">Slot {i + 1} · Target</label>
                          <select 
                            className="bg-atmo-bg border border-atmo-steel-dark text-[9px] font-mono text-atmo-accent p-1 rounded"
                            value={slot.target}
                            onChange={(event) => updateSlot(i, { target: event.target.value })}
                          >
                            {modTargets.map(t => <option key={t} value={t}>{t}</option>)}
                          </select>
                       </div>
                       <button
                         onClick={() => updateSlot(i, { enabled: !slot.enabled })}
                         className={`text-[8px] font-mono font-black uppercase px-2 py-1 rounded border transition-colors ${slot.enabled ? 'border-atmo-accent text-atmo-accent' : 'border-atmo-steel-dark text-atmo-aluminum/40'}`}
                         title={slot.enabled ? 'Disable slot' : 'Enable slot'}
                       >
                         {slot.enabled ? 'ON' : 'OFF'}
                       </button>
                    </div>
                 ))}
              </div>
              <p className="text-center text-[8px] font-mono text-atmo-aluminum italic opacity-50 pt-4">All 16 slots are live in the patch bay — no hidden slots.</p>
            </div>
          )}

          {activeTab === 'MORPH' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-8">
                <div className="space-y-2">
                   <h2 className="text-xl font-black italic text-atmo-steel-light uppercase">Vector_Morphing_Core</h2>
                   <p className="text-[10px] text-atmo-aluminum italic">Sample-accurate interpolation between snapshots Alpha and Beta.</p>
                </div>

                <div className="flex gap-4">
                   <button 
                     onClick={() => handleSaveSnapshot('A')}
                     className="flex-1 p-4 bg-atmo-bg border border-atmo-accent hover:bg-atmo-accent/10 rounded-xl flex flex-col items-center gap-2 group transition-all"
                   >
                      <Save className="w-6 h-6 text-atmo-accent group-hover:scale-110 transition-transform" />
                      <span className="text-[9px] font-black font-mono text-atmo-accent uppercase">Store_Alpha</span>
                   </button>
                   <button 
                     onClick={() => handleSaveSnapshot('B')}
                     className="flex-1 p-4 bg-atmo-bg border border-mixer-red hover:bg-mixer-red/10 rounded-xl flex flex-col items-center gap-2 group transition-all"
                   >
                      <Save className="w-6 h-6 text-mixer-red group-hover:scale-110 transition-transform" />
                      <span className="text-[9px] font-black font-mono text-mixer-red uppercase">Store_Beta</span>
                   </button>
                </div>

                <div className="space-y-4 pt-4 border-t border-atmo-steel-dark">
                   <div className="flex justify-between items-center text-[10px] font-black font-mono uppercase">
                      <span className="text-atmo-accent">Alpha</span>
                      <span className="text-atmo-aluminum opacity-40">Crossfade_Mixer</span>
                      <span className="text-mixer-red">Beta</span>
                   </div>
                   <MixerSlider 
                      label="" 
                      value={fx.params.morphing?.x || 0} 
                      min={0} max={1} step={0.01} 
                      onChange={(v) => fx.updateParam('morphing', { ...fx.params.morphing, x: v, enabled: true })} 
                   />
                   <AtmoToggle 
                    label="Enable Morph Interp" 
                    active={fx.params.morphing?.enabled} 
                    onChange={(v) => fx.updateParam('morphing', { ...fx.params.morphing, enabled: v })} 
                   />
                </div>
              </div>

              {/* XY PAD VISUALIZER */}
              <div className="aspect-square bg-black/40 border-2 border-atmo-steel-dark rounded-3xl relative hifi-recessed overflow-hidden cursor-crosshair group">
                 <div className="absolute inset-0 blueprint-grid opacity-20" />
                 <div className="absolute inset-x-0 top-1/2 h-px bg-atmo-accent/20" />
                 <div className="absolute inset-y-0 left-1/2 w-px bg-atmo-accent/20" />
                 
                 {/* Snapshots */}
                 <div className="absolute top-8 left-8 flex flex-col items-center gap-1 opacity-40">
                    <div className="w-2 h-2 rounded-full bg-atmo-accent" />
                    <span className="text-[7px] font-mono text-atmo-accent">ALPHA</span>
                 </div>
                 <div className="absolute bottom-8 right-8 flex flex-col items-center gap-1 opacity-40">
                    <div className="w-2 h-2 rounded-full bg-mixer-red" />
                    <span className="text-[7px] font-mono text-mixer-red">BETA</span>
                 </div>

                 {/* Current Head */}
                 <div 
                    className="absolute w-12 h-12 -ml-6 -mt-6 border border-atmo-accent bg-atmo-accent/10 rounded-full flex items-center justify-center shadow-[0_0_20px_cyan] transition-all duration-300"
                    style={{ 
                      left: `${8 * 4 + (fx.params.morphing?.x || 0) * (100 - 16 * 4)}%`,
                      top: `${8 * 4 + (fx.params.morphing?.x || 0) * (100 - 16 * 4)}%` // Just mapping diagonal for simplicity
                    }}
                 >
                    <div className="w-4 h-4 bg-atmo-accent rounded-full animate-ping" />
                    <Move className="w-6 h-6 text-atmo-accent opacity-40" />
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'AI' && (
            <div className="space-y-12">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="space-y-6">
                    <div className="space-y-2">
                       <h2 className="text-xl font-black italic text-atmo-accent uppercase">Neural_Kernel_Controller</h2>
                       <p className="text-[10px] text-atmo-aluminum italic leading-relaxed">
                          Spectral-assisted parameter optimization. The kernel analyzes the current harmonic distribution three times per second and provides atomic suggestions.
                       </p>
                    </div>
                    <div className="pt-4">
                      <MixerSlider 
                        label="Neural_Sensitivity" 
                        value={fx.params.aiKernel?.sensitivity || 0.5} 
                        min={0} max={1} step={0.001} 
                        onChange={(v) => fx.updateParam('aiKernel', { ...fx.params.aiKernel, sensitivity: v })} 
                      />
                      <div className="flex justify-between mt-1 text-[7px] font-mono text-atmo-accent/40 uppercase">
                        <span>Coarse_Input</span>
                        <span>Fine_Refinement</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 bg-black/60 rounded-2xl border border-atmo-accent/20 oled-scanlines space-y-6 relative overflow-hidden">
                     <div className="absolute top-0 right-0 p-4 opacity-20 pointer-events-none">
                        <Brain className={`w-16 h-16 ${fx.params.aiKernel?.hints?.some(h => h.includes('CRITICAL')) ? 'text-mixer-red' : 'text-atmo-accent'}`} />
                     </div>
                     
                     <div className="flex items-center gap-4 border-b border-atmo-accent/20 pb-4 relative z-10">
                        <Activity className={`w-8 h-8 oled-content ${fx.params.aiKernel?.hints?.some(h => h.includes('CRITICAL')) ? 'text-mixer-red' : 'text-atmo-accent'}`} />
                        <div>
                           <div className="text-[10px] font-black font-mono text-atmo-accent uppercase">Real-Time Spectral Heuristic</div>
                           <div className="text-[8px] font-mono text-atmo-accent/40 uppercase tracking-widest">Active_Protocol: OPTIMIZER_v0.5</div>
                        </div>
                     </div>
                     
                     <div className="space-y-4 relative z-10">
                        <div className="py-2">
                           <NeuralFluxVisualizer hints={hints} active={fx.isPlaying} />
                        </div>
                        <div className="space-y-4">
                           <HarmonicStabilityMeter hints={hints} />
                        </div>
                        <div className="text-[10px] font-mono text-atmo-aluminum/80 bg-atmo-accent/5 p-4 rounded border border-atmo-accent/10 italic leading-relaxed">
                          {hints[0] === 'HARMONIC_STABILITY: OPTIMAL' 
                            ? ">>> Signal structure is balanced. Recommend maintaining current orbital mass for optimal spectral propagation."
                            : ">>> Variance detected in higher orbits. Consider increasing warp bits or adjusting dimensional fold for tighter signal focus."
                          }
                        </div>
                     </div>
                  </div>
               </div>

               <div className="border-t border-atmo-steel-dark pt-8 flex items-center justify-between">
                  <div className="flex items-center gap-12">
                     <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-atmo-accent rounded-full animate-ping" />
                        <span className="text-[8px] font-mono text-atmo-accent uppercase tracking-[0.4em]">Stepuncle_Core: OK</span>
                     </div>
                     <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-atmo-accent/40 rounded-full" />
                        <span className="text-[8px] font-mono text-atmo-aluminum/40 uppercase tracking-[0.4em]">Auth_Key: ATMO-7195-FA</span>
                     </div>
                  </div>
                  <AtmoButton 
                    variant="secondary" 
                    className="!text-[9px]"
                    onClick={() => {
                      const hints = audioEngine.getAIHints();
                      fx.updateParam('aiKernel', { ...fx.params.aiKernel, hints, sensitivity: fx.params.aiKernel?.sensitivity ?? 0.5, enabled: true });
                    }}
                  >Restart AI Kernel</AtmoButton>
               </div>
            </div>
          )}
          {activeTab === 'ENGINE' && (
            <StepuncleEngineMonitor fx={fx} />
          )}
        </div>
      </div>
    </div>
  );
};
