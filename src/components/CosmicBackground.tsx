import React, { useEffect, useRef } from 'react';
import { GraphicsQuality } from '../types/game';

interface CosmicBackgroundProps {
  enabled: boolean;
  quality: GraphicsQuality;
}

export const CosmicBackground: React.FC<CosmicBackgroundProps> = ({
  enabled,
  quality,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled || quality === 'low') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const count = quality === 'high' ? 55 : 26;
    const stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 1.8,
      vy: -(0.12 + Math.random() * 0.28),
      vx: (Math.random() - 0.5) * 0.14,
      hue: Math.random() > 0.5 ? '#38bdf8' : '#a855f7',
      alpha: 0.2 + Math.random() * 0.45,
    }));

    let animId = 0;
    const loop = () => {
      ctx.clearRect(0, 0, width, height);
      for (const s of stars) {
        s.x += s.vx;
        s.y += s.vy;
        if (s.y < -5) s.y = height + 5;
        if (s.x < -5) s.x = width + 5;
        if (s.x > width + 5) s.x = -5;

        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.hue;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [enabled, quality]);

  if (!enabled || quality === 'low') return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0 opacity-65"
    />
  );
};
