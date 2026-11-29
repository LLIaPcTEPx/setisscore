import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Infinity as InfinityIcon,
  LayoutGrid,
  Lock,
  Maximize2,
  Minimize2,
  Network,
  ShieldAlert,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  areRequirementsMet,
  calculateBulkPurchase,
  canAffordCosts,
  evaluateRequirement,
  getComputedCosts,
  isTreeNodeParentUnlocked,
  isTreeNodeVisible,
} from '../engine/calculations';
import {
  BuyAmountMode,
  CurrencyId,
  GameState,
  NumberFormatMode,
  TreeNodeDef,
} from '../types/game';
import { CURRENCY_META, formatNumber } from '../utils/format';
import { GameIcon } from './GameIcon';

interface UpgradeTreeCanvasProps {
  state: GameState;
  nodes: TreeNodeDef[];
  levels: Record<string, number>;
  currencies: Record<CurrencyId, number>;
  numberFormat: NumberFormatMode;
  onBuyNode: (nodeId: string, mode: BuyAmountMode) => void;
  title: string;
  subtitle: string;
  headerRight?: React.ReactNode;
}

const BRANCH_STYLES: Record<
  string,
  { ring: string; glow: string; line: string }
> = {
  center: {
    ring: 'border-cyan-400/75',
    glow: 'shadow-[0_0_24px_rgba(34,211,238,0.3)]',
    line: '#22d3ee',
  },
  click: {
    ring: 'border-sky-400/75',
    glow: 'shadow-[0_0_24px_rgba(56,189,248,0.3)]',
    line: '#38bdf8',
  },
  auto: {
    ring: 'border-indigo-400/75',
    glow: 'shadow-[0_0_24px_rgba(129,140,248,0.3)]',
    line: '#818cf8',
  },
  energy: {
    ring: 'border-cyan-300/80',
    glow: 'shadow-[0_0_26px_rgba(6,182,212,0.34)]',
    line: '#06b6d4',
  },
  prestige: {
    ring: 'border-violet-400/80',
    glow: 'shadow-[0_0_26px_rgba(168,85,247,0.36)]',
    line: '#a855f7',
  },
  rng: {
    ring: 'border-fuchsia-400/80',
    glow: 'shadow-[0_0_26px_rgba(232,121,249,0.36)]',
    line: '#e879f9',
  },
  economy: {
    ring: 'border-indigo-400/80',
    glow: 'shadow-[0_0_24px_rgba(99,102,241,0.34)]',
    line: '#6366f1',
  },
  quantum: {
    ring: 'border-teal-400/80',
    glow: 'shadow-[0_0_26px_rgba(45,212,191,0.35)]',
    line: '#2dd4bf',
  },
  cosmic: {
    ring: 'border-purple-400/85',
    glow: 'shadow-[0_0_28px_rgba(192,132,252,0.4)]',
    line: '#c084fc',
  },
  shade: {
    ring: 'border-neutral-200/80',
    glow: 'shadow-[0_0_28px_rgba(255,255,255,0.28)]',
    line: '#e5e5e5',
  },
  null: {
    ring: 'border-neutral-400/80',
    glow: 'shadow-[0_0_26px_rgba(212,212,212,0.26)]',
    line: '#a3a3a3',
  },
  oracle: {
    ring: 'border-neutral-100/85',
    glow: 'shadow-[0_0_30px_rgba(255,255,255,0.34)]',
    line: '#f5f5f5',
  },
  echo: {
    ring: 'border-neutral-300/80',
    glow: 'shadow-[0_0_26px_rgba(229,229,229,0.3)]',
    line: '#d4d4d4',
  },
};

type ListFilter = 'all' | 'affordable' | 'multicost' | 'gated';

export const UpgradeTreeCanvas: React.FC<UpgradeTreeCanvasProps> = ({
  state,
  nodes,
  levels,
  currencies,
  numberFormat,
  onBuyNode,
  title,
  subtitle,
  headerRight,
}) => {
  const nodeMap = useMemo(
    () => Object.fromEntries(nodes.map((n) => [n.id, n])),
    [nodes]
  );

  const [viewMode, setViewMode] = useState<'tree' | 'list'>('tree');
  const [buyMode, setBuyMode] = useState<BuyAmountMode>(1);
  const [listFilter, setListFilter] = useState<ListFilter>('all');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.8);
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? '');

  const canvasViewportRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef({
    dragging: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  useEffect(() => {
    const el = canvasViewportRef.current;
    if (!el || viewMode !== 'tree') return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.07 : 0.07;
      setZoom((z) =>
        Math.max(0.4, Math.min(1.45, Number((z + delta).toFixed(2))))
      );
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, [viewMode, isFullscreen]);

  const visibleNodes = useMemo(
    () => nodes.filter((n) => isTreeNodeVisible(n, levels, nodeMap)),
    [nodes, levels, nodeMap]
  );

  const filteredListNodes = useMemo(() => {
    return visibleNodes.filter((n) => {
      if (listFilter === 'all') return true;
      const lvl = levels[n.id] ?? 0;
      const isMax = lvl >= n.maxLevel;
      const parentOk = isTreeNodeParentUnlocked(n, levels);
      const reqOk = areRequirementsMet(n.requirements, state);
      if (listFilter === 'affordable') {
        return (
          parentOk &&
          reqOk &&
          !isMax &&
          canAffordCosts(n.costs, lvl, currencies)
        );
      }
      if (listFilter === 'multicost') {
        return n.costs.length > 1;
      }
      if (listFilter === 'gated') {
        return Boolean(n.requirements && n.requirements.length > 0);
      }
      return true;
    });
  }, [currencies, levels, listFilter, state, visibleNodes]);

  const selectedNode = nodeMap[selectedId] ?? nodes[0];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      (e.target as HTMLElement).closest('[data-node-card="true"]') ||
      (e.target as HTMLElement).closest('[data-canvas-ui="true"]')
    ) {
      return;
    }
    dragState.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.dragging) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    setPan({
      x: Math.max(-1650, Math.min(1650, dragState.current.originX + dx)),
      y: Math.max(-1350, Math.min(1350, dragState.current.originY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragState.current.dragging = false;
  };

  const resetCamera = () => {
    setPan({ x: 0, y: 0 });
    setZoom(0.8);
  };

  const centerOnNode = (node: TreeNodeDef) => {
    setSelectedId(node.id);
    setPan({ x: -node.x * zoom, y: -node.y * zoom });
  };

  const renderInspector = () => {
    if (!selectedNode) return null;
    const lvl = levels[selectedNode.id] ?? 0;
    const parentOk = isTreeNodeParentUnlocked(selectedNode, levels);
    const reqEvals = (selectedNode.requirements ?? []).map((r) =>
      evaluateRequirement(r, state)
    );
    const reqOk = reqEvals.every((r) => r.met);
    const fullyUnlocked = parentOk && reqOk;
    const isMax = lvl >= selectedNode.maxLevel;

    const bulk = calculateBulkPurchase(
      selectedNode.costs,
      lvl,
      selectedNode.maxLevel,
      buyMode,
      currencies
    );
    const canAfford = fullyUnlocked && !isMax && bulk.count > 0;

    return (
      <div className="sci-card rounded-2xl p-4 md:p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-indigo-400/35">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 bg-gradient-to-br from-cyan-500/20 via-indigo-500/20 to-violet-500/30 border border-indigo-400/40 text-cyan-500 dark:text-cyan-300">
            {parentOk ? (
              <GameIcon name={selectedNode.icon} className="w-6 h-6" />
            ) : (
              <Lock className="w-5 h-5 opacity-70" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-extrabold text-base">
                {parentOk ? selectedNode.name : 'Скрытый узел древа'}
              </h4>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-600 dark:text-indigo-300 tabular-nums">
                Ур. {lvl} / {selectedNode.maxLevel}
              </span>
              {selectedNode.keepOnPrestige && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-600 dark:text-emerald-300">
                  <InfinityIcon className="w-3 h-3" />
                  Сохраняется при Престиже
                </span>
              )}
              {selectedNode.badgeText && parentOk && (
                <span className="text-[11px] font-bold tracking-wide px-2 py-0.5 rounded-full bg-gradient-to-r from-cyan-500/20 to-violet-500/25 border border-violet-400/40 text-violet-700 dark:text-violet-200">
                  {selectedNode.badgeText}
                </span>
              )}
            </div>

            <p className="text-xs md:text-sm text-[var(--text-secondary)]">
              {parentOk
                ? selectedNode.description
                : 'Откройте предыдущий родительский узел хотя бы до 1 уровня, чтобы раскрыть эту технологию.'}
            </p>

            {/* Requirement Gates */}
            {parentOk && reqEvals.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {reqEvals.map((ev, i) => (
                  <span
                    key={i}
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${
                      ev.met
                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-600 dark:text-emerald-300'
                        : 'bg-amber-500/15 border-amber-400/45 text-amber-600 dark:text-amber-300'
                    }`}
                  >
                    {ev.met ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <ShieldAlert className="w-3 h-3" />
                    )}
                    <span>
                      Условие: {ev.label} ({ev.current}/{ev.target})
                    </span>
                  </span>
                ))}
              </div>
            )}

            {parentOk && (
              <div className="text-xs pt-0.5 font-semibold text-cyan-600 dark:text-cyan-300">
                Текущий эффект: {selectedNode.effectLabel(lvl)}
                {!isMax && (
                  <span className="text-violet-600 dark:text-violet-300 ml-2">
                    → Ур. {lvl + Math.max(1, bulk.count)}:{' '}
                    {selectedNode.effectLabel(lvl + Math.max(1, bulk.count))}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Multi-Currency Cost Chips & Purchase Action */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full lg:w-auto justify-end">
          {!isMax && parentOk && (
            <div className="flex flex-wrap items-center gap-1.5">
              {bulk.previewCosts.map((c) => {
                const meta = CURRENCY_META[c.currency];
                const have = currencies[c.currency] ?? 0;
                const enough = have >= c.amount;
                return (
                  <div
                    key={c.currency}
                    title={`${meta.name}: у вас ${formatNumber(
                      have,
                      numberFormat
                    )} / нужно ${formatNumber(c.amount, numberFormat)}`}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs font-mono font-bold tabular-nums flex items-center gap-1 ${
                      enough
                        ? meta.badgeBgClass
                        : 'bg-rose-500/10 border-rose-400/35 text-rose-600 dark:text-rose-300'
                    }`}
                  >
                    <span>{meta.symbol}</span>
                    <span>{formatNumber(c.amount, numberFormat)}</span>
                    <span className="text-[10px] opacity-80">
                      {meta.shortName}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {isMax ? (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-emerald-600 dark:text-emerald-300 font-bold text-sm flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              МАКСИМУМ
            </div>
          ) : !reqOk && parentOk ? (
            <div className="px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/45 text-amber-600 dark:text-amber-300 font-bold text-xs flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              Выполните условия выше
            </div>
          ) : (
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onBuyNode(selectedNode.id, buyMode)}
              className="sci-btn-primary px-5 py-2.5 rounded-xl font-extrabold text-sm tabular-nums flex items-center gap-2"
            >
              <span>
                Купить{' '}
                {bulk.count > 1 ? `×${bulk.count}` : buyMode === 1 ? '×1' : ''}
              </span>
            </button>
          )}
        </div>
      </div>
    );
  };

  const containerClass = isFullscreen
    ? 'fixed inset-0 z-50 p-4 md:p-6 flex flex-col gap-3 bg-[var(--bg-base)] overflow-y-auto'
    : 'space-y-4';

  return (
    <div className={containerClass}>
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-black tracking-tight sci-gradient-text">
            {title}
          </h2>
          <p className="text-xs md:text-sm text-[var(--text-secondary)]">
            {subtitle} • Открыто узлов: {visibleNodes.length} из {nodes.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {headerRight}

          {/* Buy Quantity Mode Selector */}
          <div className="sci-subtle rounded-xl p-1 flex items-center gap-1">
            <span className="text-[11px] font-semibold text-[var(--text-muted)] px-1.5 hidden sm:inline">
              Покупка:
            </span>
            {([1, 5, 'max'] as BuyAmountMode[]).map((m) => (
              <button
                key={String(m)}
                type="button"
                onClick={() => setBuyMode(m)}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition ${
                  buyMode === m
                    ? 'sci-btn-primary'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {m === 'max' ? 'МАКС' : `×${m}`}
              </button>
            ))}
          </div>

          {/* Tree / List View Switcher */}
          <div className="sci-subtle rounded-xl p-1 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode('tree')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                viewMode === 'tree'
                  ? 'sci-btn-primary'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              Древо
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                viewMode === 'list'
                  ? 'sci-btn-primary'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Список
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'tree' ? (
        <div
          ref={canvasViewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative w-full ${
            isFullscreen ? 'flex-1 min-h-[480px]' : 'h-[540px] md:h-[620px]'
          } rounded-3xl overflow-hidden border border-[var(--border-primary)] cursor-grab active:cursor-grabbing touch-none`}
          style={{
            backgroundColor: 'var(--bg-canvas)',
            backgroundImage: `
              radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.16) 0%, transparent 65%),
              linear-gradient(to right, rgba(99, 102, 241, 0.075) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(99, 102, 241, 0.075) 1px, transparent 1px)
            `,
            backgroundSize: '100% 100%, 40px 40px, 40px 40px',
          }}
        >
          {/* Floating Camera & Fullscreen Controls */}
          <div
            data-canvas-ui="true"
            className="absolute top-3 right-3 z-20 flex items-center gap-1.5 sci-panel rounded-2xl p-1.5 shadow-lg"
          >
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.max(0.4, Number((z - 0.12).toFixed(2))))
              }
              title="Отдалить"
              className="p-1.5 rounded-xl hover:bg-indigo-500/20 transition"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono px-1.5 tabular-nums font-bold">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Math.min(1.45, Number((z + 0.12).toFixed(2))))
              }
              title="Приблизить"
              className="p-1.5 rounded-xl hover:bg-indigo-500/20 transition"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <div className="w-px h-4 bg-indigo-400/30 mx-0.5" />
            <button
              type="button"
              onClick={resetCamera}
              title="Центрировать древо"
              className="px-2.5 py-1 rounded-xl text-xs font-bold hover:bg-indigo-500/20 flex items-center gap-1 transition"
            >
              <Compass className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-300" />
              Центр
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen((f) => !f)}
              title={
                isFullscreen ? 'Выйти из полного экрана' : 'Развернуть древо'
              }
              className="p-1.5 rounded-xl hover:bg-indigo-500/20 transition"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-violet-400" />
              ) : (
                <Maximize2 className="w-4 h-4 text-violet-400" />
              )}
            </button>
          </div>

          {/* Legend & Controls Hint */}
          <div className="absolute bottom-3 left-3 z-20 px-3.5 py-2 rounded-2xl sci-panel text-[11px] text-[var(--text-secondary)] pointer-events-none flex flex-wrap items-center gap-3">
            <span>Перетаскивай холст • Колесо мыши — масштаб</span>
            <span className="hidden sm:inline text-cyan-500 dark:text-cyan-300 font-semibold">
              • Доступна многовалютная прокачка и условия Престижа!
            </span>
          </div>

          {/* Interactive Minimap Radar */}
          <div
            data-canvas-ui="true"
            className="hidden sm:block absolute bottom-3 right-3 z-20 w-40 h-28 rounded-2xl sci-panel p-1.5 overflow-hidden shadow-lg"
            title="Мини-карта Древа (кликни по точке для быстрого перехода)"
          >
            <div className="relative w-full h-full">
              {visibleNodes.map((n) => {
                const mx = 50 + (n.x / 2800) * 100;
                const my = 50 + (n.y / 2400) * 100;
                const lvl = levels[n.id] ?? 0;
                const isMax = lvl >= n.maxLevel;
                const canBuy =
                  isTreeNodeParentUnlocked(n, levels) &&
                  areRequirementsMet(n.requirements, state) &&
                  !isMax &&
                  canAffordCosts(n.costs, lvl, currencies);

                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => centerOnNode(n)}
                    style={{
                      left: `${Math.max(5, Math.min(95, mx))}%`,
                      top: `${Math.max(6, Math.min(94, my))}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform hover:scale-150 ${
                      selectedNode?.id === n.id
                        ? 'w-2.5 h-2.5 bg-white ring-2 ring-violet-400'
                        : isMax
                        ? 'w-2 h-2 bg-emerald-400'
                        : canBuy
                        ? 'w-2.5 h-2.5 bg-cyan-400 animate-pulse'
                        : n.milestone
                        ? 'w-2 h-2 bg-fuchsia-400'
                        : 'w-1.5 h-1.5 bg-indigo-400/60'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Transformed Origin Container */}
          <div
            className="absolute left-1/2 top-1/2"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0',
            }}
          >
            {/* Subtle Sector Labels in World Space */}
            <div
              style={{ left: -680, top: -250 }}
              className="absolute pointer-events-none text-xs font-black tracking-[0.25em] uppercase text-sky-400/35 whitespace-nowrap"
            >
              ⚡ ВЕТВЬ КЛИКА И КРИТА
            </div>
            <div
              style={{ left: 420, top: -250 }}
              className="absolute pointer-events-none text-xs font-black tracking-[0.25em] uppercase text-indigo-400/35 whitespace-nowrap"
            >
              🛰️ АВТОМАТИЗАЦИЯ И СЕТЬ
            </div>
            <div
              style={{ left: -120, top: -640 }}
              className="absolute pointer-events-none text-xs font-black tracking-[0.25em] uppercase text-teal-400/35 whitespace-nowrap"
            >
              ⚛️ РЕАКТОР И НОВЫЕ ВАЛЮТЫ
            </div>
            <div
              style={{ left: -135, top: 640 }}
              className="absolute pointer-events-none text-xs font-black tracking-[0.25em] uppercase text-violet-400/40 whitespace-nowrap"
            >
              👑 СИНГУЛЯРНОСТЬ И КОСМОС
            </div>

            {/* SVG Connections */}
            <svg
              width="4400"
              height="3600"
              viewBox="-2200 -1800 4400 3600"
              className="overflow-visible pointer-events-none absolute -left-[2200px] -top-[1800px]"
            >
              {visibleNodes.map((node) =>
                node.parents.map((pid) => {
                  const parent = nodeMap[pid];
                  if (!parent || !isTreeNodeVisible(parent, levels, nodeMap)) {
                    return null;
                  }
                  const parentOk = isTreeNodeParentUnlocked(node, levels);
                  const reqOk = areRequirementsMet(node.requirements, state);
                  const unlocked = parentOk && reqOk;
                  const lvl = levels[node.id] ?? 0;
                  const isMax = lvl >= node.maxLevel;
                  const branchColor =
                    BRANCH_STYLES[node.branch]?.line ?? '#6366f1';

                  return (
                    <g key={`${pid}->${node.id}`}>
                      {unlocked && (
                        <line
                          x1={parent.x}
                          y1={parent.y}
                          x2={node.x}
                          y2={node.y}
                          stroke={branchColor}
                          strokeWidth={isMax ? 8 : 5}
                          strokeOpacity={isMax ? 0.3 : 0.16}
                        />
                      )}
                      <line
                        x1={parent.x}
                        y1={parent.y}
                        x2={node.x}
                        y2={node.y}
                        stroke={
                          unlocked
                            ? branchColor
                            : parentOk
                            ? '#f59e0b'
                            : '#64748b'
                        }
                        strokeWidth={isMax ? 3.2 : 2.2}
                        strokeOpacity={
                          unlocked ? (lvl > 0 ? 0.95 : 0.65) : 0.42
                        }
                        strokeDasharray={unlocked ? undefined : '7 6'}
                      />
                    </g>
                  );
                })
              )}
            </svg>

            {/* Tree Node Cards */}
            {visibleNodes.map((node) => {
              const lvl = levels[node.id] ?? 0;
              const parentOk = isTreeNodeParentUnlocked(node, levels);
              const reqEvals = (node.requirements ?? []).map((r) =>
                evaluateRequirement(r, state)
              );
              const reqOk = reqEvals.every((r) => r.met);
              const unlocked = parentOk && reqOk;
              const isMax = lvl >= node.maxLevel;

              const stepCosts = getComputedCosts(node.costs, lvl);
              const canAfford =
                unlocked && !isMax && canAffordCosts(node.costs, lvl, currencies);

              // Average progress across all required currencies
              const progressPct = isMax
                ? 100
                : unlocked
                ? stepCosts.reduce((acc, sc) => {
                    const ratio = Math.min(
                      1,
                      (currencies[sc.currency] ?? 0) / Math.max(1, sc.amount)
                    );
                    return acc + ratio;
                  }, 0) *
                  (100 / Math.max(1, stepCosts.length))
                : 0;

              const bStyle = BRANCH_STYLES[node.branch] ?? BRANCH_STYLES.center;
              const isSelected = selectedNode?.id === node.id;
              const firstUnmetReq = reqEvals.find((r) => !r.met);

              return (
                <button
                  key={node.id}
                  type="button"
                  data-node-card="true"
                  onMouseEnter={() => setSelectedId(node.id)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(node.id);
                    if (canAfford) {
                      onBuyNode(node.id, buyMode);
                    }
                  }}
                  style={{
                    left: node.x - 94,
                    top: node.y - 56,
                    width: 188,
                    height: 112,
                  }}
                  className={`absolute rounded-2xl p-2.5 text-left transition-all duration-150 flex flex-col justify-between overflow-hidden sci-card ${
                    !parentOk
                      ? 'opacity-50 border-slate-500/30 grayscale'
                      : !reqOk
                      ? 'border-amber-400/55 opacity-90'
                      : isMax
                      ? 'border-emerald-400/80 shadow-[0_0_24px_rgba(16,185,129,0.28)]'
                      : canAfford
                      ? `${bStyle.ring} ${bStyle.glow} hover:scale-[1.04] ring-2 ring-cyan-400/45`
                      : 'border-[var(--border-primary)] hover:border-indigo-400/60'
                  } ${isSelected ? 'ring-2 ring-violet-400/80' : ''}`}
                >
                  {/* Top-Right Ribbon */}
                  {parentOk && (node.milestone || node.badgeText) && (
                    <span
                      className={`absolute top-0 right-0 px-2 py-0.5 text-[8.5px] font-extrabold tracking-wider rounded-bl-lg text-white ${
                        node.keepOnPrestige
                          ? 'bg-gradient-to-r from-emerald-500 via-cyan-500 to-violet-600'
                          : 'bg-gradient-to-r from-cyan-500 to-violet-600'
                      }`}
                    >
                      {node.badgeText ?? 'ВЕХА'}
                    </span>
                  )}

                  <div className="flex items-center gap-2 pr-1">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isMax
                          ? 'bg-emerald-500/20 text-emerald-500 dark:text-emerald-300'
                          : !reqOk && parentOk
                          ? 'bg-amber-500/20 text-amber-500 dark:text-amber-300'
                          : canAfford
                          ? 'bg-gradient-to-br from-cyan-500/25 to-violet-500/30 text-cyan-500 dark:text-cyan-300'
                          : 'bg-indigo-500/15 text-[var(--text-secondary)]'
                      }`}
                    >
                      {parentOk ? (
                        <GameIcon name={node.icon} className="w-4 h-4" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11.5px] font-extrabold leading-tight line-clamp-2">
                        {parentOk ? node.name : '???'}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Cost / Gate Row */}
                  <div className="space-y-1">
                    {!parentOk ? (
                      <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                        <span>Закрыто</span>
                        <span>0/{node.maxLevel}</span>
                      </div>
                    ) : !reqOk && firstUnmetReq ? (
                      <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                        <span className="truncate">
                          🔒 {firstUnmetReq.label}
                        </span>
                        <span className="font-mono shrink-0">
                          {firstUnmetReq.current}/{firstUnmetReq.target}
                        </span>
                      </div>
                    ) : isMax ? (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono text-[var(--text-secondary)]">
                          {lvl}/{node.maxLevel}
                        </span>
                        <span className="font-extrabold text-emerald-500 dark:text-emerald-300">
                          МАКС
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-1 text-[10.5px]">
                        <span className="font-mono text-[var(--text-muted)] shrink-0 tabular-nums">
                          {lvl}/{node.maxLevel}
                        </span>
                        <div className="flex flex-wrap items-center justify-end gap-1 min-w-0">
                          {stepCosts.map((sc) => {
                            const cMeta = CURRENCY_META[sc.currency];
                            const has = (currencies[sc.currency] ?? 0) >= sc.amount;
                            return (
                              <span
                                key={sc.currency}
                                className={`font-mono font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                                  has
                                    ? `${cMeta.colorClass} bg-indigo-500/10`
                                    : 'text-rose-500/85 dark:text-rose-300/80 bg-rose-500/10'
                                }`}
                              >
                                {cMeta.symbol}
                                {formatNumber(sc.amount, numberFormat)}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bottom Affordability Progress Bar */}
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-500/15">
                    <div
                      className={`h-full transition-all duration-200 ${
                        isMax
                          ? 'bg-emerald-400'
                          : !reqOk && parentOk
                          ? 'bg-amber-400/70'
                          : canAfford
                          ? 'bg-gradient-to-r from-cyan-400 to-violet-500'
                          : 'bg-indigo-400/50'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Accessible Filtered List View */
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'Все открытые' },
                { id: 'affordable', label: 'Доступные к покупке' },
                { id: 'multicost', label: 'Многовалютные (2–3 цены)' },
                { id: 'gated', label: 'С особыми условиями' },
              ] as { id: ListFilter; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setListFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  listFilter === f.id
                    ? 'sci-btn-primary'
                    : 'sci-subtle text-[var(--text-secondary)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredListNodes.map((node) => {
              const lvl = levels[node.id] ?? 0;
              const parentOk = isTreeNodeParentUnlocked(node, levels);
              const reqOk = areRequirementsMet(node.requirements, state);
              const unlocked = parentOk && reqOk;
              const isMax = lvl >= node.maxLevel;
              const stepCosts = getComputedCosts(node.costs, lvl);
              const canAfford =
                unlocked && !isMax && canAffordCosts(node.costs, lvl, currencies);

              return (
                <div
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  className={`sci-card rounded-2xl p-3.5 flex flex-col justify-between gap-3 cursor-pointer transition ${
                    !parentOk ? 'opacity-55' : ''
                  } ${
                    selectedNode?.id === node.id
                      ? 'ring-2 ring-violet-400/70'
                      : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/25 flex items-center justify-center text-cyan-500 dark:text-cyan-300 shrink-0">
                        {parentOk ? (
                          <GameIcon name={node.icon} className="w-4 h-4" />
                        ) : (
                          <Lock className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-sm">
                          {parentOk ? node.name : '???'}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          Ур. {lvl} / {node.maxLevel}
                        </div>
                      </div>
                    </div>
                    {node.badgeText && parentOk && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-600 dark:text-violet-300">
                        {node.badgeText}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                    {parentOk
                      ? node.description
                      : 'Требуется открыть родительскую прокачку.'}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-primary)]">
                    <div className="flex flex-wrap gap-1">
                      {!isMax &&
                        parentOk &&
                        stepCosts.map((sc) => {
                          const cMeta = CURRENCY_META[sc.currency];
                          return (
                            <span
                              key={sc.currency}
                              className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-lg border ${cMeta.badgeBgClass}`}
                            >
                              {cMeta.symbol}{' '}
                              {formatNumber(sc.amount, numberFormat)}
                            </span>
                          );
                        })}
                    </div>

                    {isMax ? (
                      <span className="text-xs font-bold text-emerald-500">
                        МАКС
                      </span>
                    ) : !reqOk && parentOk ? (
                      <span className="text-[11px] font-bold text-amber-500">
                        🔒 Условие
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={(e) => {
                          e.stopPropagation();
                          onBuyNode(node.id, buyMode);
                        }}
                        className="sci-btn-primary px-3 py-1.5 rounded-xl text-xs font-bold"
                      >
                        Купить
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Inspector Details Bar */}
      {renderInspector()}
    </div>
  );
};
