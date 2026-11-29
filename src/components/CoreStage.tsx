import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Crown,
  Dices,
  Flame,
  Gem,
  Layers,
  MousePointerClick,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AURA_TIER_META } from '../data/auras';
import { DerivedStats, getNextCurrencyGoal } from '../engine/calculations';
import { CurrencyId, GameState, TabId } from '../types/game';
import { CURRENCY_META, formatNumber, formatRarity } from '../utils/format';
import { AuraCoreCanvas } from './AuraCoreCanvas';

export interface FloatingPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  isCrit?: boolean;
  isSpecial?: boolean;
  colorClass?: string;
}

export interface CrystalAnomaly {
  id: number;
  xPct: number;
  yPct: number;
  spawnedAt: number;
}

interface CoreStageProps {
  state: GameState;
  derived: DerivedStats;
  comboRatio: number;
  comboCount: number;
  floatingPopups: FloatingPopup[];
  anomalies: CrystalAnomaly[];
  affordableUpgradesCount: number;
  onCoreClick: (clientX?: number, clientY?: number) => void;
  onCollectAnomaly: (id: number, clientX?: number, clientY?: number) => void;
  onNavigate: (tab: TabId) => void;
}

export const CoreStage: React.FC<CoreStageProps> = ({
  state,
  derived,
  comboRatio,
  comboCount,
  floatingPopups,
  anomalies,
  affordableUpgradesCount,
  onCoreClick,
  onCollectAnomaly,
  onNavigate,
}) => {
  const [pulseCount, setPulseCount] = useState(0);
  const [pressed, setPressed] = useState(false);

  const fmt = state.settings.numberFormat;
  const aura = derived.equippedAura;
  const droneCount =
    (state.coreTree['c_auto_drone'] ?? 0) +
    (state.coreTree['c_satellite'] ?? 0) +
    (state.coreTree['c_orbital_ring'] ?? 0);

  const handlePress = (e: React.MouseEvent<HTMLButtonElement>) => {
    setPulseCount((c) => c + 1);
    onCoreClick(e.clientX, e.clientY);
  };

  const pointsToUnlockTree = Math.min(10, Math.floor(state.currencies.points));
  const nextCurrencyGoal = getNextCurrencyGoal(state);

  const unlockedCurrenciesCount = [
    true, // points
    state.unlocked.coreEnergy,
    state.unlocked.prestige,
    state.unlocked.aetherCrystals,
    state.unlocked.auraEssence,
    state.unlocked.quantumPlasma,
    state.unlocked.starlightIngots,
    state.unlocked.voidCores,
  ].filter(Boolean).length;

  const allCurrencyIds: CurrencyId[] = [
    'points',
    'coreEnergy',
    'prestigeShards',
    'aetherCrystals',
    'auraEssence',
    'quantumPlasma',
    'starlightIngots',
    'voidCores',
  ];

  const isCurrencyUnlocked = (cid: CurrencyId): boolean => {
    switch (cid) {
      case 'ash':
        return state.floor2Unlocked;
      case 'points':
        return true;
      case 'coreEnergy':
        return state.unlocked.coreEnergy;
      case 'prestigeShards':
        return state.unlocked.prestige;
      case 'aetherCrystals':
        return state.unlocked.aetherCrystals;
      case 'auraEssence':
        return state.unlocked.auraEssence;
      case 'quantumPlasma':
        return state.unlocked.quantumPlasma;
      case 'starlightIngots':
        return state.unlocked.starlightIngots;
      case 'voidCores':
        return state.unlocked.voidCores;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Main Interactive Core Chamber */}
      <div className="lg:col-span-8 sci-card rounded-3xl p-5 md:p-7 relative overflow-hidden flex flex-col items-center justify-between min-h-[500px] md:min-h-[570px]">
        {/* Ambient Decorative Corner Orbs */}
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-violet-500/15 blur-3xl pointer-events-none" />

        {/* Top Chamber Status Row */}
        <div className="w-full flex flex-wrap items-center justify-between gap-2 z-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-cyan-500/15 border border-cyan-400/35 text-cyan-600 dark:text-cyan-300">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              ЯДРО SETISS
            </span>

            {state.overchargeBuffRemaining > 0 && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-cyan-500/25 to-violet-500/25 border border-cyan-400/50 text-cyan-600 dark:text-cyan-200 animate-pulse">
                <Zap className="w-3.5 h-3.5" />
                ПЕРЕГРУЗКА ×{derived.overchargeMultiplier.toFixed(1)} (
                {Math.ceil(state.overchargeBuffRemaining)}с)
              </span>
            )}

            {state.coreSurgeRemaining > 0 && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-sky-500/20 border border-sky-400/45 text-sky-700 dark:text-sky-200">
                <Zap className="w-3.5 h-3.5" />
                Поток ×3 ({Math.ceil(state.coreSurgeRemaining)}с)
              </span>
            )}

            {state.quantumStormRemaining > 0 && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-teal-500/20 border border-teal-400/45 text-teal-700 dark:text-teal-200">
                <Flame className="w-3.5 h-3.5" />
                Квантовый Шторм ×5 ({Math.ceil(state.quantumStormRemaining)}с)
              </span>
            )}

            {state.luckPotionRemaining > 0 && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-fuchsia-500/20 border border-fuchsia-400/45 text-fuchsia-700 dark:text-fuchsia-200">
                <Sparkles className="w-3.5 h-3.5" />
                Удача ×2.5 ({Math.ceil(state.luckPotionRemaining)}с)
              </span>
            )}
          </div>

          {aura ? (
            <button
              type="button"
              onClick={() => state.unlocked.rng && onNavigate('rng')}
              className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 transition hover:scale-105 ${
                AURA_TIER_META[aura.tier].badgeClass
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aura.name}</span>
              <span className="opacity-75 font-mono">
                ({formatRarity(aura.rarity)})
              </span>
            </button>
          ) : state.unlocked.rng ? (
            <button
              type="button"
              onClick={() => onNavigate('rng')}
              className="px-3 py-1 rounded-full text-xs font-bold bg-violet-500/15 border border-violet-400/40 text-violet-600 dark:text-violet-300 hover:bg-violet-500/25 transition flex items-center gap-1.5"
            >
              <Dices className="w-3.5 h-3.5" />
              Выбить первую Ауру в RNG!
            </button>
          ) : null}
        </div>

        {/* Center Core Button + Aura Canvas + Crystal Anomalies */}
        <div className="relative flex items-center justify-center my-4 w-full flex-1">
          {/* Spawning Clickable Aether Crystal Anomalies */}
          {anomalies.map((anom) => (
            <button
              key={anom.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCollectAnomaly(anom.id, e.clientX, e.clientY);
              }}
              style={{
                left: `${anom.xPct}%`,
                top: `${anom.yPct}%`,
              }}
              title="Кликни, чтобы собрать Кристалл Эфира!"
              className="absolute -translate-x-1/2 -translate-y-1/2 z-30 group p-2.5 rounded-2xl bg-gradient-to-br from-cyan-400/30 via-indigo-500/35 to-fuchsia-500/35 border border-cyan-300/70 shadow-[0_0_24px_rgba(129,140,248,0.65)] hover:scale-125 transition-transform animate-bounce"
            >
              <Gem className="w-6 h-6 text-cyan-200 drop-shadow" />
              <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] font-bold whitespace-nowrap px-1.5 py-0.5 rounded bg-indigo-950/90 text-cyan-200 border border-cyan-400/40">
                +Эфир
              </span>
            </button>
          ))}

          {/* Aura Canvas Layer */}
          <div className="relative flex items-center justify-center">
            <AuraCoreCanvas
              aura={aura}
              quality={state.settings.graphicsQuality}
              size={356}
              pulseTrigger={pulseCount}
              overcharged={state.overchargeBuffRemaining > 0}
              droneCount={droneCount}
            />

            {/* The Big Setiss Core Interactive Button */}
            <button
              type="button"
              onMouseDown={() => setPressed(true)}
              onMouseUp={() => setPressed(false)}
              onMouseLeave={() => setPressed(false)}
              onClick={handlePress}
              aria-label="Кликнуть по Ядру Setiss"
              className={`absolute w-44 h-44 md:w-52 md:h-52 rounded-full flex flex-col items-center justify-center cursor-pointer transition-transform duration-100 select-none focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan-400/70 ${
                pressed ? 'scale-95' : 'hover:scale-[1.03]'
              }`}
              style={{
                background: aura
                  ? `radial-gradient(circle at 35% 30%, ${aura.primaryColor}, #4f46e5 58%, ${aura.secondaryColor} 100%)`
                  : 'radial-gradient(circle at 35% 30%, #38bdf8, #4f46e5 58%, #8b5cf6 100%)',
                boxShadow:
                  state.settings.graphicsQuality === 'low'
                    ? '0 8px 24px rgba(79, 70, 229, 0.45)'
                    : `0 0 56px ${
                        aura?.primaryColor ?? '#22d3ee'
                      }66, inset 0 0 30px rgba(255,255,255,0.48)`,
              }}
            >
              <div className="absolute inset-2.5 rounded-full border-2 border-white/35 pointer-events-none" />
              <div className="absolute inset-5 rounded-full border border-cyan-200/35 border-dashed animate-spin-slow pointer-events-none" />

              <span className="text-[10.5px] font-extrabold uppercase tracking-[0.24em] text-cyan-100/90 drop-shadow">
                SETISS CORE
              </span>
              <span className="text-2xl md:text-3xl font-black text-white drop-shadow-md mt-1 tabular-nums">
                +{formatNumber(derived.pointsPerClick, fmt, 1)}
              </span>
              <span className="text-[11px] font-semibold text-indigo-100/90 mt-0.5">
                Поинтов / клик
              </span>
            </button>
          </div>
        </div>

        {/* Floating Click Popups Overlay */}
        {state.settings.floatingNumbers && (
          <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
            {floatingPopups.map((p) => (
              <div
                key={p.id}
                style={{ left: p.x, top: p.y }}
                className={`fixed -translate-x-1/2 -translate-y-1/2 font-extrabold animate-float-up tabular-nums drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] ${
                  p.isSpecial
                    ? 'text-lg md:text-xl text-fuchsia-300'
                    : p.isCrit
                    ? 'text-base md:text-lg text-cyan-300'
                    : p.colorClass ??
                      'text-sm md:text-base text-sky-400 dark:text-cyan-200'
                }`}
              >
                {p.text}
              </div>
            ))}
          </div>
        )}

        {/* Bottom Progress / Reactor Overcharge / Early Unlock Bar */}
        <div className="w-full max-w-xl space-y-2.5 z-10">
          {!state.unlocked.upgrades ? (
            <div className="sci-subtle rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="text-[var(--text-secondary)]">
                  Накопи 10 Поинтов, чтобы открыть Древо Прокачек!
                </span>
                <span className="font-mono font-bold text-cyan-600 dark:text-cyan-300 tabular-nums">
                  {pointsToUnlockTree} / 10 PT
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-indigo-500/15 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-violet-500 transition-all duration-200"
                  style={{ width: `${(pointsToUnlockTree / 10) * 100}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {state.unlocked.coreEnergy && (
                <div className="flex-1 sci-subtle rounded-2xl p-3">
                  <div className="flex items-center justify-between text-xs font-semibold mb-1">
                    <span className="flex items-center gap-1.5 text-sky-600 dark:text-sky-300">
                      <Zap className="w-3.5 h-3.5" />
                      Заряд Перегрузки Ядра (+{derived.overchargeEnergyBurst} ⚡
                      CE при 100%)
                    </span>
                    <span className="font-mono font-bold tabular-nums">
                      {Math.floor(state.overchargeProgress)}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-sky-500/15 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-400 via-indigo-500 to-violet-500 transition-all duration-150"
                      style={{
                        width: `${Math.min(100, state.overchargeProgress)}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {affordableUpgradesCount > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('upgrades')}
                  className="sci-btn-primary px-4 py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 shrink-0"
                >
                  <span>Доступно прокачек: {affordableUpgradesCount}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {(state.coreTree['c_combo'] ?? 0) > 0 && comboCount > 1 && (
            <div className="flex items-center justify-center gap-2 text-xs font-bold text-violet-600 dark:text-violet-300">
              <Flame className="w-3.5 h-3.5 text-fuchsia-400" />
              <span className="tabular-nums">
                Серия комбо: ×{comboCount} (+
                {Math.round(comboRatio * derived.comboMaxBonus * 100)}% к клику)
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Live Telemetry, Next Currency Goal & 8-Currency Vault */}
      <div className="lg:col-span-4 flex flex-col gap-4">
        {/* Telemetry Card */}
        <div className="sci-card rounded-3xl p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-cyan-500 dark:text-cyan-300" />
              <h3 className="font-extrabold text-base">Телеметрия Ядра</h3>
            </div>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-lg sci-subtle text-violet-600 dark:text-violet-300 font-bold">
              ×{formatNumber(derived.globalPointsMult, fmt, 2)} общ.
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="sci-subtle rounded-2xl p-3">
              <div className="text-[11px] text-[var(--text-secondary)]">
                За каждый клик
              </div>
              <div className="text-lg font-black text-cyan-600 dark:text-cyan-300 tabular-nums mt-0.5">
                +{formatNumber(derived.pointsPerClick, fmt, 1)}
              </div>
            </div>

            <div className="sci-subtle rounded-2xl p-3">
              <div className="text-[11px] text-[var(--text-secondary)]">
                Пассивно / сек
              </div>
              <div className="text-lg font-black text-indigo-600 dark:text-indigo-300 tabular-nums mt-0.5">
                +{formatNumber(derived.pointsPerSec, fmt, 1)}/с
              </div>
            </div>

            <div className="sci-subtle rounded-2xl p-3">
              <div className="text-[11px] text-[var(--text-secondary)]">
                Шанс крит. клика
              </div>
              <div className="text-sm font-bold tabular-nums mt-0.5">
                {Math.round(derived.critChance * 100)}%{' '}
                <span className="text-xs text-violet-500 dark:text-violet-300">
                  (×{derived.critMultiplier.toFixed(1)})
                </span>
              </div>
            </div>

            <div className="sci-subtle rounded-2xl p-3">
              <div className="text-[11px] text-[var(--text-secondary)]">
                Авто-кликов / сек
              </div>
              <div className="text-sm font-bold tabular-nums mt-0.5">
                {derived.autoClicksPerSec}/с
              </div>
            </div>
          </div>

          {/* Secondary Passive Rates if active */}
          {(derived.coreEnergyPerSec > 0 ||
            derived.quantumPlasmaPerSec > 0 ||
            derived.starlightIngotsPerSec > 0) && (
            <div className="flex flex-wrap gap-2 text-[11px] font-mono font-bold">
              {derived.coreEnergyPerSec > 0 && (
                <span className="px-2.5 py-1 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
                  ⚡ +{formatNumber(derived.coreEnergyPerSec, fmt, 1)} CE/с
                </span>
              )}
              {derived.quantumPlasmaPerSec > 0 && (
                <span className="px-2.5 py-1 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-300">
                  ⌬ +{formatNumber(derived.quantumPlasmaPerSec, fmt, 2)} QP/с
                </span>
              )}
              {derived.starlightIngotsPerSec > 0 && (
                <span className="px-2.5 py-1 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-300">
                  ❂ +{derived.starlightIngotsPerSec.toFixed(2)} SI/с
                </span>
              )}
            </div>
          )}
        </div>

        {/* Next Currency Unlock Goal + 8-Currency Vault Overview */}
        <div className="sci-card rounded-3xl p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <Layers className="w-4 h-4 text-violet-500 dark:text-violet-300" />
                Эволюция Валют
              </h3>
              <span className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-300">
                {unlockedCurrenciesCount} / 8 открыто
              </span>
            </div>

            {nextCurrencyGoal ? (
              <div className="sci-subtle rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5">
                    <span>
                      {CURRENCY_META[nextCurrencyGoal.currencyId].symbol}
                    </span>
                    <span>
                      След.: {CURRENCY_META[nextCurrencyGoal.currencyId].name}
                    </span>
                  </span>
                  <span className="font-mono text-cyan-600 dark:text-cyan-300 tabular-nums">
                    {Math.floor(nextCurrencyGoal.progressPct)}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-indigo-500/15 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-fuchsia-500 transition-all duration-300"
                    style={{
                      width: `${Math.min(100, nextCurrencyGoal.progressPct)}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Цель: {nextCurrencyGoal.label}
                </div>
              </div>
            ) : (
              <div className="sci-subtle rounded-2xl p-3 text-xs font-bold text-emerald-500 flex items-center gap-2">
                <Crown className="w-4 h-4" />
                Все 8 космических валют открыты!
              </div>
            )}

            {/* Mini 8-Currency Matrix */}
            <div className="grid grid-cols-2 gap-1.5">
              {allCurrencyIds.map((cid) => {
                const open = isCurrencyUnlocked(cid);
                const m = CURRENCY_META[cid];
                return (
                  <div
                    key={cid}
                    title={open ? m.description : m.unlockHint}
                    className={`rounded-xl px-2.5 py-1.5 border text-[11px] flex items-center justify-between gap-1 ${
                      open
                        ? m.badgeBgClass
                        : 'sci-subtle opacity-50 text-[var(--text-muted)]'
                    }`}
                  >
                    <span className="font-bold truncate">
                      {m.symbol} {open ? m.name : '???'}
                    </span>
                    <span className="font-mono font-bold tabular-nums shrink-0">
                      {open ? formatNumber(state.currencies[cid] ?? 0, fmt) : '🔒'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-primary)] flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="flex items-center gap-1">
              <MousePointerClick className="w-3.5 h-3.5" />
              Кликов: {formatNumber(state.stats.totalClicks, fmt)}
            </span>
            <span className="font-semibold text-violet-500 dark:text-violet-300">
              Престижей: {state.stats.totalPrestiges}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
