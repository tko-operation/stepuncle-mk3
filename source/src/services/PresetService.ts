import { Preset, FXParams } from '../types';
import { FACTORY_PRESETS } from '../presets';
import { STORAGE_KEYS, readWithLegacyFallback } from './storageKeys';

class PresetService {
  private userPresets: Preset[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    const saved = readWithLegacyFallback(STORAGE_KEYS.presets, '_presets');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Filter out factory presets that might have been saved in previous versions
          const factoryIds = new Set(FACTORY_PRESETS.map(p => p.id));
          this.userPresets = parsed.filter(p => !factoryIds.has(p.id));
          
          // If we filtered some, save the cleaned version back to storage
          if (this.userPresets.length !== parsed.length) {
            this.saveToStorage();
          }
        }
      } catch (e) {
        console.error('>>> SYSTEM_MEM_READ_ERR: Corrupt preset data', e);
        this.userPresets = [];
      }
    }
  }

  private saveToStorage() {
    localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(this.userPresets));
  }

  getAll(): Preset[] {
    // Combine factory presets with user presets
    const combined = [...FACTORY_PRESETS, ...this.userPresets];
    
    // Deduplicate by ID to be absolutely sure
    const seen = new Set();
    return combined.filter(preset => {
      if (seen.has(preset.id)) return false;
      seen.add(preset.id);
      return true;
    });
  }

  getUserPresets(): Preset[] {
    return [...this.userPresets];
  }

  save(name: string, params: FXParams, category: string = 'User'): Preset {
    const newPreset: Preset = {
      id: `u-${Math.random().toString(36).substring(2, 11)}`,
      name: name.trim() || `PRESET_${this.userPresets.length + 1}`,
      category,
      params: JSON.parse(JSON.stringify(params)),
      createdAt: Date.now(),
      tags: []
    };

    this.userPresets.push(newPreset);
    this.saveToStorage();
    return newPreset;
  }

  delete(id: string): boolean {
    const initialLength = this.userPresets.length;
    this.userPresets = this.userPresets.filter(p => p.id !== id);
    if (this.userPresets.length !== initialLength) {
      this.saveToStorage();
      return true;
    }
    return false;
  }

  update(id: string, updates: Partial<Preset>): Preset | null {
    const index = this.userPresets.findIndex(p => p.id === id);
    if (index !== -1) {
      this.userPresets[index] = { ...this.userPresets[index], ...updates };
      this.saveToStorage();
      return this.userPresets[index];
    }
    return null;
  }

  exportPresets(): string {
    return JSON.stringify(this.userPresets, null, 2);
  }

  importPresets(json: string): boolean {
    try {
      const parsed = JSON.parse(json);
      if (Array.isArray(parsed)) {
        // Simple merge by ID
        const existingIds = new Set(this.userPresets.map(p => p.id));
        const newPresets = parsed.filter(p => !existingIds.has(p.id));
        this.userPresets = [...this.userPresets, ...newPresets];
        this.saveToStorage();
        return true;
      }
    } catch (e) {
      console.error('>>> SYSTEM_IMPORT_ERR: Invalid preset format', e);
    }
    return false;
  }
}

export const presetService = new PresetService();
