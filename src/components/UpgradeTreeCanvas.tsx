import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Compass,
  LayoutGrid,
  Lock,
  Network,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  getTreeNodeCost,
  isTreeNodeUnlocked,
  isTreeNodeVisible,
} from '../engine/calculations';
import { CurrencyId, NumberFormatMode, TreeNodeDef } from '../types/game';
import { CURRENCY_META, formatNumber } from '../utils/format';
import { GameIcon } from './GameIcon';

interface UpgradeTreeCanvasProps {
  nodes: TreeNodeDef[];
  levels: Record<string, number>;
  currencies: Record<CurrencyId, number>;
  numberFormat: NumberFormatMode;
  onBuyNode: (nodeId: string, buyMax?: boolean) => void;
  title: string;
  subtitle: string;
  headerRight?: React.ReactNode;
}

const BRANCH_STYLES: Record<
  string,
  { ring: string; glow: string; line: string }
> = {
  center: {
    ring: 'border-cyan-400/70',
    glow: 'shadow-[0_0_22px_rgba(34,211,238,0.28)]',
    line: '#22d3ee',
  },
  click: {
    ring: 'border-sky-400/70',
    glow: 'shadow-[0_0_22px_rgba(56,189,248,0.28)]',
    line: '#38bdf8',
  },
  auto: {
    ring: 'border-indigo-400/70',
    glow: 'shadow-[0_0_22px_rgba(129,140,248,0.28)]',
    line: '#818cf8',
  },
  energy: {
    ring: 'border-cyan-300/80',
    glow: 'shadow-[0_0_24px_rgba(6,182,212,0.32)]',
    line: '#06b6d4',
  },
  prestige: {
    ring: 'border-violet-400/80',
    glow: 'shadow-[0_0_26px_rgba(168,85,247,0.34)]',
    line: '#a855f7',
  },
  rng: {
    ring: 'border-fuchsia-400/80',
    glow: 'shadow-[0_0_26px_rgba(232,121,249,0.35)]',
    line: '#e879f9',
  },
  economy: {
    ring: 'border-indigo-400/80',
    glow: 'shadow-[0_0_24px_rgba(99,102,241,0.32)]',
    line: '#6366f1',
  },
};

export const UpgradeTreeCanvas: React.FC<UpgradeTreeCanvasProps> = ({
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
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.88);
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? '');
  const canvasViewportRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });

  React.useEffect(() => {
    const el = canvasViewportRef.current;
    if (!el || viewMode !== 'tree') return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.08 : 0.08;
      setZoom((z) => Math.max(0.5, Math.min(1.4, Number((z + delta).toFixed(2)))));
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, [viewMode]);

  const visibleNodes = useMemo(
    () => nodes.filter((n) => isTreeNodeVisible(n, levels, nodeMap)),
    [nodes, levels, nodeMap]
  );

  const selectedNode = nodeMap[selectedId] ?? nodes[0];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-node-card="true"]')) {
      return;
    }
    dragState.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.dragging) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragState.current.moved = true;
    }
    setPan({
      x: Math.max(-1100, Math.min(1100, dragState.current.originX + dx)),
      y: Math.max(-850, Math.min(850, dragState.current.originY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragState.current.dragging = false;
  };

  const resetCamera = () => {
    setPan({ x: 0, y: 0 });
    setZoom(0.88);
  };

  const renderInspector = () => {
    if (!selectedNode) return null;
    const lvl = levels[selectedNode.id] ?? 0;
    const unlocked = isTreeNodeUnlocked(selectedNode, levels);
    const isMax = lvl >= selectedNode.maxLevel;
    const cost = getTreeNodeCost(selectedNode, lvl);
    const curAmount = currencies[selectedNode.currency] ?? 0;
    const canAfford = unlocked && !isMax && curAmount >= cost;
    const curMeta = CURRENCY_META[selectedNode.currency];

    return (
      <div className="sci-card rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-gradient-to-br from-cyan-500/20 via-indigo-500/20 to-violet-500/25 border border-indigo-400/40 text-cyan-500 dark:text-cyan-300">
            {unlocked ? (
              <GameIcon name={selectedNode.icon} className="w-6 h-6" />
            ) : (
              <Lock className="w-5 h-5 opacity-70" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-bold text-base truncate">
                {unlocked ? selectedNode.name : 'Заблокированный узел'}
              </h4>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-600 dark:text-indigo-300">
                Ур. {lvl} / {selectedNode.maxLevel}
              </span>
              {selectedNode.badgeText && (
                <span className="text-[11px] font-bold tracking-wide px-2 py-0.5 rounded-full bg-gradient-to-r from-cyan-500/20 to-violet-500/25 border border-violet-400/40 text-violet-700 dark:text-violet-200">
                  {selectedNode.badgeText}
                </span>
              )}
            </div>
            <p className="text-sm mt-1 text-[var(--text-secondary)]">
              {unlocked
                ? selectedNode.description
                : 'Прокачайте предыдущий родительский узел хотя бы до 1 уровня, чтобы открыть эту ветку.'}
            </p>
            {unlocked && (
              <div className="text-xs mt-1.5 font-medium text-cyan-600 dark:text-cyan-300">
                Текущий бонус: {selectedNode.effectLabel(lvl)}
                {!isMax && (
                  <span className="text-violet-600 dark:text-violet-300 ml-2">
                    → След.: {selectedNode.effectLabel(lvl + 1)}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 w-full md:w-auto justify-end">
          {isMax ? (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-600 dark:text-emerald-300 font-semibold text-sm flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              МАКСИМУМ
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => onBuyNode(selectedNode.id, false)}
                className="sci-btn-primary px-4 py-2.5 rounded-xl font-semibold text-sm tabular-nums flex items-center gap-2"
              >
                <span>Купить</span>
                <span className="px-2 py-0.5 rounded-lg bg-black/20 text-xs font-mono">
                  {curMeta.symbol} {formatNumber(cost, numberFormat)}{' '}
                  {curMeta.shortName}
                </span>
              </button>
              {selectedNode.maxLevel > 1 && (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyNode(selectedNode.id, true)}
                  className="px-3.5 py-2.5 rounded-xl font-semibold text-xs border border-indigo-400/40 bg-indigo-500/15 hover:bg-indigo-500/25 disabled:opacity-40 disabled:cursor-not-allowed text-indigo-700 dark:text-indigo-200 transition"
                >
                  МАКС
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-extrabold tracking-tight sci-gradient-text">
            {title}
          </h2>
          <p className="text-xs md:text-sm text-[var(--text-secondary)]">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {headerRight}
          <div className="sci-subtle rounded-xl p-1 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode('tree')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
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
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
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
          className="relative w-full h-[500px] md:h-[560px] rounded-2xl overflow-hidden border border-[var(--border-primary)] cursor-grab active:cursor-grabbing touch-none"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            backgroundImage: `
              radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.14) 0%, transparent 65%),
              linear-gradient(to right, rgba(99, 102, 241, 0.08) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(99, 102, 241, 0.08) 1px, transparent 1px)
            `,
            backgroundSize: '100% 100%, 36px 36px, 36px 36px',
          }}
        >
          {/* Floating Canvas Controls */}
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5 sci-panel rounded-xl p-1.5 shadow-lg">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.12).toFixed(2))))}
              title="Отдалить"
              className="p-1.5 rounded-lg hover:bg-indigo-500/20 transition"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono px-1.5 tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.12).toFixed(2))))}
              title="Приблизить"
              className="p-1.5 rounded-lg hover:bg-indigo-500/20 transition"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <div className="w-px h-4 bg-indigo-400/30 mx-0.5" />
            <button
              type="button"
              onClick={resetCamera}
              title="Центрировать древо"
              className="px-2.5 py-1 rounded-lg text-xs font-semibold hover:bg-indigo-500/20 flex items-center gap-1 transition"
            >
              <Compass className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-300" />
              Центр
            </button>
          </div>

          {/* Hint badge */}
          <div className="absolute bottom-3 left-3 z-20 px-3 py-1.5 rounded-xl sci-panel text-[11px] text-[var(--text-secondary)] pointer-events-none">
            Перетаскивай холст мышью • Клик по доступному узлу — быстрая покупка
          </div>

          {/* Transformed Origin Container at Center */}
          <div
            className="absolute left-1/2 top-1/2"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0',
            }}
          >
            {/* SVG Connections */}
            <svg
              width="3200"
              height="2600"
              viewBox="-1600 -1300 3200 2600"
              className="overflow-visible pointer-events-none absolute -left-[1600px] -top-[1300px]"
            >
              {visibleNodes.map((node) =>
                node.parents.map((pid) => {
                  const parent = nodeMap[pid];
                  if (!parent || !isTreeNodeVisible(parent, levels, nodeMap)) {
                    return null;
                  }
                  const unlocked = isTreeNodeUnlocked(node, levels);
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
                          strokeWidth={isMax ? 7 : 5}
                          strokeOpacity={isMax ? 0.28 : 0.16}
                        />
                      )}
                      <line
                        x1={parent.x}
                        y1={parent.y}
                        x2={node.x}
                        y2={node.y}
                        stroke={unlocked ? branchColor : '#64748b'}
                        strokeWidth={isMax ? 3 : 2.2}
                        strokeOpacity={unlocked ? (lvl > 0 ? 0.95 : 0.6) : 0.35}
                        strokeDasharray={unlocked ? undefined : '6 6'}
                      />
                    </g>
                  );
                })
              )}
            </svg>

            {/* Tree Node Cards */}
            {visibleNodes.map((node) => {
              const lvl = levels[node.id] ?? 0;
              const unlocked = isTreeNodeUnlocked(node, levels);
              const isMax = lvl >= node.maxLevel;
              const cost = getTreeNodeCost(node, lvl);
              const curAmount = currencies[node.currency] ?? 0;
              const canAfford = unlocked && !isMax && curAmount >= cost;
              const progressPct = isMax
                ? 100
                : unlocked
                ? Math.min(100, (curAmount / Math.max(1, cost)) * 100)
                : 0;
              const curMeta = CURRENCY_META[node.currency];
              const bStyle = BRANCH_STYLES[node.branch] ?? BRANCH_STYLES.center;
              const isSelected = selectedNode?.id === node.id;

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
                      onBuyNode(node.id, false);
                    }
                  }}
                  style={{
                    left: node.x - 86,
                    top: node.y - 50,
                    width: 172,
                    height: 100,
                  }}
                  className={`absolute rounded-2xl p-2.5 text-left transition-all duration-150 flex flex-col justify-between overflow-hidden sci-card ${
                    !unlocked
                      ? 'opacity-55 border-slate-500/30 grayscale'
                      : isMax
                      ? 'border-emerald-400/75 shadow-[0_0_22px_rgba(16,185,129,0.28)]'
                      : canAfford
                      ? `${bStyle.ring} ${bStyle.glow} hover:scale-[1.04] ring-2 ring-cyan-400/40`
                      : 'border-[var(--border-primary)] hover:border-indigo-400/55'
                  } ${isSelected ? 'ring-2 ring-violet-400/75' : ''}`}
                >
                  {/* Milestone Ribbon */}
                  {node.milestone && unlocked && (
                    <span className="absolute top-0 right-0 px-2 py-0.5 text-[9px] font-extrabold tracking-wider rounded-bl-lg bg-gradient-to-r from-cyan-500 to-violet-600 text-white">
                      {node.badgeText ?? 'ВЕХА'}
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isMax
                          ? 'bg-emerald-500/20 text-emerald-500 dark:text-emerald-300'
                          : canAfford
                          ? 'bg-gradient-to-br from-cyan-500/25 to-violet-500/30 text-cyan-500 dark:text-cyan-300'
                          : 'bg-indigo-500/15 text-[var(--text-secondary)]'
                      }`}
                    >
                      {unlocked ? (
                        <GameIcon name={node.icon} className="w-4 h-4" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold leading-tight line-clamp-2">
                        {unlocked ? node.name : '???'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1 text-[11px] mt-1">
                    <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                      {lvl}/{node.maxLevel}
                    </span>
                    {!unlocked ? (
                      <span className="text-[10px] text-[var(--text-muted)]">
                        Закрыто
                      </span>
                    ) : isMax ? (
                      <span className="font-bold text-emerald-500 dark:text-emerald-300">
                        МАКС
                      </span>
                    ) : (
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          canAfford
                            ? curMeta.colorClass
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {curMeta.symbol} {formatNumber(cost, numberFormat)}
                      </span>
                    )}
                  </div>

                  {/* Progress strip at bottom */}
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-500/15">
                    <div
                      className={`h-full transition-all duration-200 ${
                        isMax
                          ? 'bg-emerald-400'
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
        /* Accessible Compact Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleNodes.map((node) => {
            const lvl = levels[node.id] ?? 0;
            const unlocked = isTreeNodeUnlocked(node, levels);
            const isMax = lvl >= node.maxLevel;
            const cost = getTreeNodeCost(node, lvl);
            const curAmount = currencies[node.currency] ?? 0;
            const canAfford = unlocked && !isMax && curAmount >= cost;
            const curMeta = CURRENCY_META[node.currency];

            return (
              <div
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                className={`sci-card rounded-2xl p-3.5 flex flex-col justify-between gap-3 cursor-pointer transition ${
                  !unlocked ? 'opacity-60' : ''
                } ${selectedNode?.id === node.id ? 'ring-2 ring-violet-400/60' : ''}`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/25 flex items-center justify-center text-cyan-500 dark:text-cyan-300 shrink-0">
                      {unlocked ? (
                        <GameIcon name={node.icon} className="w-4 h-4" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-sm">
                        {unlocked ? node.name : 'Заблокировано'}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        Уровень: {lvl} / {node.maxLevel}
                      </div>
                    </div>
                  </div>
                  {node.badgeText && unlocked && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-600 dark:text-violet-300">
                      {node.badgeText}
                    </span>
                  )}
                </div>

                <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                  {unlocked
                    ? node.description
                    : 'Требуется открыть предыдущую прокачку в древе.'}
                </p>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-primary)]">
                  <span className="text-[11px] font-medium text-cyan-600 dark:text-cyan-300 truncate">
                    {unlocked ? node.effectLabel(lvl) : '—'}
                  </span>
                  {isMax ? (
                    <span className="text-xs font-bold text-emerald-500 dark:text-emerald-300">
                      МАКС
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={(e) => {
                        e.stopPropagation();
                        onBuyNode(node.id, false);
                      }}
                      className="sci-btn-primary px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums shrink-0"
                    >
                      {curMeta.symbol} {formatNumber(cost, numberFormat)}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Inspector Details Bar */}
      {renderInspector()}
    </div>
  );
};
