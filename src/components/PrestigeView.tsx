import React, { useState } from 'react';
import {
  AlertTriangle,
  Crown,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PRESTIGE_TREE_NODES } from '../data/prestigeUpgrades';
import { DerivedStats } from '../engine/calculations';
import { BuyAmountMode, GameState } from '../types/game';
import { formatNumber } from '../utils/format';
import { UpgradeTreeCanvas } from './UpgradeTreeCanvas';

interface PrestigeViewProps {
  state: GameState;
  derived: DerivedStats;
  onPerformPrestige: () => void;
  onBuyPrestigeNode: (nodeId: string, mode: BuyAmountMode) => void;
}

export const PrestigeView: React.FC<PrestigeViewProps> = ({
  state,
  derived,
  onPerformPrestige,
  onBuyPrestigeNode,
}) => {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const fmt = state.settings.numberFormat;

  const canPrestige = derived.pendingPrestigeShards > 0;
  const progressToNext = Math.min(
    100,
    (state.currencies.points / Math.max(1, derived.nextPrestigeShardAtPoints)) *
      100
  );

  const handleTrigger = () => {
    if (!canPrestige) return;
    if (state.settings.confirmPrestige) {
      setConfirmOpen(true);
    } else {
      onPerformPrestige();
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Prestige Altar Banner */}
      <div className="sci-card rounded-3xl p-5 md:p-7 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-violet-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-64 h-64 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-violet-500/20 border border-violet-400/40 text-violet-700 dark:text-violet-200">
              <Crown className="w-3.5 h-3.5" />
              СИНГУЛЯРНОСТЬ ПРЕСТИЖА (ДОСТУПНА НАВСЕГДА)
            </div>
            <h2 className="text-2xl md:text-3xl font-black sci-gradient-text">
              Конвертация Поинтов в Осколки Престижа
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Престиж обнуляет текущие Поинты и обычные узлы основного Древа,
              превращая мощь в <strong>Осколки Престижа (✦ PS)</strong>. Сам Престиж,
              его прокачки, <strong>Вечные Гибриды</strong>, система{' '}
              <strong>RNG Аур</strong> и высшие валюты сохраняются навсегда!
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl sci-subtle font-bold">
                <ShieldCheck className="w-4 h-4 text-cyan-500 dark:text-cyan-300" />
                Множитель Осколков: ×{derived.prestigeShardMult.toFixed(2)}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl sci-subtle font-bold">
                <Sparkles className="w-4 h-4 text-violet-500 dark:text-violet-300" />
                Выполнено Престижей: {state.stats.totalPrestiges}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 sci-subtle rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Награда при сбросе сейчас:
                </div>
                <div className="text-2xl md:text-3xl font-black text-violet-600 dark:text-violet-300 tabular-nums mt-0.5">
                  +{formatNumber(derived.pendingPrestigeShards, fmt)} ✦ PS
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-[var(--text-secondary)]">
                  В наличии:
                </div>
                <div className="text-lg font-bold tabular-nums">
                  {formatNumber(state.currencies.prestigeShards, fmt)} ✦
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mb-1">
                <span>
                  {canPrestige
                    ? 'До следующего +1 Осколка Престижа:'
                    : 'Нужно минимум 40 000 Поинтов для Престижа:'}
                </span>
                <span className="font-mono tabular-nums">
                  {formatNumber(state.currencies.points, fmt)} /{' '}
                  {formatNumber(derived.nextPrestigeShardAtPoints, fmt)} PT
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-violet-500/15 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-violet-500 transition-all duration-200"
                  style={{ width: `${progressToNext}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              disabled={!canPrestige}
              onClick={handleTrigger}
              className="w-full py-3.5 px-5 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 transition text-white disabled:opacity-45 disabled:cursor-not-allowed bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:brightness-110 shadow-[0_8px_26px_-4px_rgba(139,92,246,0.65)]"
            >
              <RefreshCw className="w-4 h-4" />
              {canPrestige
                ? `Совершить Престиж (+${formatNumber(
                    derived.pendingPrestigeShards,
                    fmt
                  )} PS)`
                : 'Накопите 40 000 Поинтов для конвертации'}
            </button>
          </div>
        </div>
      </div>

      {/* Prestige Upgrade Tree */}
      <UpgradeTreeCanvas
        state={state}
        nodes={PRESTIGE_TREE_NODES}
        levels={state.prestigeTree}
        currencies={state.currencies}
        numberFormat={fmt}
        onBuyNode={onBuyPrestigeNode}
        title="Древо Прокачек Престижа"
        subtitle="Вечные улучшения, разблокировка RNG Аур, Эссенции Аур, Звёздной Кузницы и Ядер Пустоты"
      />

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
          <div className="sci-card rounded-3xl max-w-md w-full p-6 space-y-4 border-violet-400/50">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-violet-500/20 flex items-center justify-center text-violet-400">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg">
                  Подтверждение Престижа
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Переход на новый цикл Сингулярности (Престиж #
                  {state.stats.totalPrestiges + 1})
                </p>
              </div>
            </div>

            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Вы получите{' '}
              <strong className="text-violet-500 dark:text-violet-300">
                +{formatNumber(derived.pendingPrestigeShards, fmt)} ✦ Осколков
                Престижа
              </strong>
              . Многие особые прокачки требуют определённого числа выполненных
              Престижей!
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold sci-subtle hover:opacity-85 transition"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  onPerformPrestige();
                }}
                className="sci-btn-primary px-5 py-2.5 rounded-xl text-sm font-bold"
              >
                Подтвердить Престиж
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
