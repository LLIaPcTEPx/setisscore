import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Clover,
  Dices,
  FastForward,
  History,
  Repeat,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  AURAS,
  AURA_MAP,
  AURA_TIER_META,
  rollWeightedAura,
} from '../data/auras';
import {
  DerivedStats,
  getAuraEssenceYield,
  shouldAutoSkipAura,
} from '../engine/calculations';
import { AuraDef, GameState, TabId } from '../types/game';
import { formatNumber, formatRarity } from '../utils/format';
import { AuraCoreCanvas } from './AuraCoreCanvas';

interface RngViewProps {
  state: GameState;
  derived: DerivedStats;
  onRollLanded: (aura: AuraDef, autoSkipped: boolean) => void;
  onDecisionEquip: () => void;
  onDecisionSkip: () => void;
  onToggleAutoRoll: () => void;
  onToggleFastRoll: () => void;
  onToggleAuraRule: (auraId: string) => void;
  onOpenRngSettings: () => void;
  onNavigate: (tab: TabId) => void;
}

const CARD_WIDTH = 148;
const CARD_GAP = 10;
const CARD_STEP = CARD_WIDTH + CARD_GAP;
const WINNER_INDEX = 26;
const TOTAL_STRIP_CARDS = 34;

export const RngView: React.FC<RngViewProps> = ({
  state,
  derived,
  onRollLanded,
  onDecisionEquip,
  onDecisionSkip,
  onToggleAutoRoll,
  onToggleFastRoll,
  onToggleAuraRule,
  onOpenRngSettings,
}) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [stripCards, setStripCards] = useState<AuraDef[]>(() =>
    Array.from({ length: 12 }, (_, i) => AURAS[i % Math.min(6, AURAS.length)])
  );
  const [stripOffsetPx, setStripOffsetPx] = useState(0);
  const [lastAutoSkippedMsg, setLastAutoSkippedMsg] = useState<string | null>(null);
  const [cooldownLeftMs, setCooldownLeftMs] = useState(0);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<number>(0);
  const stateRef = useRef(state);
  const derivedRef = useRef(derived);
  stateRef.current = state;
  derivedRef.current = derived;

  const pendingAura = state.pendingAuraId
    ? AURA_MAP[state.pendingAuraId] ?? null
    : null;
  const equippedAura = derived.equippedAura;
  const autoRollUnlocked = (state.prestigeTree['p_auto_roll'] ?? 0) >= 1;
  const multiRollUnlocked = (state.prestigeTree['p_multi_roll'] ?? 0) >= 1;
  const essenceUnlocked =
    state.unlocked.auraEssence ||
    (state.prestigeTree['p_essence_extractor'] ?? 0) >= 1;
  const fmt = state.settings.numberFormat;

  // Cooldown countdown ticker
  useEffect(() => {
    if (cooldownLeftMs <= 0) return;
    const id = window.setInterval(() => {
      setCooldownLeftMs((prev) => Math.max(0, prev - 60));
    }, 60);
    return () => clearInterval(id);
  }, [cooldownLeftMs]);

  const startSpin = () => {
    const curState = stateRef.current;
    const curDerived = derivedRef.current;
    if (isSpinning || curState.pendingAuraId || cooldownLeftMs > 0) return;

    soundEngine.unlockAudio();

    // Roll winner (supports 1x, 2x, or 3x multi-roll keeping best rarity!)
    let winner = rollWeightedAura(curDerived.rngLuck);
    for (let r = 1; r < curDerived.rngRollsPerSpin; r++) {
      const candidate = rollWeightedAura(curDerived.rngLuck);
      if (candidate.rarity > winner.rarity) {
        winner = candidate;
      }
    }

    // Generate decoy strip cards for authentic roulette animation
    const cards: AuraDef[] = [];
    for (let i = 0; i < TOTAL_STRIP_CARDS; i++) {
      if (i === WINNER_INDEX) {
        cards.push(winner);
      } else {
        // Visually weighted decoy
        cards.push(rollWeightedAura(Math.max(1, curDerived.rngLuck * 0.9)));
      }
    }

    setStripCards(cards);
    setStripOffsetPx(0);
    setIsSpinning(true);
    setLastAutoSkippedMsg(null);

    const viewportWidth = viewportRef.current?.clientWidth ?? 640;
    const jitterWithinCard = (Math.random() - 0.5) * (CARD_WIDTH * 0.42);
    const targetOffset =
      WINNER_INDEX * CARD_STEP +
      CARD_WIDTH / 2 -
      viewportWidth / 2 +
      jitterWithinCard;

    const duration = curDerived.rngSpinDurationMs;
    const startTime = performance.now();
    let lastTickIndex = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Smooth quintic ease-out
      const eased = 1 - Math.pow(1 - t, 4);
      const currentPx = eased * targetOffset;
      setStripOffsetPx(currentPx);

      const centerIndex = Math.floor(
        (currentPx + viewportWidth / 2) / CARD_STEP
      );
      if (centerIndex > lastTickIndex) {
        lastTickIndex = centerIndex;
        soundEngine.playRngTick(t);
      }

      if (t < 1) {
        animRef.current = requestAnimationFrame(step);
      } else {
        setIsSpinning(false);
        const latestState = stateRef.current;
        const latestDerived = derivedRef.current;
        const autoSkip = shouldAutoSkipAura(winner, latestState);

        if (autoSkip) {
          const ess = essenceUnlocked
            ? getAuraEssenceYield(winner, latestDerived.essenceGainMult)
            : 0;
          setLastAutoSkippedMsg(
            `Авто-скип: ${winner.name} (${formatRarity(winner.rarity)})${
              ess > 0 ? ` • +${ess} ✧ Эссенции` : ''
            }`
          );
          setCooldownLeftMs(Math.round(latestDerived.rngCooldownMs * 0.55));
        } else {
          soundEngine.playAuraReveal(winner.rarity);
          setCooldownLeftMs(latestDerived.rngCooldownMs);
        }

        onRollLanded(winner, autoSkip);
      }
    };

    animRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  // Auto-Roll trigger effect
  useEffect(() => {
    if (
      !autoRollUnlocked ||
      !state.autoRollActive ||
      isSpinning ||
      Boolean(state.pendingAuraId) ||
      cooldownLeftMs > 0
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      startSpin();
    }, 120);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    autoRollUnlocked,
    state.autoRollActive,
    isSpinning,
    state.pendingAuraId,
    cooldownLeftMs,
  ]);

  return (
    <div className="space-y-6">
      {/* Top RNG Roulette Arena */}
      <div className="sci-card rounded-3xl p-5 md:p-7 space-y-5 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-fuchsia-500/15 border border-fuchsia-400/40 text-fuchsia-700 dark:text-fuchsia-200 mb-1.5">
              <Dices className="w-3.5 h-3.5" />
              КОСМИЧЕСКАЯ РУЛЕТКА СПОСОБНОСТЕЙ И АУР
            </div>
            <h2 className="text-2xl font-black sci-gradient-text">
              Испытай Удачу Ядра Setiss
            </h2>
          </div>

          {/* RNG Live Stats & Filter Shortcut */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3.5 py-2 rounded-xl sci-subtle text-xs font-semibold flex items-center gap-1.5">
              <Clover className="w-4 h-4 text-emerald-500 dark:text-emerald-300" />
              <span>Удача:</span>
              <span className="font-mono font-bold text-cyan-600 dark:text-cyan-300 tabular-nums">
                ×{derived.rngLuck.toFixed(2)}
              </span>
            </div>

            {derived.rngRollsPerSpin > 1 && (
              <div className="px-3 py-2 rounded-xl bg-violet-500/15 border border-violet-400/35 text-xs font-bold text-violet-600 dark:text-violet-300">
                {derived.rngRollsPerSpin}× Бросок активен
              </div>
            )}

            <button
              type="button"
              onClick={onOpenRngSettings}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border border-indigo-400/40 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-200 flex items-center gap-1.5 transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Фильтр Авто-скипа RNG
            </button>
          </div>
        </div>

        {/* Horizontal Roulette Viewport */}
        <div
          ref={viewportRef}
          className="relative w-full h-40 rounded-2xl overflow-hidden border-2 border-indigo-400/35 flex items-center"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          {/* Side edge vignettes */}
          <div
            className="absolute inset-y-0 left-0 w-20 z-10 pointer-events-none"
            style={{
              background:
                'linear-gradient(to right, var(--bg-canvas), transparent)',
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-20 z-10 pointer-events-none"
            style={{
              background:
                'linear-gradient(to left, var(--bg-canvas), transparent)',
            }}
          />

          {/* Center Pointer Needle */}
          <div className="absolute left-1/2 top-0 bottom-0 -translate-x-1/2 z-20 flex flex-col items-center justify-between pointer-events-none">
            <div className="w-4 h-3 bg-cyan-400 rounded-b-full shadow-[0_0_12px_#22d3ee]" />
            <div className="w-0.5 flex-1 bg-gradient-to-b from-cyan-400 via-white to-violet-400 opacity-85" />
            <div className="w-4 h-3 bg-violet-400 rounded-t-full shadow-[0_0_12px_#a855f7]" />
          </div>

          {/* Sliding Strip of Aura Cards */}
          <div
            className="flex items-center pl-4 will-change-transform"
            style={{
              gap: `${CARD_GAP}px`,
              transform: `translate3d(${-stripOffsetPx}px, 0, 0)`,
            }}
          >
            {stripCards.map((card, idx) => {
              const tierMeta = AURA_TIER_META[card.tier];
              return (
                <div
                  key={`${card.id}-${idx}`}
                  style={{
                    width: CARD_WIDTH,
                    height: 124,
                    borderColor: `${card.primaryColor}88`,
                    boxShadow:
                      card.rarity >= 500
                        ? `0 0 22px ${card.primaryColor}44`
                        : undefined,
                  }}
                  className="shrink-0 rounded-2xl p-3 border sci-card flex flex-col items-center justify-between text-center relative overflow-hidden"
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{
                      background: `radial-gradient(circle, ${card.primaryColor}, ${card.secondaryColor})`,
                    }}
                  >
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <div className="font-extrabold text-xs leading-tight line-clamp-2">
                    {card.name}
                  </div>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${tierMeta.badgeClass}`}
                  >
                    {formatRarity(card.rarity)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Roll Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isSpinning || Boolean(pendingAura) || cooldownLeftMs > 0}
              onClick={startSpin}
              className="sci-btn-primary px-7 py-3.5 rounded-2xl font-extrabold text-sm md:text-base flex items-center gap-2.5"
            >
              <Dices className={`w-5 h-5 ${isSpinning ? 'animate-spin' : ''}`} />
              {isSpinning
                ? 'Рулетка крутится...'
                : pendingAura
                ? 'Сделай выбор ниже!'
                : cooldownLeftMs > 0
                ? `Перезарядка (${(cooldownLeftMs / 1000).toFixed(1)}с)`
                : 'Крутить Рулетку Аур'}
            </button>

            {autoRollUnlocked ? (
              <button
                type="button"
                onClick={onToggleAutoRoll}
                className={`px-4 py-3.5 rounded-2xl font-bold text-xs md:text-sm border flex items-center gap-2 transition ${
                  state.autoRollActive
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-600 dark:text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.25)]'
                    : 'sci-subtle text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Repeat
                  className={`w-4 h-4 ${
                    state.autoRollActive ? 'animate-spin-slow' : ''
                  }`}
                />
                Авто-крутка: {state.autoRollActive ? 'ВКЛ' : 'ВЫКЛ'}
              </button>
            ) : (
              <span className="text-xs text-[var(--text-muted)] px-3 py-2 rounded-xl sci-subtle">
                🔒 Авто-крутка открывается в Древе Престижа (4 PS)
              </span>
            )}

            <button
              type="button"
              onClick={onToggleFastRoll}
              className={`px-3.5 py-3.5 rounded-2xl font-semibold text-xs border flex items-center gap-1.5 transition ${
                state.settings.rng.fastRollAnimation
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-600 dark:text-cyan-300'
                  : 'sci-subtle text-[var(--text-secondary)]'
              }`}
            >
              <FastForward className="w-4 h-4" />
              Быстрая крутка
            </button>
          </div>

          <div className="text-xs text-[var(--text-secondary)] font-medium">
            Всего прокруток:{' '}
            <strong className="font-mono tabular-nums">
              {formatNumber(state.stats.totalRolls, fmt)}
            </strong>
            {lastAutoSkippedMsg && (
              <span className="ml-3 text-fuchsia-600 dark:text-fuchsia-300 font-semibold">
                • {lastAutoSkippedMsg}
              </span>
            )}
          </div>
        </div>

        {/* PENDING AURA DECISION CARD: KEEP & EQUIP vs SKIP */}
        {pendingAura && (
          <div
            className="rounded-3xl p-5 md:p-6 border-2 transition-all animate-pulse-glow"
            style={{
              borderColor: pendingAura.primaryColor,
              background:
                'linear-gradient(135deg, rgba(14,165,233,0.12), rgba(99,102,241,0.14), rgba(168,85,247,0.18))',
            }}
          >
            <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
                <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
                  <AuraCoreCanvas
                    aura={pendingAura}
                    quality={state.settings.graphicsQuality}
                    size={130}
                  />
                  <div
                    className="absolute w-12 h-12 rounded-full shadow-lg"
                    style={{
                      background: `radial-gradient(circle at 30% 30%, ${pendingAura.primaryColor}, ${pendingAura.secondaryColor})`,
                    }}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-500 dark:text-cyan-300">
                      ВЫПАЛА АУРА!
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                        AURA_TIER_META[pendingAura.tier].badgeClass
                      }`}
                    >
                      {AURA_TIER_META[pendingAura.tier].label} •{' '}
                      {formatRarity(pendingAura.rarity)}
                    </span>
                  </div>

                  <h3 className="text-2xl font-black">{pendingAura.name}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {pendingAura.subtitle}
                  </p>
                  <div className="text-sm font-bold text-cyan-600 dark:text-cyan-300 pt-0.5">
                    Способности: {pendingAura.abilitySummary}
                  </div>

                  {equippedAura && (
                    <div className="text-xs text-[var(--text-muted)] pt-1">
                      Сейчас надета:{' '}
                      <strong className="text-[var(--text-primary)]">
                        {equippedAura.name} ({formatRarity(equippedAura.rarity)})
                      </strong>{' '}
                      — {equippedAura.abilitySummary}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2.5 w-full lg:w-auto shrink-0">
                <button
                  type="button"
                  onClick={onDecisionEquip}
                  className="sci-btn-primary px-6 py-3.5 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  Оставить и экипировать
                </button>

                <button
                  type="button"
                  onClick={onDecisionSkip}
                  className="px-6 py-3 rounded-2xl font-bold text-sm border border-rose-400/45 bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 flex items-center justify-center gap-2 transition"
                >
                  <X className="w-4 h-4" />
                  <span>
                    Скипнуть
                    {essenceUnlocked
                      ? ` (+${getAuraEssenceYield(
                          pendingAura,
                          derived.essenceGainMult
                        )} ✧ Эссенции)`
                      : ''}
                  </span>
                </button>

                <p className="text-[11px] text-center text-[var(--text-secondary)] max-w-xs">
                  ⚠️ Если скипнешь ауру, вернуть и надеть её можно будет только
                  когда она выпадет снова!
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Split: Equipped Aura + Recent Rolls & Full Aura Index */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Equipped Aura & Roll History */}
        <div className="lg:col-span-4 space-y-5">
          <div className="sci-card rounded-3xl p-5 space-y-3">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-500 dark:text-cyan-300" />
              Экипированная Аура
            </h3>

            {equippedAura ? (
              <div className="flex items-center gap-4">
                <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                  <AuraCoreCanvas
                    aura={equippedAura}
                    quality={state.settings.graphicsQuality}
                    size={96}
                  />
                  <div
                    className="absolute w-9 h-9 rounded-full"
                    style={{
                      background: `radial-gradient(circle, ${equippedAura.primaryColor}, ${equippedAura.secondaryColor})`,
                    }}
                  />
                </div>
                <div className="min-w-0">
                  <span
                    className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border mb-1 ${
                      AURA_TIER_META[equippedAura.tier].badgeClass
                    }`}
                  >
                    {AURA_TIER_META[equippedAura.tier].label} •{' '}
                    {formatRarity(equippedAura.rarity)}
                  </span>
                  <div className="font-extrabold text-base truncate">
                    {equippedAura.name}
                  </div>
                  <p className="text-xs text-cyan-600 dark:text-cyan-300 mt-0.5">
                    {equippedAura.abilitySummary}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-secondary)] py-4">
                Аура пока не экипирована. Прокрути рулетку выше и нажми «Оставить
                и экипировать»!
              </p>
            )}
          </div>

          <div className="sci-card rounded-3xl p-5 space-y-3">
            <h3 className="font-bold text-base flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-500 dark:text-indigo-300" />
              Последние прокрутки
            </h3>
            {state.rollHistory.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                История пуста — сделай первый бросок!
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {state.rollHistory.slice(0, 14).map((entry) => {
                  const aura = AURA_MAP[entry.auraId];
                  if (!aura) return null;
                  return (
                    <div
                      key={entry.id}
                      className="sci-subtle rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate">{aura.name}</div>
                        <div className="text-[10px] text-[var(--text-muted)] font-mono">
                          {formatRarity(aura.rarity)}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          entry.outcome === 'equipped'
                            ? 'bg-emerald-500/20 text-emerald-500 dark:text-emerald-300'
                            : entry.outcome === 'pending'
                            ? 'bg-cyan-500/20 text-cyan-500 dark:text-cyan-300'
                            : 'bg-slate-500/20 text-[var(--text-secondary)]'
                        }`}
                      >
                        {entry.outcome === 'equipped'
                          ? 'Экипирована'
                          : entry.outcome === 'auto-skipped'
                          ? 'Авто-скип'
                          : entry.outcome === 'pending'
                          ? 'Ожидает выбора'
                          : 'Скипнута'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Full Aura Index with Quick Auto-Skip Toggle */}
        <div className="lg:col-span-8 sci-card rounded-3xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-base flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-violet-500 dark:text-violet-300" />
                Индекс Аур ({Object.keys(state.discoveredAuras).length} /{' '}
                {AURAS.length} открыто)
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Индекс хранит историю открытий. Скипнутые ауры нельзя взять из
                индекса — только выбить снова! Здесь же можно быстро переключить
                фильтр авто-скипа.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[440px] overflow-y-auto pr-1">
            {AURAS.map((aura) => {
              const count = state.discoveredAuras[aura.id] ?? 0;
              const discovered = count > 0;
              const isEquipped = state.equippedAuraId === aura.id;
              const rule = state.settings.rng.auraRules[aura.id] ?? 'keep';
              const effOdds = Math.max(
                2,
                Math.round(aura.rarity / Math.max(1, derived.rngLuck))
              );

              return (
                <div
                  key={aura.id}
                  className={`sci-subtle rounded-2xl p-3 flex flex-col justify-between gap-2 transition ${
                    isEquipped
                      ? 'ring-2 ring-cyan-400/70'
                      : !discovered
                      ? 'opacity-75'
                      : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl shrink-0 flex items-center justify-center"
                        style={{
                          background: discovered
                            ? `linear-gradient(135deg, ${aura.primaryColor}, ${aura.secondaryColor})`
                            : 'rgba(99,102,241,0.2)',
                        }}
                      >
                        <Sparkles className="w-4 h-4 text-white" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs truncate">
                          {discovered ? aura.name : `Неизвестно (${AURA_TIER_META[aura.tier].label})`}
                        </div>
                        <div className="text-[10px] font-mono text-[var(--text-secondary)]">
                          База: {formatRarity(aura.rarity)} • С удачей: ~1 из{' '}
                          {effOdds.toLocaleString('ru-RU')}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleAuraRule(aura.id)}
                      title="Переключить фильтр RNG для этой ауры"
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 border transition ${
                        rule === 'keep'
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-600 dark:text-emerald-300'
                          : 'bg-rose-500/15 border-rose-400/40 text-rose-600 dark:text-rose-300'
                      }`}
                    >
                      {rule === 'keep' ? 'На выбор' : 'Авто-скип'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[var(--border-primary)]">
                    <span className="text-[var(--text-secondary)] truncate pr-2">
                      {discovered
                        ? aura.abilitySummary
                        : 'Выбей в рулетке, чтобы раскрыть бонусы'}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)] shrink-0">
                      ×{count}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
