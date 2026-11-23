import React from 'react';
import { ExternalLink, Image as ImageIcon, Layers } from 'lucide-react';
import { AtmoPanel } from './StepuncleUI';

type Shot = {
  id: string;
  title: string;
  caption: string;
  file: string;
};

/**
 * Every production view of this build, captured 2026-11-23 at 1440×900 @2x.
 * Thumbnails are the optimised web copies; clicking opens the full-resolution PNG.
 */
export const STEPUNCLE_SHOTS: Shot[] = [
  { id: '01', title: 'RACK', caption: 'Master rack: sequencer, modulation hub, all DSP units, memory banks', file: 'stepuncle-01-rack-1440' },
  { id: '02', title: 'SIGNAL_LAYER', caption: '13-node signal chain with node status on hover', file: 'stepuncle-02-signal-layer-1440' },
  { id: '03', title: 'MOD_LAYER', caption: 'Neural patch bay — 16 slots, source / target / amount / on-off', file: 'stepuncle-03-mod-layer-1440' },
  { id: '04', title: 'MORPH_LAYER', caption: 'Snapshot A/B store and crossfade with XY head', file: 'stepuncle-04-morph-layer-1440' },
  { id: '05', title: 'AI_LAYER', caption: 'Neural kernel hints, sensitivity and stability meter', file: 'stepuncle-05-ai-layer-1440' },
  { id: '06', title: 'ENGINE_LAYER', caption: 'Live engine diagnostics before playback', file: 'stepuncle-06-engine-layer-1440' },
  { id: '07', title: 'ENGINE_SELFTEST', caption: 'Offline self-test PASS 6/6 — peak, frames, channels', file: 'stepuncle-07-engine-selftest-1440' },
  { id: '08', title: 'ENGINE_LIVE', caption: 'Running graph: 48 kHz, 16 nodes, peak 0.953', file: 'stepuncle-08-engine-live-1440' },
  { id: '09', title: 'SYSTEM_MANUAL', caption: 'Manual open with all sections and every control range', file: 'stepuncle-09-manual-1440' }
];

const base = import.meta.env.BASE_URL;

export const shotThumb = (file: string) => `${base}screens/${file}.jpg`;
export const shotFull = (file: string) => `${base}screens/${file}.png`;

export const StepuncleArchive: React.FC = () => {
  return (
    <div className="space-y-6">
      <AtmoPanel title="Visual_Archive // 9_Production_Views" colorClass="text-atmo-accent">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-atmo-steel-dark">
          <p className="text-[10px] font-mono text-atmo-aluminum/70 leading-relaxed max-w-2xl">
            Captured from this build on 2026-11-23 (1440×900, 2× scale). Thumbnails open the
            full-resolution PNG in a new tab; the same images are embedded in the downloadable
            manual and in the console product card.
          </p>
          <a
            href={`${base}STEPUNCLE-Atmo-Edition-v4.2-Manual.pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[9px] font-mono uppercase tracking-[0.3em] text-atmo-accent hover:underline flex items-center gap-2 shrink-0"
          >
            <Layers className="w-3.5 h-3.5" /> Manual_PDF
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pt-4">
          {STEPUNCLE_SHOTS.map(shot => (
            <a
              key={shot.file}
              href={shotFull(shot.file)}
              target="_blank"
              rel="noopener noreferrer"
              data-shot={shot.file}
              className="group block rounded-xl border border-atmo-steel-dark bg-black/30 overflow-hidden hover:border-atmo-accent transition-colors"
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                <img
                  src={shotThumb(shot.file)}
                  alt={`STEPUNCLE ${shot.title} — ${shot.caption}`}
                  loading="lazy"
                  className="w-full h-full object-cover object-top opacity-90 group-hover:opacity-100 transition-opacity"
                />
                <span className="absolute top-2 left-2 text-[8px] font-mono font-black uppercase px-2 py-1 rounded bg-black/70 border border-atmo-steel-dark text-atmo-accent">
                  {shot.id} · {shot.title}
                </span>
              </div>
              <div className="p-3 flex items-start gap-2">
                <ImageIcon className="w-3.5 h-3.5 text-atmo-accent shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-[10px] font-mono text-atmo-steel-light leading-snug">{shot.caption}</div>
                  <div className="text-[8px] font-mono uppercase tracking-widest text-atmo-aluminum/40 flex items-center gap-1">
                    {shot.file}.png <ExternalLink className="w-2.5 h-2.5" />
                  </div>
                </div>
              </div>
            </a>
          ))}
        </div>
      </AtmoPanel>
    </div>
  );
};
