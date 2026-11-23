import React from 'react';
import { Activity, Cpu, PlayCircle, ShieldCheck, TriangleAlert } from 'lucide-react';
import { FXState, EngineDiagnostics, SelfTestResult } from '../types';
import { audioEngine } from '../services/AudioEngine';
import { AtmoPanel, AtmoButton } from './StepuncleUI';

const EMPTY_DIAGNOSTICS: EngineDiagnostics = {
  contextState: 'uninitialized',
  sampleRate: 0,
  baseLatencyMs: 0,
  outputLatencyMs: 0,
  masterGain: 0,
  analyserFftSize: 0,
  nodeCount: 0,
  dspNodes: [],
  bufferLoaded: false,
  bufferDurationSec: 0,
  signalRms: 0,
  signalPeak: 0
};

/**
 * ENGINE_LAYER: measured audio-engine state plus a real offline self-test.
 * Every number here comes from the live AudioContext or the rendered buffer,
 * so this panel reports silence and missing nodes instead of hiding them.
 */
export const StepuncleEngineMonitor = ({ fx }: { fx: FXState }) => {
  const [diagnostics, setDiagnostics] = React.useState<EngineDiagnostics>(EMPTY_DIAGNOSTICS);
  const [selfTest, setSelfTest] = React.useState<SelfTestResult | null>(null);
  const [testing, setTesting] = React.useState(false);

  React.useEffect(() => {
    const read = () => setDiagnostics(audioEngine.getDiagnostics());
    read();
    const id = window.setInterval(read, 1000);
    return () => window.clearInterval(id);
  }, []);

  const runSelfTest = async () => {
    if (testing) return;
    setTesting(true);
    try {
      const result = await audioEngine.runSelfTest();
      setSelfTest(result);
      setDiagnostics(audioEngine.getDiagnostics());
    } finally {
      setTesting(false);
    }
  };

  const rows: { label: string; value: string; tone?: 'ok' | 'warn' | 'bad' }[] = [
    { label: 'Context_State', value: String(diagnostics.contextState).toUpperCase(), tone: diagnostics.contextState === 'running' ? 'ok' : diagnostics.contextState === 'suspended' ? 'warn' : 'bad' },
    { label: 'Sample_Rate', value: diagnostics.sampleRate ? `${diagnostics.sampleRate} Hz` : '—', tone: diagnostics.sampleRate === 44100 || diagnostics.sampleRate === 48000 ? 'ok' : 'warn' },
    { label: 'Base_Latency', value: `${diagnostics.baseLatencyMs} ms`, tone: diagnostics.baseLatencyMs > 0 && diagnostics.baseLatencyMs < 30 ? 'ok' : 'warn' },
    { label: 'Output_Latency', value: `${diagnostics.outputLatencyMs} ms` },
    { label: 'Master_Gain', value: diagnostics.masterGain.toFixed(2) },
    { label: 'Graph_Nodes', value: String(diagnostics.nodeCount), tone: diagnostics.nodeCount >= 10 ? 'ok' : diagnostics.nodeCount > 0 ? 'warn' : 'bad' },
    { label: 'Signal_Peak', value: diagnostics.signalPeak.toFixed(3), tone: diagnostics.signalPeak > 0 ? 'ok' : fx.isPlaying ? 'warn' : undefined },
    { label: 'Signal_RMS', value: diagnostics.signalRms.toFixed(3) },
    { label: 'Read_Buffer', value: diagnostics.bufferLoaded ? `${diagnostics.bufferDurationSec.toFixed(2)} s` : 'empty', tone: diagnostics.bufferLoaded ? 'ok' : 'warn' },
    { label: 'Analyser_FFT', value: diagnostics.analyserFftSize ? String(diagnostics.analyserFftSize) : '—' }
  ];

  const toneClass = (tone?: 'ok' | 'warn' | 'bad') =>
    tone === 'ok' ? 'text-atmo-accent' : tone === 'warn' ? 'text-atmo-led-warn' : tone === 'bad' ? 'text-mixer-red' : 'text-atmo-aluminum';

  const passed = selfTest ? selfTest.checks.filter(c => c.ok).length : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AtmoPanel title="Engine_Diagnostics // Live_IO" colorClass="text-atmo-accent">
          <div className="space-y-2 font-mono">
            {rows.map(row => (
              <div key={row.label} className="flex items-center justify-between border-b border-white/5 pb-1 text-[10px]">
                <span className="uppercase tracking-widest text-atmo-aluminum/60">{row.label}</span>
                <span className={`font-black ${toneClass(row.tone)}`}>{row.value}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1">
            <div className="text-[8px] font-mono uppercase tracking-[0.3em] text-atmo-aluminum/40">DSP_Node_List</div>
            <div className="flex flex-wrap gap-1">
              {(diagnostics.dspNodes.length ? diagnostics.dspNodes : ['no_nodes']).map(node => (
                <span key={node} className="text-[7px] font-mono uppercase px-2 py-1 rounded border border-atmo-steel-dark bg-black/40 text-atmo-accent/80">
                  {node}
                </span>
              ))}
            </div>
          </div>
        </AtmoPanel>

        <AtmoPanel title="Engine_Self_Test // Offline_Render" colorClass="text-atmo-led-warn">
          <div className="space-y-4">
            <p className="text-[10px] font-mono text-atmo-aluminum/70 leading-relaxed">
              1 s / 44.1 kHz stereo render through the same WaveShaper, limiter and gain primitives as the live graph.
              Silence, clipping and missing channels are reported as failures.
            </p>
            <AtmoButton variant="accent" onClick={runSelfTest} disabled={testing} className="!text-[9px] flex items-center gap-2">
              <PlayCircle className="w-3.5 h-3.5" />
              {testing ? 'RUNNING_SELF_TEST…' : 'RUN_SELF_TEST'}
            </AtmoButton>

            {selfTest && (
              <div className="space-y-3 border-t border-atmo-steel-dark pt-4">
                <div className={`flex items-center gap-2 text-[11px] font-black font-mono uppercase ${selfTest.ok ? 'text-atmo-accent' : 'text-mixer-red'}`}>
                  {selfTest.ok ? <ShieldCheck className="w-4 h-4" /> : <TriangleAlert className="w-4 h-4" />}
                  {selfTest.ok ? 'PASS' : 'FAIL'} · {passed}/{selfTest.checks.length} checks
                </div>
                <div className="grid grid-cols-2 gap-2 text-[9px] font-mono text-atmo-aluminum/70">
                  <span>Peak <span className="text-atmo-steel-light">{selfTest.peak.toFixed(4)}</span></span>
                  <span>RMS <span className="text-atmo-steel-light">{selfTest.rms.toFixed(4)}</span></span>
                  <span>Frames <span className="text-atmo-steel-light">{selfTest.frames}</span></span>
                  <span>Duration <span className="text-atmo-steel-light">{selfTest.durationMs} ms</span></span>
                </div>
                <div className="space-y-1 max-h-40 overflow-y-auto scrollbar-none">
                  {selfTest.checks.map(check => (
                    <div key={check.name} className="flex items-center justify-between gap-3 text-[9px] font-mono">
                      <span className="text-atmo-aluminum/60 uppercase">{check.name}</span>
                      <span className={check.ok ? 'text-atmo-accent' : 'text-mixer-red'}>{check.ok ? 'OK' : 'FAIL'} · {check.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </AtmoPanel>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-black/40 rounded-xl border border-atmo-steel-dark hifi-recessed flex items-center gap-3">
          <Cpu className="w-5 h-5 text-atmo-accent" />
          <div>
            <div className="text-[8px] font-mono uppercase text-atmo-aluminum/40 tracking-widest">Kernel</div>
            <div className="text-[10px] font-mono font-black text-atmo-steel-light">STEPUNCLE_CORE_V4</div>
          </div>
        </div>
        <div className="p-4 bg-black/40 rounded-xl border border-atmo-steel-dark hifi-recessed flex items-center gap-3">
          <Activity className="w-5 h-5 text-atmo-accent" />
          <div>
            <div className="text-[8px] font-mono uppercase text-atmo-aluminum/40 tracking-widest">Metering</div>
            <div className="text-[10px] font-mono font-black text-atmo-steel-light">ANALYSER {diagnostics.analyserFftSize || '—'} pt</div>
          </div>
        </div>
        <div className="p-4 bg-black/40 rounded-xl border border-atmo-steel-dark hifi-recessed">
          <div className="text-[8px] font-mono uppercase text-atmo-aluminum/40 tracking-widest">Output_Path</div>
          <div className="text-[10px] font-mono font-black text-atmo-steel-light">GAIN → LIMITER → ANALYSER → OUT</div>
        </div>
      </div>
    </div>
  );
};
