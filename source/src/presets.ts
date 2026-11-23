import { Preset, FXParams } from './types';
import { DEMO_SAMPLES } from './constants';

const DEFAULT_PARAMS: FXParams = {
  planetary: { speed: 0.5, mass: 1, enabled: true },
  tesseract: { x: 0, y: 0, z: 0, w: 0, fold: 0.5, enabled: true },
  blackhole: { pull: 0.2, enabled: true },
  dsp: { warp: 1, bits: 16, enabled: true },
  stereo: { width: 1, drift: 0.5, enabled: true },
  sampler: { pos: 0.5, size: 0.1, density: 10, pitch: 1, sampleUrl: DEMO_SAMPLES[0].url, enabled: true },
  spectral: { feedback: 0.5, shift: 0, resonance: 0.5, wash: 0.2, enabled: true },
  alchemy: { mix: 0.2, enabled: true },
  sequencer: { steps: new Array(16).fill(true), enabled: true }
};

export const FACTORY_PRESETS: Preset[] = [
  {
    id: 'f-1',
    name: 'DYSTOPIAN_BASS_V1',
    createdAt: 1714675200000,
    params: {
      ...DEFAULT_PARAMS,
      sampler: { ...DEFAULT_PARAMS.sampler!, pitch: 0.5, size: 0.5, density: 15, sampleUrl: DEMO_SAMPLES[4].url }, // SUB_CORE
      dsp: { ...DEFAULT_PARAMS.dsp!, bits: 6, warp: 3.5 },
      blackhole: { pull: 0.9, enabled: true },
      alchemy: { mix: 0.7, enabled: true },
      tesseract: { ...DEFAULT_PARAMS.tesseract!, fold: 0.9, x: 0.8 },
      planetary: { ...DEFAULT_PARAMS.planetary!, speed: 0.15, mass: 2.0 }
    }
  },
  {
    id: 'f-2',
    name: 'GEOMETRIC_ARP_STORM',
    createdAt: 1714675200001,
    params: {
      ...DEFAULT_PARAMS,
      sampler: { ...DEFAULT_PARAMS.sampler!, pitch: 1.5, size: 0.05, density: 40, sampleUrl: DEMO_SAMPLES[5].url }, // ARP_SHIMMER
      planetary: { ...DEFAULT_PARAMS.planetary!, speed: 0.9, mass: 0.5 },
      tesseract: { ...DEFAULT_PARAMS.tesseract!, fold: 0.4, w: 0.7, x: -0.5 },
      alchemy: { mix: 0.9, enabled: true },
      spectral: { ...DEFAULT_PARAMS.spectral!, feedback: 0.85, resonance: 0.8 },
      stereo: { ...DEFAULT_PARAMS.stereo!, width: 2.0, drift: 0.8 }
    }
  },
  {
    id: 'f-3',
    name: 'DARK_MATTER_SUB',
    createdAt: 1714675200002,
    params: {
      ...DEFAULT_PARAMS,
      sampler: { ...DEFAULT_PARAMS.sampler!, pitch: 0.25, size: 0.8, density: 10, sampleUrl: DEMO_SAMPLES[4].url }, // SUB_CORE
      blackhole: { pull: 0.98, enabled: true },
      dsp: { ...DEFAULT_PARAMS.dsp!, bits: 4, warp: 5.0 },
      alchemy: { mix: 0.2, enabled: true },
      tesseract: { ...DEFAULT_PARAMS.tesseract!, fold: 0.1 },
      stereo: { ...DEFAULT_PARAMS.stereo!, width: 0.3 }
    }
  },
  {
    id: 'f-4',
    name: 'FRACTAL_LATTICE_ARP',
    createdAt: 1714675200003,
    params: {
      ...DEFAULT_PARAMS,
      sampler: { ...DEFAULT_PARAMS.sampler!, pitch: 1.25, size: 0.1, density: 25, sampleUrl: DEMO_SAMPLES[3].url }, // QNT_DATA
      planetary: { ...DEFAULT_PARAMS.planetary!, speed: 0.6, mass: 1.2 },
      tesseract: { ...DEFAULT_PARAMS.tesseract!, fold: 0.8, w: 1.2, z: 0.6 },
      alchemy: { mix: 0.8, enabled: true },
      spectral: { ...DEFAULT_PARAMS.spectral!, feedback: 0.6, shift: 1.5, wash: 0.8 },
      stereo: { ...DEFAULT_PARAMS.stereo!, width: 1.5 }
    }
  },
  {
    id: 'f-5',
    name: 'SHIMMERING_ORBITAL_ARP',
    createdAt: 1714675200004,
    params: {
      ...DEFAULT_PARAMS,
      sampler: { ...DEFAULT_PARAMS.sampler!, pitch: 2.0, size: 0.05, density: 30, sampleUrl: DEMO_SAMPLES[5].url }, // ARP_SHIMMER
      spectral: { ...DEFAULT_PARAMS.spectral!, feedback: 0.8, resonance: 0.9, wash: 1.0, shift: 12 },
      tesseract: { ...DEFAULT_PARAMS.tesseract!, fold: 0.3, y: 0.8 },
      planetary: { ...DEFAULT_PARAMS.planetary!, speed: 1.2 },
      stereo: { ...DEFAULT_PARAMS.stereo!, width: 2.0, drift: 0.9 }
    }
  },
  {
    id: 'f-6',
    name: 'TITANIC_SUB_RELATIVITY',
    createdAt: 1714675200005,
    params: {
      ...DEFAULT_PARAMS,
      sampler: { ...DEFAULT_PARAMS.sampler!, pitch: 0.35, size: 0.8, density: 10, sampleUrl: DEMO_SAMPLES[4].url }, // SUB_CORE
      dsp: { ...DEFAULT_PARAMS.dsp!, bits: 12, warp: 4.5 },
      blackhole: { pull: 0.9, enabled: true },
      alchemy: { mix: 1.0, enabled: true },
      planetary: { ...DEFAULT_PARAMS.planetary!, mass: 5.0, speed: 0.2 },
      spectral: { ...DEFAULT_PARAMS.spectral!, resonance: 1.0, feedback: 0.4 }
    }
  }
];
