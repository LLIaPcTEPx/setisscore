import React from 'react';
import { Atom, Check, FlaskConical, Gem, Sparkles, Zap } from 'lucide-react';
import { MODULE_UPGRADES } from '../data/workshopUpgrades';
import { DerivedStats, getModuleCost } from '../engine/calculations';
import { GameState } from '../types/game';
import { CURRENCY_META, formatNumber } from '../utils/format';
import { GameIcon } from './GameIcon';

interface WorkshopViewProps {
  state: GameState;
  derived: DerivedStats;
  onBuyModule: (moduleId: string) => void;
  onBuyLuckPotion: () => void;
  onBuyCoreSurge: () => void;
}

export const WorkshopView: React.FC<WorkshopViewProps> = ({
  state,
  derived,
  onBuyModule,
  onBuyLuckPotion,
  onBuyCoreSurge,
}) => {
  const fmt = state.settings.numberFormat;

  const sections = [
    {
      key: 'reactor' as const,
      unlocked: state.unlocked.coreEnergy,
      title: 'Реакторные Модули (Энергия Ядра)',
      subtitle: 'Усиливают эффект Перегрузки и направляют плазму в клики',
      icon: <Atom className="w-5 h-5 text-sky-400" />,
      lockedMsg: 'Открой узел «Реактор Перегрузки» в основном Древе Прокачек.',
    },
    {
      key: 'crystal' as const,
      unlocked: state.unlocked.aetherCrystals,
      title: 'Кристальная Лаборатория (Кристаллы Эфира)',
      subtitle: 'Преломляет свет пойманных аномалий в Удачу RNG и Поинты',
      icon: <Gem className="w-5 h-5 text-indigo-400" />,
      lockedMsg: 'Открой узел «Эфирный Сканер» в основном Древе Прокачек.',
    },
    {
      key: 'altar' as const,
      unlocked:
        state.unlocked.auraEssence ||
        (state.prestigeTree['p_essence_extractor'] ?? 0) >= 1,
      title: 'Алтарь Аур (Эссенция Аур)',
      subtitle: 'Трансмутирует эссенцию скипнутых аур в мощнейшие мультипликаторы',
      icon: <FlaskConical className="w-5 h-5 text-fuchsia-400" />,
      lockedMsg:
        'Открой узел «Экстрактор Эссенции» в Древе Престижа (ветка RNG).',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Active Elixirs Synthesis */}
      <div className="sci-card rounded-3xl p-5 md:p-6 space-y-4">
        <div>
          <h2 className="text-xl md:text-2xl font-extrabold sci-gradient-text">
            Синтез Активных Эликсиров и Импульсов
          </h2>
          <p className="text-xs md:text-sm text-[var(--text-secondary)]">
            Используй вторичные валюты для мощных временных ускорений Поинтов и
            Удачи в рулетке RNG!
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Core Surge Elixir */}
          <div className="sci-subtle rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-sm text-sky-600 dark:text-sky-300">
                <Zap className="w-4 h-4" />
                Импульс Тройного Потока (×3 Поинтов на 45 сек)
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Мгновенно насыщает Ядро плазмой, утраивая весь доход Поинтов!
                Повторная покупка суммирует время.
              </p>
              {state.coreSurgeRemaining > 0 && (
                <div className="text-xs font-mono font-bold text-emerald-500">
                  Активно ещё: {Math.ceil(state.coreSurgeRemaining)} сек
                </div>
              )}
            </div>
            <button
              type="button"
              disabled={!state.unlocked.coreEnergy || state.currencies.coreEnergy < 30}
              onClick={onBuyCoreSurge}
              className="sci-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold shrink-0 tabular-nums"
            >
              ⚡ 30 CE
            </button>
          </div>

          {/* Starlight Luck Potion */}
          <div className="sci-subtle rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-sm text-fuchsia-600 dark:text-fuchsia-300">
                <Sparkles className="w-4 h-4" />
                Эликсир Звёздной Удачи (×2.5 Удачи RNG на 90 сек)
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Умножает итоговую Удачу в рулетке Аур в 2.5 раза (сейчас даст ×
                {(
                  (state.luckPotionRemaining > 0
                    ? derived.rngLuck
                    : derived.rngLuck * 2.5)
                ).toFixed(2)}{' '}
                Удачи).
              </p>
              {state.luckPotionRemaining > 0 && (
                <div className="text-xs font-mono font-bold text-emerald-500">
                  Активно ещё: {Math.ceil(state.luckPotionRemaining)} сек
                </div>
              )}
            </div>
            <button
              type="button"
              disabled={
                !state.unlocked.aetherCrystals || state.currencies.aetherCrystals < 5
              }
              onClick={onBuyLuckPotion}
              className="sci-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold shrink-0 tabular-nums"
            >
              ❖ 5 AC
            </button>
          </div>
        </div>
      </div>

      {/* Permanent Module Sections */}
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
              <div className="sci-subtle rounded-2xl p-4 text-xs text-[var(--text-muted)]">
                🔒 {sec.lockedMsg}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {items.map((mod) => {
                  const lvl = state.moduleUpgrades[mod.id] ?? 0;
                  const isMax = lvl >= mod.maxLevel;
                  const cost = getModuleCost(mod, lvl);
                  const cur = state.currencies[mod.currency] ?? 0;
                  const canAfford = !isMax && cur >= cost;
                  const curMeta = CURRENCY_META[mod.currency];

                  return (
                    <div
                      key={mod.id}
                      className="sci-subtle rounded-2xl p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center text-cyan-500 dark:text-cyan-300">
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
                      </div>

                      <div className="pt-2 border-t border-[var(--border-primary)] flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-300">
                          {mod.effectLabel(lvl)}
                        </span>
                        {isMax ? (
                          <span className="text-xs font-bold text-emerald-500 flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> МАКС
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyModule(mod.id)}
                            className="sci-btn-primary px-3.5 py-2 rounded-xl text-xs font-bold tabular-nums shrink-0"
                          >
                            {curMeta.symbol} {formatNumber(cost, fmt)}{' '}
                            {curMeta.shortName}
                          </button>
                        )}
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
