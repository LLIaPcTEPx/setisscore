import React, { useEffect, useRef, useState } from 'react';

// Лёгкий счётчик кадров — не использует state на каждый кадр,
// чтобы не добавлять нагрузку на слабых устройствах.
export const FpsMeter: React.FC = () => {
  const [sample, setSample] = useState({ fps: 0, ms: 0, low: 0 });
  const framesRef = useRef(0);
  const windowStartRef = useRef(performance.now());
  const lastFrameRef = useRef(performance.now());
  const lowHistoryRef = useRef<number[]>([]);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const now = performance.now();
      const frameMs = now - lastFrameRef.current;
      lastFrameRef.current = now;
      framesRef.current += 1;

      const elapsed = now - windowStartRef.current;
      if (elapsed >= 1000) {
        const fps = (framesRef.current * 1000) / elapsed;
        framesRef.current = 0;
        windowStartRef.current = now;
        const history = lowHistoryRef.current;
        history.push(fps);
        if (history.length > 10) history.shift();
        const low = Math.min(...history);
        setSample({ fps, ms: frameMs, low });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const fps = sample.fps;
  const tone =
    fps <= 0
      ? 'text-neutral-400 border-white/10'
      : fps < 30
        ? 'text-rose-400 border-rose-400/40'
        : fps < 50
          ? 'text-amber-400 border-amber-400/40'
          : 'text-emerald-400 border-emerald-400/40';

  return (
    <div
      aria-hidden="true"
      title="Средний FPS за секунду и минимум за последние 10 секунд. Включите «Низкое» качество графики, если FPS мал."
      className={`fixed left-2 bottom-2 z-[70] select-none pointer-events-none rounded-lg border bg-black/75 backdrop-blur-[2px] px-2 py-1 font-mono text-[10px] leading-tight tabular-nums ${tone}`}
    >
      <div>
        FPS <span className="font-bold text-[11px]">{fps > 0 ? fps.toFixed(0) : '—'}</span>
        {'  '}
        <span className="opacity-70">мин {sample.low > 0 ? sample.low.toFixed(0) : '—'}</span>
      </div>
      <div className="opacity-70">{sample.ms.toFixed(1)} ms/кадр</div>
    </div>
  );
};
