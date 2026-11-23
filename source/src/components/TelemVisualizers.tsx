import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../services/AudioEngine';

export const SpectrumVisualizer: React.FC<{ color: string; bars?: number }> = ({ color, bars = 32 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let frameId: number;
    
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    const loop = () => {
      const freqData = audioEngine.getAnalyserData();
      if (freqData) {
        draw(freqData);
      }
      frameId = requestAnimationFrame(loop);
    };

    const draw = (freqData: Uint8Array) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const barWidth = (width / bars);
      const step = Math.floor(freqData.length / bars);

      for (let i = 0; i < bars; i++) {
        const val = freqData[i * step] || 0;
        const value = val / 255;
        const barHeight = value * height;
        
        ctx.fillStyle = color;
        ctx.shadowBlur = 2 * window.devicePixelRatio;
        ctx.shadowColor = color;
        ctx.fillRect(i * barWidth, height - barHeight, barWidth - (1 * window.devicePixelRatio), barHeight);
        
        // Add reflection/ghosting
        ctx.globalAlpha = 0.2;
        ctx.fillRect(i * barWidth, height - barHeight - (2 * window.devicePixelRatio), barWidth - (1 * window.devicePixelRatio), 1 * window.devicePixelRatio);
        ctx.globalAlpha = 1.0;
      }
    };

    frameId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [color, bars]);

  return (
    <canvas 
      ref={canvasRef} 
      className="w-full h-full opacity-80"
    />
  );
};

export const WaveformVisualizer: React.FC<{ color: string }> = ({ color }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let frameId: number;

    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    const loop = () => {
      const WaveData = audioEngine.getWaveformData();
      if (WaveData) {
        draw(WaveData);
      }
      frameId = requestAnimationFrame(loop);
    };

    const draw = (waveData: Uint8Array) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      ctx.lineWidth = 1.5 * window.devicePixelRatio;
      ctx.strokeStyle = color;
      ctx.shadowBlur = 8 * window.devicePixelRatio;
      ctx.shadowColor = color;
      ctx.beginPath();

      const sliceWidth = width / waveData.length;
      let x = 0;

      for (let i = 0; i < waveData.length; i++) {
        const v = waveData[i] / 128.0;
        const y = (v * height) / 2;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }

        x += sliceWidth;
      }

      ctx.lineTo(width, height / 2);
      ctx.stroke();
    };

    frameId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [color]);

  return (
    <canvas 
      ref={canvasRef} 
      width={400} 
      height={80} 
      className="w-full h-full opacity-60 mix-blend-screen"
    />
  );
};

export const TelemetryPebbles: React.FC<{ active: boolean }> = ({ active }) => {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (!active) return;
    let frameId: number;
    const loop = (time: number) => {
      setOffset(time * 0.002);
      frameId = requestAnimationFrame(loop);
    };
    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, [active]);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-30">
        {active && Array.from({ length: 12 }).map((_, i) => (
          <div 
            key={i}
            className="absolute bg-atmo-accent rounded-full scale-[0.5] sm:scale-100"
            style={{ 
              width: `${(i % 3) + 2}px`,
              height: `${(i % 3) + 2}px`,
              left: `${5 + (i * 8)}%`,
              top: `${50 + Math.sin(offset + i * 0.8) * 30}%`,
              boxShadow: '0 0 10px cyan',
              transition: 'opacity 0.5s ease'
            }}
          />
        ))}
    </div>
  );
};

export const TesseractDataVisualizer: React.FC<{ x: number, y: number, z: number, w: number, fold: number }> = ({ x, y, z, w, fold }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      draw();
    };

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      const dpr = window.devicePixelRatio;
      ctx.clearRect(0, 0, width, height);

      const centerX = width / 2;
      const centerY = height / 2;
      const baseSize = Math.min(width, height) * 0.2;

      const vertices: [number, number][] = [];
      
      const angleXY = x * Math.PI;
      const angleZW = z * Math.PI;
      const angleXW = w * Math.PI;
      const angleYZ = y * Math.PI;

      for (let i = 0; i < 16; i++) {
        let vx = (i & 1) ? 1 : -1;
        let vy = (i & 2) ? 1 : -1;
        let vz = (i & 4) ? 1 : -1;
        let vw = (i & 8) ? 1 : -1;

        // 4D Rotations
        let tx = vx * Math.cos(angleXY) - vy * Math.sin(angleXY);
        let ty = vx * Math.sin(angleXY) + vy * Math.cos(angleXY);
        vx = tx; vy = ty;

        let tz = vz * Math.cos(angleZW) - vw * Math.sin(angleZW);
        let tw = vz * Math.sin(angleZW) + vw * Math.cos(angleZW);
        vz = tz; vw = tw;

        // Projection 4D -> 3D
        const factor = 1 / (2.5 + vw * fold);
        const px3 = vx * factor;
        const py3 = vy * factor;
        const pz3 = vz * factor;

        // Projection 3D -> 2D
        const projectX = centerX + px3 * baseSize * 3;
        const projectY = centerY + py3 * baseSize * 3;
        
        vertices.push([projectX, projectY]);
      }

      ctx.strokeStyle = '#00bfff';
      ctx.lineWidth = 1 * dpr;
      ctx.globalAlpha = 0.4;
      ctx.shadowBlur = 4 * dpr;
      ctx.shadowColor = '#00bfff';

      const drawEdge = (i: number, j: number) => {
        ctx.beginPath();
        ctx.moveTo(vertices[i][0], vertices[i][1]);
        ctx.lineTo(vertices[j][0], vertices[j][1]);
        ctx.stroke();
      };

      for (let i = 0; i < 16; i++) {
        for (let j = i + 1; j < 16; j++) {
          let diff = i ^ j;
          if (diff && (diff & (diff - 1)) === 0) {
            drawEdge(i, j);
          }
        }
      }

      ctx.fillStyle = '#00bfff';
      ctx.globalAlpha = 0.8;
      vertices.forEach(v => {
        ctx.beginPath();
        ctx.arc(v[0], v[1], 1.2 * dpr, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => window.removeEventListener('resize', handleResize);
  }, [x, y, z, w, fold]);

  return <canvas ref={canvasRef} className="w-full h-full" />;
};

export const AlchemyTransmutationVisualizer: React.FC<{ mix: number; active: boolean }> = ({ mix, active }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameId: number;

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    const particles: { x: number; y: number; size: number; speed: number; life: number; color: string }[] = [];

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      const dpr = window.devicePixelRatio;
      ctx.clearRect(0, 0, w, h);

      const freqData = audioEngine.getAnalyserData();
      let avgEnergy = 0;
      if (freqData) {
        let sum = 0;
        const region = Math.min(32, freqData.length);
        for(let i = 0; i < region; i++) sum += freqData[i];
        avgEnergy = sum / (region * 255);
      }

      // Reactivity factors
      const reactionForce = mix * 1.5 + avgEnergy * 2;
      const spawnRate = active ? Math.floor(1 + mix * 3 + avgEnergy * 5) : 0;

      // Background "Aura"
      const gradient = ctx.createRadialGradient(w/2, h, 0, w/2, h, h);
      gradient.addColorStop(0, `rgba(0, 191, 255, ${0.1 * mix})`);
      gradient.addColorStop(1, 'transparent');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);

      // Spawn particles
      if (active && particles.length < 120) {
        for(let i = 0; i < spawnRate; i++) {
          particles.push({
            x: Math.random() * w,
            y: h + 10,
            size: (1 + Math.random() * 2) * dpr,
            speed: (0.3 + Math.random() * 1.2) * dpr * (1 + reactionForce),
            life: 1.0,
            color: Math.random() > mix ? '#00bfff' : '#34c759'
          });
        }
      }

      // Update and draw particles
      ctx.shadowBlur = 8 * dpr * mix;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.y -= p.speed;
        p.x += Math.sin(p.y * 0.05 + i) * dpr * reactionForce * 0.5;
        p.life -= 0.008 * (1 + reactionForce * 0.4);

        if (p.life <= 0 || p.y < -20) {
          particles.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = p.life * (0.2 + avgEnergy * 0.8);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + p.life * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1.0;
      ctx.shadowBlur = 0;

      frameId = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [mix, active]);

  return <canvas ref={canvasRef} className="w-full h-full" />;
};

export const StereoFieldVisualizer: React.FC<{ width: number; drift: number }> = ({ width, drift }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameId: number;

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    const particles: { x: number; y: number; life: number; speed: number; side: number; velocityY: number }[] = [];

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      const dpr = window.devicePixelRatio;
      ctx.clearRect(0, 0, w, h);

      const centerX = w / 2;
      const centerY = h / 2;

      // Draw background grid with perspective/drift reaction
      const shift = (drift - 0.5) * (w * 0.35);
      
      ctx.strokeStyle = 'rgba(0, 191, 255, 0.08)';
      ctx.lineWidth = 1 * dpr;
      
      // Reactive Grid
      for (let i = -2; i <= 2; i++) {
        const x = centerX + shift + i * (w * 0.1);
        ctx.beginPath();
        ctx.moveTo(x, centerY - h * 0.3);
        ctx.lineTo(x, centerY + h * 0.3);
        ctx.stroke();
      }

      // Vectorscope Trace (Lissajous-inspired)
      const time = performance.now() * 0.002;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(0, 191, 255, 0.4)';
      ctx.lineWidth = 1.5 * dpr;
      
      const beamWidth = width * (w * 0.3);
      for (let i = 0; i < 50; i++) {
        const t = i / 50;
        const s = Math.sin(t * Math.PI * 2 + time);
        const c = Math.cos(t * Math.PI * 4 + time * 0.5);
        
        const vx = centerX + shift + (s * beamWidth);
        const vy = centerY + (c * h * 0.15 * (1 - width * 0.5));
        
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.stroke();
      
      // Calculations for nodes
      const spread = width * (w * 0.35);
      const lx = centerX - spread / 2 + shift;
      const rx = centerX + spread / 2 + shift;

      // Spawn reactive particles
      if (particles.length < 80 && width > 0.05) {
        particles.push({
          x: centerX + shift,
          y: centerY,
          life: 1,
          speed: 0.01 + Math.random() * 0.02,
          side: Math.random() > 0.5 ? 1 : -1,
          velocityY: (Math.random() - 0.5) * 4 * dpr
        });
      }

      // Update and draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= p.speed;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        const targetX = p.side === -1 ? lx : rx;
        const currentX = centerX + shift + (targetX - (centerX + shift)) * (1 - p.life);
        const currentY = centerY + p.velocityY * (1 - p.life) * 10;

        ctx.fillStyle = p.side === -1 ? '#ff2d55' : '#34c759';
        ctx.globalAlpha = p.life * 0.6;
        ctx.beginPath();
        ctx.arc(currentX, currentY, (1 + p.life * 2) * dpr, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1.0;

      // Draw spread beam
      const gradient = ctx.createLinearGradient(lx, centerY, rx, centerY);
      gradient.addColorStop(0, 'rgba(255, 45, 85, 0.8)');
      gradient.addColorStop(0.5, 'rgba(0, 191, 255, 0.2)');
      gradient.addColorStop(1, 'rgba(52, 199, 89, 0.8)');

      ctx.shadowBlur = 10 * dpr;
      ctx.shadowColor = 'rgba(0, 191, 255, 0.3)';
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 4 * dpr;
      ctx.lineCap = 'round';
      
      ctx.beginPath();
      ctx.moveTo(lx, centerY);
      ctx.lineTo(rx, centerY);
      ctx.stroke();

      // Width Meter Bar (Bottom)
      const barY = h - 4 * dpr;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      ctx.moveTo(centerX - (w*0.35), barY);
      ctx.lineTo(centerX + (w*0.35), barY);
      ctx.stroke();

      ctx.strokeStyle = '#00bfff';
      ctx.shadowColor = '#00bfff';
      ctx.shadowBlur = 5 * dpr;
      ctx.beginPath();
      ctx.moveTo(centerX - spread/2, barY);
      ctx.lineTo(centerX + spread/2, barY);
      ctx.stroke();

      // Left Node (Red)
      ctx.shadowBlur = 15 * dpr;
      ctx.shadowColor = '#ff2d55';
      ctx.fillStyle = '#ff2d55';
      ctx.beginPath();
      ctx.arc(lx, centerY, 4 * dpr, 0, Math.PI * 2);
      ctx.fill();

      // Right Node (Green)
      ctx.shadowColor = '#34c759';
      ctx.fillStyle = '#34c759';
      ctx.beginPath();
      ctx.arc(rx, centerY, 4 * dpr, 0, Math.PI * 2);
      ctx.fill();

      // Reset
      ctx.shadowBlur = 0;

      frameId = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [width, drift]);

  return <canvas ref={canvasRef} className="w-full h-full" />;
};
