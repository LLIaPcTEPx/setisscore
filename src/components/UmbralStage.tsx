import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Crown,
  Flame,
  Layers,
  Moon,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react';
import { GRAND_SECRET_CODE } from '../data/floor2Achievements';
import { TOTAL_SECRETS, countSolvedSecrets } from '../data/secrets';
import { DerivedStats } from '../engine/calculations';
import { GameState, TabId } from '../types/game';
import { formatNumber } from '../utils/format';

export interface ShadowPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  isCrit?: boolean;
}

interface UmbralStageProps {
  state: GameState;
  derived: DerivedStats;
  floatingPopups: ShadowPopup[];
  onShadowClick: (clientX: number, clientY: number, gain: number, isCrit: boolean) => void;
  onNavigate: (tab: TabId) => void;
  onGoFloorOne: () => void;
}

export const UmbralStage: React.FC<UmbralStageProps> = ({
  state,
  derived,
  floatingPopups,
  onShadowClick,
  onNavigate,
  onGoFloorOne,
}) => {
  const [pressed, setPressed] = useState(false);
  const fmt = state.settings.numberFormat;
  const solved = countSolvedSecrets(state);
  const secretPct = (solved / TOTAL_SECRETS) * 100;
  const shadowNodesBought = Object.values(state.floor2Tree).reduce(
    (a, b) => a + b,
    0
  );

  const handlePress = (e: React.MouseEvent<HTMLButtonElement>) => {
    const isCrit =
      derived.shadowCritChance > 0 && Math.random() < derived.shadowCritChance;
    const gain = Math.max(
      1,
      Math.floor(derived.ashPerClick * (isCrit ? derived.shadowCritMultiplier : 1))
    );
    onShadowClick(e.clientX, e.clientY, gain, isCrit);
  };

  return (
    <div className="space-y-5">
      {/* Шапка ЭТАЖА 2 */}
      <div className="sci-card rounded-3xl p-5 md:p-6 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-white/5 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-[0.28em] bg-white/10 border border-white/25 text-neutral-200 uppercase">
              <Moon className="w-3.5 h-3.5" />
              Этаж 2 · Архив Теней
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-neutral-100">
              СВЕТ ПОГАС. ОСТАЛСЯ ПЕПЕЛ.
            </h2>
            <p className="text-xs md:text-sm text-neutral-400 max-w-xl leading-relaxed">
              Здесь Ядро Setiss — не источник жизни, а память о ней. Кликай по
              Тени, расти дерево Пепла и разгадывай 100 секретов, которые архив
              хранит уже слишком долго.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoFloorOne}
            className="px-4 py-2.5 rounded-2xl text-xs font-bold border border-white/25 bg-white/5 hover:bg-white/10 text-neutral-200 flex items-center gap-2 transition"
          >
            <Sun className="w-4 h-4" />
            Вернуться на Этаж 1 (Свет)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Левая часть — Теневое Ядро */}
        <div className="lg:col-span-8 sci-card rounded-3xl p-5 md:p-7 relative overflow-hidden flex flex-col items-center justify-between min-h-[460px] md:min-h-[540px]">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.05), transparent 60%)',
            }}
          />

          <div className="w-full flex items-center justify-between z-10">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/25 text-neutral-100">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                ТЕНЕВОЕ ЯДРО
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-white/5 border border-white/15 text-neutral-300">
                Кликов: {formatNumber(state.stats.shadowClicks, fmt)}
              </span>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-[0.3em] text-neutral-500">
                Пепел
              </div>
              <div className="text-2xl md:text-3xl font-black text-neutral-100 tabular-nums leading-none">
                ◼ {formatNumber(state.currencies.ash, fmt)}
              </div>
            </div>
          </div>

          {/* Кнопка Тени */}
          <button
            type="button"
            onMouseDown={() => setPressed(true)}
            onMouseUp={() => setPressed(false)}
            onMouseLeave={() => setPressed(false)}
            onClick={handlePress}
            aria-label="Коснуться Тени"
            className={`relative z-10 w-48 h-48 md:w-56 md:h-56 rounded-full flex flex-col items-center justify-center cursor-pointer transition-transform duration-100 select-none focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 animate-umbral ${
              pressed ? 'scale-95' : 'hover:scale-[1.03]'
            }`}
            style={{
              background:
                'radial-gradient(circle at 38% 32%, #3a3a3a, #141414 55%, #000000 100%)',
              border: '2px solid rgba(255,255,255,0.28)',
            }}
          >
            <div className="absolute inset-3 rounded-full border border-white/15 pointer-events-none" />
            <div className="absolute inset-7 rounded-full border border-white/10 border-dashed animate-spin-slow pointer-events-none" />
            <span className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-neutral-400">
              UMBRAL
            </span>
            <span className="text-3xl md:text-4xl font-black text-white mt-1 tabular-nums">
              +{formatNumber(Math.max(1, Math.floor(derived.ashPerClick)), fmt, 1)}
            </span>
            <span className="text-[11px] font-semibold text-neutral-400 mt-0.5">
              Пепла / касание
            </span>
          </button>

          {/* Плавающие цифры */}
          {floatingPopups.length > 0 && (
            <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
              {floatingPopups.map((p) => (
                <div
                  key={p.id}
                  style={{ left: p.x, top: p.y }}
                  className={`fixed -translate-x-1/2 -translate-y-1/2 font-extrabold animate-float-up tabular-nums drop-shadow-[0_2px_6px_rgba(255,255,255,0.25)] ${
                    p.isCrit
                      ? 'text-xl md:text-2xl text-white'
                      : 'text-sm md:text-base text-neutral-200'
                  }`}
                >
                  {p.isCrit ? '◼ КРИТ ' : ''}
                  {p.text}
                </div>
              ))}
            </div>
          )}

          <div className="w-full max-w-lg z-10 text-center text-[11px] text-neutral-500">
            Этаж 2 не сбрасывается Престижем. Древо Тени и найденные секреты
            остаются твоими навсегда.
          </div>
        </div>

        {/* Правая часть — телеметрия и архив */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="sci-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-neutral-100 flex items-center gap-2">
                <Flame className="w-4 h-4 text-neutral-300" />
                Телеметрия Тени
              </h3>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-lg bg-white/5 border border-white/15 text-neutral-300 font-bold">
                Узлов тени: {shadowNodesBought}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="sci-subtle rounded-2xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                  За касание
                </div>
                <div className="text-lg font-black text-neutral-100 tabular-nums">
                  +{formatNumber(derived.ashPerClick, fmt, 1)} ◼
                </div>
              </div>
              <div className="sci-subtle rounded-2xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                  В секунду
                </div>
                <div className="text-lg font-black text-neutral-100 tabular-nums">
                  +{formatNumber(derived.ashPerSec, fmt, 1)} ◼/с
                </div>
              </div>
              <div className="sci-subtle rounded-2xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                  Крит Тени
                </div>
                <div className="text-sm font-bold text-neutral-100 tabular-nums">
                  {Math.round(derived.shadowCritChance * 100)}% ×
                  {derived.shadowCritMultiplier.toFixed(1)}
                </div>
              </div>
              <div className="sci-subtle rounded-2xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                  За секрет
                </div>
                <div className="text-sm font-bold text-neutral-100 tabular-nums">
                  +{derived.ashSecretFlat} ◼{' '}
                  <span className="text-neutral-400">
                    ×{derived.ashSecretMult.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {(derived.echoPointsPct > 0 || derived.echoPrestigePct > 0) && (
              <div className="flex flex-wrap gap-2 text-[11px] font-mono font-bold">
                {derived.echoPointsPct > 0 && (
                  <span className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/20 text-neutral-100">
                    Эхо Света: +{Math.round(derived.echoPointsPct * 100)}% PT
                  </span>
                )}
                {derived.echoPrestigePct > 0 && (
                  <span className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/20 text-neutral-100">
                    Эхо Престижа: +{Math.round(derived.echoPrestigePct * 100)}% PS
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Прогресс Архива */}
          <div className="sci-card rounded-3xl p-5 md:p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-base text-neutral-100 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-neutral-300" />
                  Архив из 100 Секретов
                </h3>
                <span className="text-xs font-mono font-bold text-neutral-300 tabular-nums">
                  {solved} / {TOTAL_SECRETS}
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-neutral-100 transition-all duration-300"
                  style={{ width: `${secretPct}%` }}
                />
              </div>
              <p className="text-[11px] text-neutral-500 leading-relaxed">
                Секреты открывают узлы Древа Тени: от «Сажевых Дронов» до
                «Памяти о Панике». Последний из ста скрыт в сломанном достижении.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onNavigate('secrets')}
                className="w-full px-4 py-3 rounded-2xl text-xs font-extrabold bg-neutral-100 text-black hover:bg-white transition flex items-center justify-center gap-2"
              >
                <BookOpen className="w-4 h-4" />
                Открыть Архив Секретов ({solved}/{TOTAL_SECRETS})
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('shadowTree')}
                className="w-full px-4 py-3 rounded-2xl text-xs font-bold border border-white/25 bg-white/5 hover:bg-white/10 text-neutral-100 transition flex items-center justify-center gap-2"
              >
                <Layers className="w-4 h-4" />
                Древо Тени
              </button>
              {state.floor2Achievements['a_grand_panic'] && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-2xl border border-white/40 bg-white/10 text-[11px] font-bold text-neutral-100">
                  <Crown className="w-4 h-4" />
                  ПАНИКА РАЗГАДАНА. Код {GRAND_SECRET_CODE} больше не нужен — он у тебя.
                </div>
              )}
              {derived.echoPointsPct === 0 && solved === 0 && (
                <div className="flex items-center gap-2 text-[10px] text-neutral-500 px-1">
                  <Zap className="w-3 h-3 shrink-0" />
                  Эхо ЭТАЖА 2 усиливает Поинты ЭТАЖА 1 после покупки узлов «Эхо».
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
