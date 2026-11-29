import React from 'react';
import {
  Atom,
  Check,
  Flame,
  FlaskConical,
  Gem,
  Hammer,
  Lock,
  Sparkles,
  Zap,
} from 'lucide-react';
import { FORGE_RECIPES, MODULE_UPGRADES } from '../data/workshopUpgrades';
import {
  areRequirementsMet,
  canAffordCosts,
  DerivedStats,
  evaluateRequirement,
  getComputedCosts,
} from '../engine/calculations';
import { GameState } from '../types/game';
import { CURRENCY_META, formatNumber } from '../utils/format';
import { GameIcon } from './GameIcon';

interface WorkshopViewProps {
  state: GameState;
  derived: DerivedStats;
  onBuyModule: (moduleId: string) => void;
  onForgeRecipe: (recipeId: string) => void;
  onBuyLuckPotion: () => void;
  onBuyCoreSurge: () => void;
  onBuyQuantumStorm: () => void;
}

export const WorkshopView: React.FC<WorkshopViewProps> = ({
  state,
  derived,
  onBuyModule,
  onForgeRecipe,
  onBuyLuckPotion,
  onBuyCoreSurge,
  onBuyQuantumStorm,
}) => {
  const fmt = state.settings.numberFormat;

  const sections = [
    {
      key: 'reactor' as const,
      unlocked: state.unlocked.coreEnergy,
      title: 'Реакторные Модули (Энергия Ядра)',
      subtitle: 'Усиливают Перегрузку и направляют плазму реактора в клики',
      icon: <Atom className="w-5 h-5 text-sky-400" />,
      lockedMsg:
        'Открой узел «Реактор Перегрузки» (2 500 PT) в основном Древе Прокачек.',
    },
    {
      key: 'crystal' as const,
      unlocked: state.unlocked.aetherCrystals,
      title: 'Кристальная Лаборатория (Кристаллы Эфира)',
      subtitle: 'Преломляет свет пойманных аномалий в Удачу RNG и Поинты',
      icon: <Gem className="w-5 h-5 text-indigo-400" />,
      lockedMsg:
        'Открой узел «Эфирный Сканер» (Престижей ≥ 2, 500K PT + 300 CE) в основном Древе.',
    },
    {
      key: 'altar' as const,
      unlocked: state.unlocked.auraEssence,
      title: 'Алтарь Аур (Эссенция Аур)',
      subtitle: 'Трансмутирует эссенцию скипнутых аур в мощнейшие мультипликаторы',
      icon: <FlaskConical className="w-5 h-5 text-fuchsia-400" />,
      lockedMsg:
        'Открой узел «Экстрактор Эссенции» в Древе Престижа (Престижей ≥ 3, 15 круток RNG).',
    },
    {
      key: 'quantum' as const,
      unlocked: state.unlocked.quantumPlasma,
      title: 'Квантовый Цех и Реликварий (Плазма, Слитки, Пустота)',
      subtitle: 'Высокоуровневые гибридные установки поздней стадии игры',
      icon: <Flame className="w-5 h-5 text-teal-400" />,
      lockedMsg:
        'Открой узел «Квантовый Коллайдер» в основном Древе (Престижей ≥ 5).',
    },
  ];

  const forgeUnlocked =
    state.unlocked.starlightIngots ||
    (state.prestigeTree['p_unlock_forge'] ?? 0) >= 1;
  const voidUnlocked =
    state.unlocked.voidCores ||
    (state.prestigeTree['p_unlock_void'] ?? 0) >= 1;

  return (
    <div className="space-y-6">
      {/* 1. STAR FORGE (Multi-Currency Smelting into Starlight Ingots & Void Cores) */}
      <div className="sci-card rounded-3xl p-5 md:p-6 space-y-4 border-indigo-400/40 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-400/35 mb-1">
              <Hammer className="w-3.5 h-3.5" />
              МНОГОВАЛЮТНЫЙ СИНТЕЗ
            </div>
            <h2 className="text-xl md:text-2xl font-black sci-gradient-text">
              Звёздная Кузница и Синтез Пустоты
            </h2>
            <p className="text-xs md:text-sm text-[var(--text-secondary)]">
              Объединяй сразу 3 валюты, чтобы выплавлять высшие ресурсы: Звёздные
              Слитки (❂ SI) и Ядра Пустоты (♛ VC)!
            </p>
          </div>
          {forgeUnlocked && (
            <div className="px-3.5 py-2 rounded-2xl sci-subtle text-xs font-bold">
              Множитель Кузницы:{' '}
              <span className="text-cyan-500 dark:text-cyan-300 font-mono">
                ×{derived.forgeYieldMult.toFixed(2)}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {FORGE_RECIPES.map((rec) => {
            const isUnlocked =
              rec.outputCurrency === 'starlightIngots'
                ? forgeUnlocked
                : voidUnlocked;
            const outMeta = CURRENCY_META[rec.outputCurrency];
            const yieldAmt = Math.max(
              1,
              Math.floor(
                rec.baseOutput *
                  (rec.outputCurrency === 'starlightIngots'
                    ? derived.forgeYieldMult
                    : 1 + Math.floor((derived.forgeYieldMult - 1) * 0.25))
              )
            );
            const canCraft =
              isUnlocked &&
              rec.inputs.every(
                (inp) => (state.currencies[inp.currency] ?? 0) >= inp.amount
              );

            return (
              <div
                key={rec.id}
                className="sci-subtle rounded-2xl p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-extrabold text-sm flex items-center gap-2">
                      <GameIcon
                        name={rec.icon}
                        className="w-4 h-4 text-cyan-400"
                      />
                      <span>{rec.name}</span>
                    </div>
                    <span
                      className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border ${outMeta.badgeBgClass}`}
                    >
                      +{yieldAmt} {outMeta.symbol} {outMeta.shortName}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {rec.description}
                  </p>
                </div>

                {!isUnlocked ? (
                  <div className="text-xs text-amber-600 dark:text-amber-300 font-semibold flex items-center gap-1.5 pt-2 border-t border-[var(--border-primary)]">
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      Разблокируется в верхней ветке Древа Престижа (Престижей ≥{' '}
                      {rec.requiredPrestiges})
                    </span>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-[var(--border-primary)] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {rec.inputs.map((inp) => {
                        const im = CURRENCY_META[inp.currency];
                        const ok =
                          (state.currencies[inp.currency] ?? 0) >= inp.amount;
                        return (
                          <span
                            key={inp.currency}
                            className={`text-[11px] font-mono font-bold px-2 py-1 rounded-lg border ${
                              ok
                                ? im.badgeBgClass
                                : 'bg-rose-500/10 border-rose-400/35 text-rose-500 dark:text-rose-300'
                            }`}
                          >
                            {im.symbol} {formatNumber(inp.amount, fmt)}{' '}
                            {im.shortName}
                          </span>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={!canCraft}
                      onClick={() => onForgeRecipe(rec.id)}
                      className="sci-btn-primary px-4 py-2 rounded-xl text-xs font-extrabold shrink-0"
                    >
                      Выплавить
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. ACTIVE ELIXIRS & BOOSTERS */}
      <div className="sci-card rounded-3xl p-5 md:p-6 space-y-4">
        <div>
          <h3 className="text-lg md:text-xl font-extrabold sci-gradient-text">
            Активные Эликсиры и Импульсы
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Временные мультипликаторы за вторичные валюты (время суммируется при повторной активации)
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Core Surge */}
          <div className="sci-subtle rounded-2xl p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-sm text-sky-600 dark:text-sky-300">
                <Zap className="w-4 h-4" />
                Импульс Потока (×3 Поинтов)
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Утраивает весь доход Поинтов на 45 секунд.
              </p>
              {state.coreSurgeRemaining > 0 && (
                <div className="text-xs font-mono font-bold text-emerald-500">
                  Активно: {Math.ceil(state.coreSurgeRemaining)} сек
                </div>
              )}
            </div>
            <button
              type="button"
              disabled={!state.unlocked.coreEnergy || state.currencies.coreEnergy < 45}
              onClick={onBuyCoreSurge}
              className="sci-btn-primary px-4 py-2 rounded-xl text-xs font-bold tabular-nums w-full"
            >
              Активировать • ⚡ 45 CE
            </button>
          </div>

          {/* Luck Potion */}
          <div className="sci-subtle rounded-2xl p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-sm text-fuchsia-600 dark:text-fuchsia-300">
                <Sparkles className="w-4 h-4" />
                Эликсир Удачи (×2.5 Удачи RNG)
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Умножает итоговую Удачу рулетки Аур в 2.5 раза на 90 секунд.
              </p>
              {state.luckPotionRemaining > 0 && (
                <div className="text-xs font-mono font-bold text-emerald-500">
                  Активно: {Math.ceil(state.luckPotionRemaining)} сек
                </div>
              )}
            </div>
            <button
              type="button"
              disabled={
                !state.unlocked.aetherCrystals || state.currencies.aetherCrystals < 6
              }
              onClick={onBuyLuckPotion}
              className="sci-btn-primary px-4 py-2 rounded-xl text-xs font-bold tabular-nums w-full"
            >
              Активировать • ❖ 6 AC
            </button>
          </div>

          {/* Quantum Storm */}
          <div className="sci-subtle rounded-2xl p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-sm text-teal-600 dark:text-teal-300">
                <Flame className="w-4 h-4" />
                Квантовый Шторм (×5 PT и ×3 QP)
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                На 60 секунд умножает Поинты в 5 раз, а синтез Квантовой Плазмы — в 3 раза!
              </p>
              {state.quantumStormRemaining > 0 && (
                <div className="text-xs font-mono font-bold text-emerald-500">
                  Активно: {Math.ceil(state.quantumStormRemaining)} сек
                </div>
              )}
            </div>
            <button
              type="button"
              disabled={
                !state.unlocked.quantumPlasma ||
                state.currencies.quantumPlasma < 15 ||
                state.currencies.auraEssence < 20
              }
              onClick={onBuyQuantumStorm}
              className="sci-btn-primary px-4 py-2 rounded-xl text-xs font-bold tabular-nums w-full"
            >
              Активировать • ⌬ 15 QP + ✧ 20 AE
            </button>
          </div>
        </div>
      </div>

      {/* 3. PERMANENT SPECIALIZED MODULE LABS */}
      {sections.map((sec) => {
        const items = MODULE_UPGRADES.filter((m) => m.category === sec.key);
        return (
          <div key={sec.key} className="sci-card rounded-3xl p-5 md:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              {sec.icon}
              <div>
                <h3 className="font-extrabold text-base md:text-lg">
                  {sec.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  {sec.subtitle}
                </p>
              </div>
            </div>

            {!sec.unlocked ? (
              <div className="sci-subtle rounded-2xl p-4 text-xs text-[var(--text-muted)] flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                <span>{sec.lockedMsg}</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {items.map((mod) => {
                  const lvl = state.moduleUpgrades[mod.id] ?? 0;
                  const isMax = lvl >= mod.maxLevel;
                  const reqOk = areRequirementsMet(mod.requirements, state);
                  const stepCosts = getComputedCosts(mod.costs, lvl);
                  const canAfford =
                    reqOk && !isMax && canAffordCosts(mod.costs, lvl, state.currencies);

                  return (
                    <div
                      key={mod.id}
                      className="sci-subtle rounded-2xl p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center text-cyan-500 dark:text-cyan-300 shrink-0">
                              <GameIcon name={mod.icon} className="w-4 h-4" />
                            </div>
                            <div className="font-bold text-sm">{mod.name}</div>
                          </div>
                          <span className="text-xs font-mono text-[var(--text-secondary)]">
                            {lvl}/{mod.maxLevel}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {mod.description}
                        </p>

                        {mod.requirements &&
                          mod.requirements.map((r, idx) => {
                            const ev = evaluateRequirement(r, state);
                            return (
                              <div
                                key={idx}
                                className={`text-[11px] font-bold ${
                                  ev.met ? 'text-emerald-500' : 'text-amber-500'
                                }`}
                              >
                                {ev.met ? '✓' : '🔒'} {ev.label} ({ev.current}/
                                {ev.target})
                              </div>
                            );
                          })}
                      </div>

                      <div className="pt-2 border-t border-[var(--border-primary)] space-y-2">
                        <div className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-300">
                          {mod.effectLabel(lvl)}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1">
                            {!isMax &&
                              stepCosts.map((sc) => {
                                const cm = CURRENCY_META[sc.currency];
                                const ok =
                                  (state.currencies[sc.currency] ?? 0) >=
                                  sc.amount;
                                return (
                                  <span
                                    key={sc.currency}
                                    className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-lg border ${
                                      ok
                                        ? cm.badgeBgClass
                                        : 'bg-rose-500/10 border-rose-400/35 text-rose-500 dark:text-rose-300'
                                    }`}
                                  >
                                    {cm.symbol} {formatNumber(sc.amount, fmt)}{' '}
                                    {cm.shortName}
                                  </span>
                                );
                              })}
                          </div>

                          {isMax ? (
                            <span className="text-xs font-bold text-emerald-500 flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> МАКС
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => onBuyModule(mod.id)}
                              className="sci-btn-primary px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0"
                            >
                              Улучшить
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
