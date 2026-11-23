import React from 'react';

export interface FXParams {
  planetary?: {
    speed: number;
    mass: number;
    enabled: boolean;
  };
  tesseract?: {
    x: number;
    y: number;
    z: number;
    w: number;
    fold?: number;
    enabled: boolean;
  };
  blackhole?: {
    pull: number;
    enabled: boolean;
  };
  dsp?: {
    warp: number;
    bits: number;
    enabled: boolean;
  };
  stereo?: {
    width: number;
    drift: number;
    enabled: boolean;
  };
  sampler?: {
    pos: number;
    size: number;
    density: number;
    pitch: number;
    sampleUrl?: string;
    enabled: boolean;
  };
  spectral?: {
    feedback: number;
    shift: number;
    resonance?: number;
    wash?: number;
    enabled: boolean;
  };
  alchemy?: {
    mix: number;
    enabled: boolean;
  };
  modulation?: {
    slots: {
      source: string; // 'LFO' | 'MIDI_CC' | 'PLANETARY' | etc
      target: string; // 'dsp.warp' | 'stereo.width' | etc
      amount: number;
      enabled: boolean;
    }[];
    enabled: boolean;
  };
  morphing?: {
    snapshotA?: FXParams;
    snapshotB?: FXParams;
    x: number; // 0-1 interpolation
    enabled: boolean;
  };
  aiKernel?: {
    sensitivity: number;
    hints: string[];
    enabled: boolean;
  };
  sequencer?: {
    steps: boolean[];
    enabled: boolean;
    gateLag?: number;
  };
}

export interface FXState {
  params: FXParams;
  updateParam: (key: keyof FXParams, value: any) => void;
  presets: Preset[];
  savePreset: (name: string, category?: string) => void;
  loadPreset: (preset: Preset) => void;
  deletePreset: (id: string) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  currentStep: number;
}

export interface EngineDiagnostics {
  contextState: 'uninitialized' | AudioContextState;
  sampleRate: number;
  baseLatencyMs: number;
  outputLatencyMs: number;
  masterGain: number;
  analyserFftSize: number;
  nodeCount: number;
  dspNodes: string[];
  bufferLoaded: boolean;
  bufferDurationSec: number;
  signalRms: number;
  signalPeak: number;
}

export interface SelfTestResult {
  ok: boolean;
  startedAt: number;
  durationMs: number;
  sampleRate: number;
  channels: number;
  frames: number;
  peak: number;
  rms: number;
  checks: { name: string; ok: boolean; detail: string }[];
}

export interface Preset {
  id: string;
  name: string;
  category?: string;
  tags?: string[];
  params: FXParams;
  createdAt: number;
}
