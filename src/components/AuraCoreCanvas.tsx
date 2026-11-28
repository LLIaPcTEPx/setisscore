import React, { useEffect, useRef } from 'react';
import { AuraDef, GraphicsQuality } from '../types/game';

interface AuraCoreCanvasProps {
  aura: AuraDef | null;
  quality: GraphicsQuality;
  size?: number;
  pulseTrigger?: number;
  overcharged?: boolean;
  droneCount?: number;
}

export const AuraCoreCanvas: React.FC<AuraCoreCanvasProps> = ({
  aura,
  quality,
  size = 340,
  pulseTrigger = 0,
  overcharged = false,
  droneCount = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseRef = useRef<number>(0);

  useEffect(() => {
    if (pulseTrigger > 0) {
      pulseRef.current = 1.0;
    }
  }, [pulseTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = quality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const particleCount =
      quality === 'low' ? 0 : quality === 'medium' ? 18 : 38;
    const particles = Array.from({ length: particleCount }, (_, i) => ({
      angle: (Math.PI * 2 * i) / Math.max(1, particleCount),
      radius: size * (0.24 + (i % 5) * 0.045),
      speed: (i % 2 === 0 ? 1 : -1) * (0.35 + (i % 4) * 0.18),
      size: 1.5 + (i % 3) * 1.1,
    }));

    const primary = aura?.primaryColor ?? '#22d3ee';
    const secondary = aura?.secondaryColor ?? '#8b5cf6';
    const style = aura?.visualStyle ?? 'pulse';

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;
      pulseRef.current = Math.max(0, pulseRef.current - dt * 3.4);

      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const baseR = size * 0.25;
      const pBoost = pulseRef.current * 12;

      // Ambient radial glow
      if (quality !== 'low') {
        const grad = ctx.createRadialGradient(
          cx,
          cy,
          baseR * 0.2,
          cx,
          cy,
          size * 0.48
        );
        grad.addColorStop(0, `${primary}44`);
        grad.addColorStop(0.55, `${secondary}26`);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }

      // Overcharge outer corona
      if (overcharged) {
        ctx.save();
        ctx.strokeStyle = '#38bdf8aa';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 1.55 + Math.sin(elapsed * 6) * 4, elapsed * 2, elapsed * 2 + Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Aura-specific geometric rings & effects
      ctx.save();
      ctx.translate(cx, cy);

      // Outer subtle ring
      ctx.strokeStyle = `${primary}55`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 1.32 + pBoost * 0.5, 0, Math.PI * 2);
      ctx.stroke();

      if (style === 'orbitals' || style === 'astrolabe' || style === 'absolute') {
        for (let r = 0; r < 2; r++) {
          ctx.save();
          ctx.rotate(elapsed * (r === 0 ? 0.9 : -0.7) + r * 1.1);
          ctx.scale(1, 0.48);
          ctx.strokeStyle = r === 0 ? `${primary}aa` : `${secondary}aa`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, baseR * 1.48, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      if (style === 'hex' || style === 'facets' || style === 'archon' || style === 'absolute') {
        const sides = style === 'facets' ? 4 : 6;
        ctx.save();
        ctx.rotate(elapsed * 0.45);
        ctx.strokeStyle = `${secondary}bb`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= sides; i++) {
          const a = (i * Math.PI * 2) / sides;
          const rad = baseR * 1.38 + pBoost * 0.4;
          const x = Math.cos(a) * rad;
          const y = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (style === 'vortex' || style === 'abyss' || style === 'singularity') {
        const arms = style === 'singularity' ? 5 : 3;
        for (let a = 0; a < arms; a++) {
          ctx.save();
          ctx.rotate(elapsed * 1.2 + (a * Math.PI * 2) / arms);
          ctx.strokeStyle = a % 2 === 0 ? `${primary}aa` : `${secondary}aa`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let t = 0; t < 24; t++) {
            const ratio = t / 24;
            const rad = baseR * (0.85 + ratio * 0.72);
            const ang = ratio * 2.1;
            const x = Math.cos(ang) * rad;
            const y = Math.sin(ang) * rad;
            if (t === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();
        }
      }

      if (style === 'frost' || style === 'seraph' || style === 'pulsar' || style === 'absolute') {
        const rays = style === 'pulsar' ? 2 : 6;
        for (let i = 0; i < rays; i++) {
          ctx.save();
          ctx.rotate(elapsed * 0.3 + (i * Math.PI * 2) / rays);
          const rayGrad = ctx.createLinearGradient(0, -baseR * 0.7, 0, -baseR * 1.72);
          rayGrad.addColorStop(0, `${primary}cc`);
          rayGrad.addColorStop(1, 'transparent');
          ctx.strokeStyle = rayGrad;
          ctx.lineWidth = style === 'pulsar' ? 5 : 3;
          ctx.beginPath();
          ctx.moveTo(0, -baseR * 0.75);
          ctx.lineTo(0, -baseR * 1.68 - pBoost * 0.6);
          ctx.stroke();
          ctx.restore();
        }
      }

      if (style === 'lightning' && quality !== 'low') {
        for (let b = 0; b < 3; b++) {
          const startA = elapsed * 2.2 + b * 2.09;
          ctx.strokeStyle = b % 2 === 0 ? primary : secondary;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (let s = 0; s <= 5; s++) {
            const r = baseR * (0.9 + s * 0.12);
            const jitter = (Math.sin(elapsed * 24 + s * 3.7 + b) * 0.12);
            const x = Math.cos(startA + jitter) * r;
            const y = Math.sin(startA + jitter) * r;
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      if (style === 'crescent' || style === 'clockwork') {
        ctx.save();
        ctx.rotate(-elapsed * 0.6);
        ctx.strokeStyle = `${secondary}cc`;
        ctx.lineWidth = 3;
        ctx.setLineDash(style === 'clockwork' ? [10, 6, 3, 6] : [45, 25]);
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 1.44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Orbiting Auto-Drones indicator
      const visibleDrones = Math.min(8, droneCount);
      if (visibleDrones > 0) {
        for (let d = 0; d < visibleDrones; d++) {
          const ang = -elapsed * 0.85 + (d * Math.PI * 2) / visibleDrones;
          const dr = baseR * 1.62;
          const dx = Math.cos(ang) * dr;
          const dy = Math.sin(ang) * dr;
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Floating aura particles
      for (const pt of particles) {
        const a = pt.angle + elapsed * pt.speed;
        const r = pt.radius + Math.sin(elapsed * 2 + pt.angle) * 5 + pBoost * 0.4;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        ctx.fillStyle = pt.speed > 0 ? primary : secondary;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(px, py, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Pulse shockwave ring
      if (pulseRef.current > 0.02) {
        const waveR = baseR * (0.95 + (1 - pulseRef.current) * 0.85);
        ctx.strokeStyle = primary;
        ctx.globalAlpha = pulseRef.current * 0.8;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, waveR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.restore();

      if (quality === 'low') {
        // Throttle low quality slightly using timeout
        animId = window.setTimeout(() => {
          requestAnimationFrame(render);
        }, 45) as unknown as number;
      } else {
        animId = requestAnimationFrame(render);
      }
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      clearTimeout(animId);
    };
  }, [aura, quality, size, overcharged, droneCount]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="pointer-events-none select-none"
    />
  );
};
