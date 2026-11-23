
import { FXParams } from '../types';

type MidiCallback = (key: keyof FXParams, value: any) => void;
type NoteCallback = (note: number, velocity: number) => void;

class MidiService {
  private midiAccess: MIDIAccess | null = null;
  private onParamUpdate: MidiCallback | null = null;
  private onNoteEvent: NoteCallback | null = null;
  private enabled = false;

  async requestAccess(paramUpdate: MidiCallback, noteEvent: NoteCallback): Promise<boolean> {
    try {
      if (typeof navigator.requestMIDIAccess !== 'function') {
        console.warn('Web MIDI API not supported in this browser');
        return false;
      }

      this.midiAccess = await navigator.requestMIDIAccess();
      this.onParamUpdate = paramUpdate;
      this.onNoteEvent = noteEvent;
      this.enabled = true;

      this.midiAccess.inputs.forEach((input) => {
        input.onmidimessage = this.handleMidiMessage.bind(this);
      });

      this.midiAccess.onstatechange = (e) => {
        if (e.port.type === 'input' && e.port.state === 'connected') {
          (e.port as MIDIInput).onmidimessage = this.handleMidiMessage.bind(this);
        }
      };

      console.log('>>> MIDI_AUTH: GRANTED // LINKED');
      return true;
    } catch (err) {
      console.error('Failed to get MIDI access', err);
      return false;
    }
  }

  private handleMidiMessage(event: MIDIMessageEvent) {
    if (!event.data) return;

    const [status, data1, data2] = event.data;
    const command = status & 0xf0;

    // CC Message
    if (command === 0xb0) {
      this.mapCC(data1, data2);
    }
    
    // Note ON
    if (command === 0x90 && data2 > 0) {
      if (this.onNoteEvent) this.onNoteEvent(data1, data2);
    }
  }

  private mapCC(cc: number, value: number) {
    const normalized = value / 127;

    // Mapping Table
    switch (cc) {
      case 1: // Mod Wheel
        this.updateParam('planetary', { speed: normalized });
        break;
      case 2: // Breath Controller -> Mass
        this.updateParam('planetary', { mass: normalized * 5 });
        break;
      case 74: // Brightness -> DSP Warp
        this.updateParam('dsp', { warp: normalized * 2 });
        break;
      case 71: // Resonance -> Stereo Width
        this.updateParam('stereo', { width: normalized });
        break;
      case 10: // Pan -> Drift
        this.updateParam('stereo', { drift: normalized });
        break;
      case 91: // Reverb Depth -> Alchemy Mix
        this.updateParam('alchemy', { mix: normalized });
        break;
      default:
        console.log(`MIDI_CC: ${cc} // VAL: ${value}`);
        break;
    }
  }

  private updateParam(group: keyof FXParams, patch: any) {
    if (!this.onParamUpdate) return;
    
    // We need to fetch current state usually, but for now we'll send a partial update
    // The App.tsx updateParam will handle merging if we restructure it slightly
    this.onParamUpdate(group, patch);
  }
}

export const midiService = new MidiService();
