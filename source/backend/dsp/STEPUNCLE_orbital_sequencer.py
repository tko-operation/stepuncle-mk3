"""
Stepfather Orbital Sequencer — GPU-accelerated DSP module for FAIJA.

Generates/modifies audio sequences using orbital mechanics metaphors:
- LFO orbits (sin/cos phase modulation)
- Resonance fields (IIR filters with Q-factor)
- Gravitational envelopes (ADSR with curve interpolation)

GPU-ready via CuPy (fallback to NumPy).
"""
from __future__ import annotations

import numpy as np
import os
import sys
import json
from typing import Optional, Dict, List
from pathlib import Path
from pydantic import BaseModel, Field

# GPU-detection: try CuPy, fallback to NumPy
try:
    import cupy as cp
    GPU_AVAILABLE = True
    xp = cp  # type: ignore
except ImportError:
    GPU_AVAILABLE = False
    xp = np  # type: ignore


class OrbitalParams(BaseModel):
    """Parameters for orbital sequence generation."""
    sample_rate: int = 48000
    duration: float = 2.0  # seconds
    base_freq: float = 440.0  # Hz (A4)
    orbit_count: int = 3  # number of LFO orbits
    orbit_speeds: List[float] = Field(default_factory=lambda: [0.25, 0.5, 1.0])  # Hz
    resonance_q: float = 0.7  # filter Q-factor (0.1-10)
    gravity_envelope: str = "exponential"  # "linear" | "exponential" | "logistic"
    phase_offset: float = 0.0  # radians
    gpu_accelerate: bool = True


class OrbitalSequencer:
    """GPU-accelerated orbital audio sequencer."""
    
    def __init__(self, params: Optional[OrbitalParams] = None):
        self.params = params or OrbitalParams()
        self._use_gpu = self.params.gpu_accelerate and GPU_AVAILABLE
        self.xp = xp if self._use_gpu else np
        
    def _generate_time_axis(self) -> xp.ndarray:  # type: ignore
        """Generate time axis array."""
        n_samples = int(self.params.sample_rate * self.params.duration)
        return self.xp.linspace(0, self.params.duration, n_samples, endpoint=False)
    
    def _orbital_lfo(self, t: xp.ndarray, freq: float, phase: float = 0.0) -> xp.ndarray:  # type: ignore
        """Generate orbital LFO (sinusoidal with phase)."""
        return self.xp.sin(2 * self.xp.pi * freq * t + phase)
    
    def _gravitational_envelope(self, t: xp.ndarray) -> xp.ndarray:  # type: ignore
        """Apply gravitational-style amplitude envelope."""
        # Normalize time to [0, 1]
        t_norm = t / self.params.duration
        
        if self.params.gravity_envelope == "linear":
            return 1 - t_norm
        elif self.params.gravity_envelope == "logistic":
            # S-curve: slow start/end, fast middle
            return 1 / (1 + self.xp.exp(-10 * (t_norm - 0.5)))
        else:  # exponential (default)
            return self.xp.exp(-3 * t_norm)
    
    def _resonance_filter(self, signal: xp.ndarray) -> xp.ndarray:  # type: ignore
        """Apply simple IIR resonance filter (biquad-style)."""
        # Simplified: just boost around base_freq with Q-factor
        # Q = self.params.resonance_q
        # This is a placeholder — real implementation would use scipy.signal or custom biquad
        # For GPU: implement via cupyx.scipy.signal or custom kernel
        return signal  # TODO: implement proper GPU filter
    
    def generate(self) -> Dict[str, any]:
        """Generate orbital audio sequence."""
        t = self._generate_time_axis()
        
        # Base carrier wave
        carrier = self.xp.sin(2 * self.xp.pi * self.params.base_freq * t)
        
        # Modulate with orbital LFOs
        modulation = self.xp.zeros_like(t)
        for i, speed in enumerate(self.params.orbit_speeds):
            phase = self.params.phase_offset + i * (2 * self.xp.pi / self.params.orbit_count)
            modulation += self._orbital_lfo(t, speed, phase) / self.params.orbit_count
        
        # Apply modulation (frequency or amplitude)
        modulated = carrier * (1 + 0.3 * modulation)  # AM-style
        
        # Apply gravitational envelope
        enveloped = modulated * self._gravitational_envelope(t)
        
        # Apply resonance filter
        filtered = self._resonance_filter(enveloped)
        
        # Convert to CPU for return (if GPU was used)
        if self._use_gpu:
            result = cp.asnumpy(filtered)  # type: ignore
        else:
            result = filtered
        
        return {
            "audio_samples": result.tolist(),  # Convert to list for JSON serialization
            "sample_rate": self.params.sample_rate,
            "duration": self.params.duration,
            "gpu_used": self._use_gpu,
            "n_samples": len(result),
        }
    
    def to_wav(self, output_path: str | Path) -> Path:
        """Export generated sequence to WAV file."""
        import wave
        import struct
        
        result = self.generate()
        samples = result["audio_samples"]
        sample_rate = result["sample_rate"]
        
        # Normalize to 16-bit PCM range
        max_val = max(abs(s) for s in samples) or 1
        normalized = [int(s / max_val * 32767) for s in samples]
        
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        with wave.open(str(output_path), "w") as wav_file:
            wav_file.setnchannels(1)  # mono
            wav_file.setsampwidth(2)  # 2 bytes = 16-bit
            wav_file.setframerate(sample_rate)
            wav_file.writeframes(struct.pack(f"{len(normalized)}h", *normalized))
        
        return output_path

if __name__ == "__main__":
    # Add CLI support for integration with Node.js
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--params", type=str, help="JSON string of OrbitalParams")
    parser.add_argument("--export", type=str, help="Output path for WAV file")
    args = parser.parse_args()

    param_data = {}
    if args.params:
        param_data = json.loads(args.params)
    
    params = OrbitalParams(**param_data)
    sequencer = OrbitalSequencer(params)
    
    if args.export:
        path = sequencer.to_wav(args.export)
        print(json.dumps({"status": "success", "file": str(path)}))
    else:
        result = sequencer.generate()
        # Remove raw samples from stdout to avoid bloating Node.js pipe
        samples = result.pop("audio_samples")
        print(json.dumps(result))
