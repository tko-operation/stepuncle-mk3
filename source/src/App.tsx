/** 
 * @license 
 * SPDX-License-Identifier: Apache-2.0 
 */

import React, { useState, useCallback, useEffect } from 'react';
import { FXParams, FXState, Preset } from './types';
import { StepuncleMasterGrid } from './components/StepuncleMasterGrid';
import { 
  HyperPlanetaryStepuncle, 
  DSPOverdriveUnit, 
  StereoImageUnit, 
  DemetrWarpSampler 
} from './components/Units';
import { AtmoPanel, AtmoPresetVault, StepuncleManual } from './components/StepuncleUI';
import { DEMO_SAMPLES } from './constants';
import { audioEngine } from './services/AudioEngine';
import { midiService } from './services/MidiService';
import { FACTORY_PRESETS } from './presets';
import { presetService } from './services/PresetService';
import { betaTestService } from './services/BetaTestService';
import { STORAGE_KEYS, readWithLegacyFallback } from './services/storageKeys';

const INITIAL_PARAMS: FXParams = {
  planetary: { speed: 0.5, mass: 1, enabled: true },
  tesseract: { x: 0, y: 0, z: 0, w: 0, fold: 0.5, enabled: true },
  blackhole: { pull: 0.2, enabled: true },
  dsp: { warp: 1, bits: 16, enabled: true },
  stereo: { width: 1, drift: 0.5, enabled: true },
  sampler: { pos: 0.5, size: 0.1, density: 10, pitch: 1, sampleUrl: DEMO_SAMPLES[0].url, enabled: true },
  spectral: { feedback: 0.5, shift: 0, resonance: 0.5, wash: 0.2, enabled: true },
  alchemy: { mix: 0.2, enabled: true },
  modulation: {
    enabled: true,
    slots: Array.from({ length: 16 }).map((_, index) => ({
      source: ['LFO_1', 'LFO_2', 'ENV_AMP', 'ENV_MOD', 'CHAOS', 'RAND_STEP', 'PLANETARY', 'VELOCITY'][index % 8],
      target: ['dsp.warp', 'dsp.bits', 'stereo.width', 'spectral.feedback', 'spectral.shift', 'sampler.pitch', 'tesseract.fold', 'alchemy.mix'][index % 8],
      amount: 0.5,
      enabled: index < 4
    }))
  },
  sequencer: { steps: new Array(16).fill(true), enabled: true }
};

// Beta test configuration - 100 users maximum
const BETA_MAX_USERS = 100;

export default function App() {
  // DSP engine state (declarations were lost in a merge; restored)
  const [params, setParams] = useState<FXParams>(INITIAL_PARAMS);
  const [presets, setPresets] = useState<Preset[]>(() => presetService.getAll());
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [midiEnabled, setMidiEnabled] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);

  // Beta test state
  const [betaReady, setBetaReady] = useState(false);
  const [userInput, setUserInput] = useState<string>('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  // Initialize beta user on first load
  const [userId, setUserId] = useState<string>('');
  useEffect(() => {
    // Check if already has a beta user ID in localStorage
    const storedId = readWithLegacyFallback(STORAGE_KEYS.betaUserId, '_beta_user_id');
    if (storedId) {
      setUserId(storedId);
    } else {
      // Register new beta user (max 100)
      const newId = betaTestService.registerUser();
      // Check if we haven't exceeded max users
      const stats = betaTestService.getStats();
      if (stats.totalUsers >= BETA_MAX_USERS) {
        setBetaReady(true);
      } else {
        setUserId(newId);
        localStorage.setItem(STORAGE_KEYS.betaUserId, newId);
      }
    }
  }, []);

  // Upgrade to PRO when user enters a valid beta code
  const handleBetaCode = useCallback((code: string) => {
    // Simple beta code format: BETA-XXX where XXX is user number
    const match = code.match(/^BETA-(\d{3})$/);
    if (match) {
      const userNum = parseInt(match[1]);
      // Find or create user with this number
      let targetUserId = '';
      for (const [id, user] of Object.entries(betaTestService.getAllUsers())) {
        if (parseInt(id.split('_')[1]) === userNum) {
          targetUserId = id;
          break;
        }
      }
      if (!targetUserId) {
        // Create user with this number
        targetUserId = betaTestService.registerUser();
      }
      
      // Mark user as Pro if code is valid
      betaTestService.upgradeToPro(targetUserId);
      setFeedbackSubmitted(true);
    }
  }, []);

  // Record a play session
  const recordPlaySession = useCallback((playTime: number) => {
    if (!userId) return;
    betaTestService.recordSession(userId, playTime);
  }, [userId]);

  // Set feedback
  const setUserFeedback = useCallback((feedback: string) => {
    if (!userId) return;
    betaTestService.setFeedback(userId, feedback);
    setFeedbackSubmitted(true);
  }, [userId]);

  // Upgrade to PRO
  const upgradeToPro = useCallback(() => {
    if (!userId) return;
    betaTestService.upgradeToPro(userId);
    setFeedbackSubmitted(true);
  }, [userId]);

  // Get beta stats
  const betaStats = betaTestService.getStats();

  // MODULAR CLOCK ENGINE
  useEffect(() => {
    if (!isPlaying) {
      setCurrentStep(0);
      return;
    }

    let startTime = performance.now();
    let frameId: number;

    const tick = (time: number) => {
      const elapsed = time - startTime;
      const speed = params.planetary?.speed || 0.5;
      const stepInterval = 125 / (speed + 0.5); // ms
      const step = Math.floor(elapsed / stepInterval) % 16;
      
      setCurrentStep(step);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, params.planetary?.speed]);

  // AI KERNEL TICK
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      const hints = audioEngine.getAIHints();
      setParams(prev => ({
        ...prev,
        aiKernel: {
          ...prev.aiKernel,
          hints,
          sensitivity: prev.aiKernel?.sensitivity ?? 0.5,
          enabled: prev.aiKernel?.enabled ?? true
        }
      }));
    }, 2000);
    return () => clearInterval(interval);
  }, [isPlaying]);

  // SYNC AUDIO ENGINE WITH PARAMS
  useEffect(() => {
    // If morphing is enabled, we need to calculate the actual params to send to the engine
    let activeParams = params;
    if (params.morphing?.enabled && params.morphing.snapshotA && params.morphing.snapshotB) {
      const x = params.morphing.x;
      const a = params.morphing.snapshotA;
      const b = params.morphing.snapshotB;
      
      // Deep merge with interpolation for numeric values
      const interpolate = (valA: any, valB: any, factor: number) => {
        if (typeof valA === 'number' && typeof valB === 'number') {
          return valA + (valB - valA) * factor;
        }
        return valB; // Fallback to B for non-numeric
      };

      const morphed: any = {};
      const keys = Object.keys(INITIAL_PARAMS) as (keyof FXParams)[];

      keys.forEach(key => {
        const groupA = (a as any)[key];
        const groupB = (b as any)[key];
        if (groupA && groupB) {
          morphed[key] = {};
          Object.keys(groupA).forEach(subKey => {
            morphed[key][subKey] = interpolate(groupA[subKey], groupB[subKey], x);
          });
        }
      });
      activeParams = { ...params, ...morphed };
    }

    audioEngine.update(activeParams, isPlaying, currentStep);
  }, [params, isPlaying, currentStep]);

  // LIFECYCLE SYNC REMOVED AS PRESET SERVICE HANDLES PERSISTENCE

  const savePreset = useCallback((name: string, category?: string) => {
    try {
      const newPreset = presetService.save(name, params, category);
      setPresets(presetService.getAll());
      console.log('>>> SYSTEM_MEM_WRITE: Preset saved successfully', newPreset.name);
    } catch (e) {
      console.error('Failed to save preset:', e);
    }
  }, [params]);

  const loadPreset = useCallback((preset: Preset) => {
    setParams(JSON.parse(JSON.stringify(preset.params)));
  }, []);

  const deletePreset = useCallback((id: string) => {
    if (presetService.delete(id)) {
      setPresets(presetService.getAll());
    }
  }, []);

  const updateParam = useCallback((key: keyof FXParams, value: any) => {
    // Proactively resume context on any interaction
    audioEngine.resumeContext();
    setParams(prev => {
      const current = prev[key];
      if (current && typeof value === 'object' && !Array.isArray(value) && value !== null) {
        return {
          ...prev,
          [key]: { ...current, ...value }
        };
      }
      return {
        ...prev,
        [key]: value
      };
    });
  }, []);

  const initMidi = useCallback(async () => {
    const success = await midiService.requestAccess((key, val) => {
      updateParam(key, val);
    }, (note, velocity) => {
      console.log(`>>> MIDI_NOTE_ON: ${note} // VEL: ${velocity}`);
      
      if (note === 60) { // C3
        setIsPlaying(prev => !prev);
      } else if (note === 62) { // D3
        // Randomize Tesseract
        updateParam('tesseract', {
          x: Math.random() * 2 - 1,
          y: Math.random() * 2 - 1,
          z: Math.random() * 2 - 1,
          w: Math.random() * 2 - 1
        });
      } else if (note === 64) { // E3
        // Shift Sampler
        updateParam('sampler', { pos: Math.random() });
      }
    });
    setMidiEnabled(success);
  }, [updateParam]);

  const fx: FXState = {
    params,
    updateParam,
    presets,
    savePreset,
    loadPreset,
    deletePreset,
    isPlaying,
    setIsPlaying,
    currentStep
  };

  return (
    <div className="min-h-screen bg-atmo-bg flex items-center justify-center p-0">
      <div className="w-full max-w-[1700px] min-h-screen sm:min-h-[90vh] bg-atmo-bg text-atmo-steel-light font-sans overflow-hidden flex flex-col p-0 sm:p-6 md:p-10 border-b-4 sm:border-[12px] border-atmo-steel-dark shadow-atmo relative">
        {/* Background glow factor */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,_rgba(var(--atmo-accent-rgb),0.03)_0%,_transparent_50%)] pointer-events-none" />

        <div className="relative z-10 flex flex-col h-full space-y-8">
          {/* System Manual Access */}
          <div className="flex justify-end gap-6 items-center">
            <button 
              onClick={initMidi} 
              disabled={midiEnabled} 
              className={`text-[10px] font-mono uppercase tracking-tighter transition-all flex items-center gap-2 ${midiEnabled ? 'text-atmo-accent opacity-100' : 'text-atmo-aluminum hover:text-atmo-accent'}`}
            >
              <div className={`w-1.5 h-1.5 rounded-full ${midiEnabled ? 'bg-atmo-accent animate-pulse shadow-[0_0_5px_rgba(var(--atmo-accent-rgb),1)]' : 'bg-white/20'}`} />
              {midiEnabled ? '[ MIDI_LINK_STABLE ]' : '[ AUTHORIZE_MIDI_LINK ]'}
            </button>
            <a 
              href={`${import.meta.env.BASE_URL}STEPUNCLE-Atmo-Edition-v4.2-Manual.pdf`} 
              download="STEPUNCLE-Atmo-Edition-v4.2-Manual.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-mono text-atmo-aluminum hover:text-atmo-accent uppercase tracking-tighter transition-colors"
            >
              [ EXPORT_PDF_MANUAL ]
            </a>
            <button 
              onClick={() => setManualOpen(true)} 
              className="text-[10px] font-mono text-atmo-accent hover:underline uppercase tracking-tighter"
            >
              [ SYSTEM_DOCS_ACCESS ]
            </button>
          </div>

          <StepuncleManual isOpen={manualOpen} onClose={() => setManualOpen(false)} />

          {/* MAIN DASHBOARD: The Single Source of Truth Chain */}
          <StepuncleMasterGrid fx={fx} />

          {/* Footer Branding */}
          <footer className="text-center opacity-30 pt-12">
            <p className="text-[10px] font-mono tracking-[1.5em] uppercase text-atmo-aluminum">
              STEPUNCLE // ATMO EDITION v4.2 // ORBITAL SUITE // SERIES: STEPUNCLE MK_III + MAINFRAME // SIGNAL_STABLE
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}