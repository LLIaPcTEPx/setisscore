import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  Award,
  Bot,
  Crown,
  Dices,
  Lock,
  Network,
  Settings as SettingsIcon,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { AchievementsView } from './components/AchievementsView';
import { CoreStage, CrystalAnomaly, FloatingPopup } from './components/CoreStage';
import { CosmicBackground } from './components/CosmicBackground';
import { PrestigeView } from './components/PrestigeView';
import { RngView } from './components/RngView';
import { SettingsView } from './components/SettingsView';
import { UpgradeTreeCanvas } from './components/UpgradeTreeCanvas';
import { WorkshopView } from './components/WorkshopView';
import { ACHIEVEMENTS } from './data/achievements';
import { AURA_MAP } from './data/auras';
import { PRESTIGE_TREE_MAP, PRESTIGE_TREE_NODES } from './data/prestigeUpgrades';
import { CORE_TREE_MAP, CORE_TREE_NODES } from './data/upgrades';
import { FORGE_RECIPES, MODULE_UPGRADES } from './data/workshopUpgrades';
import {
  areRequirementsMet,
  calculateBulkPurchase,
  canAffordCosts,
  computeDerivedStats,
  createDefaultSettings,
  createInitialGameState,
  getAuraEssenceYield,
  getComputedCosts,
  isTreeNodeUnlocked,
} from './engine/calculations';
import {
  AuraDef,
  BuyAmountMode,
  CurrencyId,
  GameSettings,
  GameState,
  RngFilterAction,
  TabId,
} from './types/game';
import { CURRENCY_META, formatDuration, formatNumber, formatRarity } from './utils/format';

const SAVE_STORAGE_KEY = 'setiss_core_incremental_save_v1';

function loadSavedState(): {
  state: GameState;
  offlineEarnedPoints: number;
  offlineSec: number;
} {
  const fallback = createInitialGameState();
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return { state: fallback, offlineEarnedPoints: 0, offlineSec: 0 };
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const defSettings = createDefaultSettings();

    const merged: GameState = {
      ...fallback,
      ...parsed,
      version: 2,
      currencies: { ...fallback.currencies, ...(parsed.currencies ?? {}) },
      unlocked: { ...fallback.unlocked, ...(parsed.unlocked ?? {}) },
      coreTree: { ...(parsed.coreTree ?? {}) },
      prestigeTree: { ...(parsed.prestigeTree ?? {}) },
      moduleUpgrades: { ...(parsed.moduleUpgrades ?? {}) },
      discoveredAuras: { ...(parsed.discoveredAuras ?? {}) },
      rollHistory: Array.isArray(parsed.rollHistory) ? parsed.rollHistory : [],
      achievements: { ...(parsed.achievements ?? {}) },
      stats: { ...fallback.stats, ...(parsed.stats ?? {}) },
      settings: {
        ...defSettings,
        ...(parsed.settings ?? {}),
        rng: {
          ...defSettings.rng,
          ...(parsed.settings?.rng ?? {}),
          auraRules: {
            ...defSettings.rng.auraRules,
            ...(parsed.settings?.rng?.auraRules ?? {}),
          },
        },
      },
    };

    let offlineEarnedPoints = 0;
    let offlineSec = 0;
    if (merged.settings.offlineProgress && merged.lastSavedAt > 0) {
      const elapsedSec = Math.min(
        86400,
        Math.max(0, (Date.now() - merged.lastSavedAt) / 1000)
      );
      if (elapsedSec >= 15) {
        const derived = computeDerivedStats(merged, 0);
        const passiveRate =
          derived.pointsPerSec +
          derived.autoClicksPerSec * derived.pointsPerClick * 0.5;
        if (passiveRate > 0) {
          offlineSec = Math.floor(elapsedSec);
          offlineEarnedPoints = passiveRate * elapsedSec * 0.75;
          merged.currencies.points += offlineEarnedPoints;
          merged.stats.totalPointsEarned += offlineEarnedPoints;
          merged.stats.allTimePointsEarned += offlineEarnedPoints;
          merged.stats.highestPoints = Math.max(
            merged.stats.highestPoints,
            merged.currencies.points
          );
        }
      }
    }

    return { state: merged, offlineEarnedPoints, offlineSec };
  } catch {
    return { state: fallback, offlineEarnedPoints: 0, offlineSec: 0 };
  }
}

interface ToastBanner {
  id: number;
  title: string;
  subtitle: string;
}

export const App: React.FC = () => {
  const initialBundle = useMemo(() => loadSavedState(), []);
  const [state, setState] = useState<GameState>(initialBundle.state);
  const [activeTab, setActiveTab] = useState<TabId>('core');
  const [settingsFocus, setSettingsFocus] = useState<'rng' | null>(null);

  const [floatingPopups, setFloatingPopups] = useState<FloatingPopup[]>([]);
  const [anomalies, setAnomalies] = useState<CrystalAnomaly[]>([]);
  const [toasts, setToasts] = useState<ToastBanner[]>([]);
  const [screenShaking, setScreenShaking] = useState(false);

  const [comboCount, setComboCount] = useState(0);
  const lastClickTimeRef = useRef<number>(0);
  const clickCounterRef = useRef<number>(0);
  const popupIdRef = useRef<number>(1);
  const toastIdRef = useRef<number>(1);
  const anomalyIdRef = useRef<number>(1);
  const autoClickAccumulatorRef = useRef<number>(0);
  const anomalyTimerRef = useRef<number>(0);

  const pushToast = useCallback((title: string, subtitle: string) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-3), { id, title, subtitle }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  useEffect(() => {
    if (initialBundle.offlineEarnedPoints >= 1) {
      pushToast(
        'Оффлайн-прогресс получен!',
        `За ${formatDuration(
          initialBundle.offlineSec
        )} отсутствия добыто +${formatNumber(
          initialBundle.offlineEarnedPoints,
          initialBundle.state.settings.numberFormat
        )} Поинтов`
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const triggerShake = useCallback(() => {
    if (!state.settings.screenShake) return;
    setScreenShaking(true);
    window.setTimeout(() => setScreenShaking(false), 340);
  }, [state.settings.screenShake]);

  // Sync Theme Mode: system ('Основной по браузеру'), light ('Светлый'), dark ('Тёмный')
  useEffect(() => {
    const root = document.documentElement;
    const media =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    const applyTheme = () => {
      const mode = state.settings.theme;
      const isDark =
        mode === 'dark' ||
        (mode === 'system' && (media ? media.matches : true));
      if (isDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    applyTheme();
    if (media?.addEventListener) {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
    return undefined;
  }, [state.settings.theme]);

  // Sync Audio Engine
  useEffect(() => {
    soundEngine.updateSettings({
      masterVolume: state.settings.masterVolume,
      sfxVolume: state.settings.sfxVolume,
      rngVolume: state.settings.rngVolume,
      ambientVolume: state.settings.ambientVolume,
      ambientEnabled: state.settings.ambientEnabled,
      muted: state.settings.muted,
    });
  }, [
    state.settings.masterVolume,
    state.settings.sfxVolume,
    state.settings.rngVolume,
    state.settings.ambientVolume,
    state.settings.ambientEnabled,
    state.settings.muted,
  ]);

  const comboRatio = Math.min(1, Math.max(0, (comboCount - 1) / 25));
  const derived = useMemo(
    () => computeDerivedStats(state, comboRatio),
    [state, comboRatio]
  );

  const spawnFloatingPopup = useCallback(
    (
      text: string,
      clientX?: number,
      clientY?: number,
      opts?: { isCrit?: boolean; isSpecial?: boolean; colorClass?: string }
    ) => {
      if (!state.settings.floatingNumbers) return;
      const id = popupIdRef.current++;
      const jitterX = (Math.random() - 0.5) * 44;
      const jitterY = (Math.random() - 0.5) * 24;
      const x = (clientX ?? window.innerWidth * 0.38) + jitterX;
      const y = (clientY ?? window.innerHeight * 0.45) + jitterY;

      setFloatingPopups((prev) => [
        ...prev.slice(-22),
        { id, x, y, text, ...opts },
      ]);
      window.setTimeout(() => {
        setFloatingPopups((prev) => prev.filter((p) => p.id !== id));
      }, 900);
    },
    [state.settings.floatingNumbers]
  );

  // Core Click Handler
  const handleCoreClick = useCallback(
    (clientX?: number, clientY?: number, isSimulatedAuto = false) => {
      if (!isSimulatedAuto) {
        soundEngine.unlockAudio();
      }

      const now = performance.now();
      let nextCombo = comboCount;
      if (!isSimulatedAuto) {
        if (now - lastClickTimeRef.current < 1400) {
          nextCombo = Math.min(30, comboCount + 1);
        } else {
          nextCombo = 1;
        }
        lastClickTimeRef.current = now;
        setComboCount(nextCombo);
      }

      clickCounterRef.current += 1;
      const clickNum = clickCounterRef.current;

      setState((prev) => {
        const curComboRatio = Math.min(1, Math.max(0, (nextCombo - 1) / 25));
        const d = computeDerivedStats(prev, curComboRatio);

        let gain = d.pointsPerClick;
        const isCrit = d.critChance > 0 && Math.random() < d.critChance;
        if (isCrit) {
          gain *= d.critMultiplier;
        }

        let isSpecialProc = false;
        let specialLabel = '';
        const nth = d.equippedAura?.bonuses.everyNthClick;
        if (nth && clickNum % nth.n === 0) {
          gain *= nth.mult;
          isSpecialProc = true;
          specialLabel = nth.label;
        }

        if (!isSimulatedAuto) {
          soundEngine.playClick(isCrit, isSpecialProc);
          const fmt = prev.settings.numberFormat;
          const label = isSpecialProc
            ? `✦ ${specialLabel.toUpperCase()} +${formatNumber(gain, fmt, 1)}`
            : isCrit
            ? `⚡ КРИТ +${formatNumber(gain, fmt, 1)}`
            : `+${formatNumber(gain, fmt, 1)}`;
          spawnFloatingPopup(label, clientX, clientY, {
            isCrit,
            isSpecial: isSpecialProc,
          });
        }

        const nextPoints = prev.currencies.points + gain;
        let nextCE = prev.currencies.coreEnergy;
        let nextQP = prev.currencies.quantumPlasma;
        let nextOvercharge = prev.overchargeProgress;
        let nextOverchargeBuff = prev.overchargeBuffRemaining;
        let nextTotalOvercharges = prev.stats.totalCoreOvercharges;

        if (prev.unlocked.coreEnergy && d.overchargeFillPerClick > 0) {
          nextOvercharge += isSimulatedAuto
            ? d.overchargeFillPerClick * 0.35
            : d.overchargeFillPerClick;
          if (nextOvercharge >= 100) {
            nextOvercharge -= 100;
            nextOverchargeBuff = d.overchargeDurationSec;
            nextCE += d.overchargeEnergyBurst;
            if (prev.unlocked.quantumPlasma) {
              nextQP += Math.max(1, d.quantumPlasmaPerSec * 4);
            }
            nextTotalOvercharges += 1;
            if (!isSimulatedAuto) {
              soundEngine.playOvercharge();
            }
          }
        }

        const newlyUnlockedUpgrades =
          !prev.unlocked.upgrades && nextPoints >= 10;
        if (newlyUnlockedUpgrades) {
          soundEngine.playUpgrade(true);
          setTimeout(() => {
            pushToast(
              'Древо прокачек разблокировано!',
              'Ты собрал 10 Поинтов! Открой вкладку «Прокачки», чтобы развивать Ядро.'
            );
          }, 20);
        }

        return {
          ...prev,
          currencies: {
            ...prev.currencies,
            points: nextPoints,
            coreEnergy: nextCE,
            quantumPlasma: nextQP,
          },
          unlocked: {
            ...prev.unlocked,
            upgrades: prev.unlocked.upgrades || nextPoints >= 10,
          },
          overchargeProgress: nextOvercharge,
          overchargeBuffRemaining: nextOverchargeBuff,
          stats: {
            ...prev.stats,
            totalClicks: prev.stats.totalClicks + 1,
            totalPointsEarned: prev.stats.totalPointsEarned + gain,
            allTimePointsEarned: prev.stats.allTimePointsEarned + gain,
            highestPoints: Math.max(prev.stats.highestPoints, nextPoints),
            totalCoreOvercharges: nextTotalOvercharges,
          },
        };
      });
    },
    [comboCount, pushToast, spawnFloatingPopup]
  );

  // Collect Crystal Anomaly
  const handleCollectAnomaly = useCallback(
    (anomalyId: number, clientX?: number, clientY?: number) => {
      setAnomalies((prev) => {
        if (!prev.some((a) => a.id === anomalyId)) return prev;
        return prev.filter((a) => a.id !== anomalyId);
      });

      soundEngine.playCrystal();
      setState((prev) => {
        const d = computeDerivedStats(prev, 0);
        const crystalGain = Math.max(
          1,
          Math.round(d.crystalBaseBonus * d.crystalGainMult)
        );
        const bonusPoints = Math.max(
          100,
          d.pointsPerClick * 14 + d.pointsPerSec * 10
        );

        spawnFloatingPopup(
          `+${crystalGain} ❖ Кристалл • +${formatNumber(
            bonusPoints,
            prev.settings.numberFormat
          )} PT`,
          clientX,
          clientY,
          { isSpecial: true }
        );

        const nextPoints = prev.currencies.points + bonusPoints;
        return {
          ...prev,
          currencies: {
            ...prev.currencies,
            aetherCrystals: prev.currencies.aetherCrystals + crystalGain,
            points: nextPoints,
          },
          stats: {
            ...prev.stats,
            totalCrystalsClicked: prev.stats.totalCrystalsClicked + 1,
            totalPointsEarned: prev.stats.totalPointsEarned + bonusPoints,
            allTimePointsEarned: prev.stats.allTimePointsEarned + bonusPoints,
            highestPoints: Math.max(prev.stats.highestPoints, nextPoints),
          },
        };
      });
    },
    [spawnFloatingPopup]
  );

  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  const latestDerivedRef = useRef(derived);
  latestDerivedRef.current = derived;

  const anomaliesRef = useRef(anomalies);
  anomaliesRef.current = anomalies;

  const handleCoreClickRef = useRef(handleCoreClick);
  handleCoreClickRef.current = handleCoreClick;

  const handleCollectAnomalyRef = useRef(handleCollectAnomaly);
  handleCollectAnomalyRef.current = handleCollectAnomaly;

  // Main 20Hz Game Loop
  useEffect(() => {
    let lastTick = performance.now();

    const interval = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(1, Math.max(0.01, (now - lastTick) / 1000));
      lastTick = now;

      if (now - lastClickTimeRef.current > 1600) {
        setComboCount((c) => (c > 0 ? Math.max(0, c - 1) : 0));
      }

      setState((prev) => {
        const d = computeDerivedStats(prev, 0);
        const ptGain = d.pointsPerSec * dt;
        const ceGain = d.coreEnergyPerSec * dt;
        const qpGain = d.quantumPlasmaPerSec * dt;
        const siGain = d.starlightIngotsPerSec * dt;

        let finalPoints = prev.currencies.points + ptGain;
        const nextCE = prev.currencies.coreEnergy + ceGain;
        const nextQP = prev.currencies.quantumPlasma + qpGain;
        const nextSI = prev.currencies.starlightIngots + siGain;

        const newlyUnlockedUpgrades =
          !prev.unlocked.upgrades && finalPoints >= 10;
        if (newlyUnlockedUpgrades) {
          soundEngine.playUpgrade(true);
          setTimeout(() => {
            pushToast(
              'Древо прокачек разблокировано!',
              'Достигнуто 10 Поинтов! Перейди во вкладку «Прокачки».'
            );
          }, 20);
        }

        // Check achievements
        let nextAchievements = prev.achievements;
        for (const ach of ACHIEVEMENTS) {
          if (!nextAchievements[ach.id] && ach.check(prev)) {
            if (nextAchievements === prev.achievements) {
              nextAchievements = { ...prev.achievements };
            }
            nextAchievements[ach.id] = true;
            setTimeout(() => {
              pushToast(`Достижение: ${ach.name}`, ach.rewardText);
            }, 20);
          }
        }

        // Auto-Buyer for single-currency Points nodes in Core Tree
        let nextCoreTree = prev.coreTree;
        if (
          prev.autoBuyCoreUpgrades &&
          (prev.prestigeTree['p_autobuy_core'] ?? 0) >= 1
        ) {
          for (const node of CORE_TREE_NODES) {
            if (
              node.costs.length !== 1 ||
              node.costs[0].currency !== 'points'
            ) {
              continue;
            }
            const lvl = nextCoreTree[node.id] ?? 0;
            if (lvl >= node.maxLevel) continue;
            if (!isTreeNodeUnlocked(node, nextCoreTree, prev)) continue;
            const cost = getComputedCosts(node.costs, lvl)[0].amount;
            if (finalPoints * 0.25 >= cost) {
              if (nextCoreTree === prev.coreTree) {
                nextCoreTree = { ...prev.coreTree };
              }
              finalPoints -= cost;
              nextCoreTree[node.id] = lvl + 1;
            }
          }
        }

        const keepReactor = (prev.prestigeTree['p_keep_reactor'] ?? 0) >= 1;
        const coreEnergyUnlocked =
          prev.unlocked.coreEnergy ||
          (nextCoreTree['c_unlock_energy'] ?? 0) >= 1 ||
          keepReactor;
        const crystalsUnlocked =
          prev.unlocked.aetherCrystals ||
          (nextCoreTree['c_unlock_crystals'] ?? 0) >= 1;
        const prestigeUnlocked =
          prev.unlocked.prestige ||
          (nextCoreTree['c_unlock_prestige'] ?? 0) >= 1;
        const rngUnlocked =
          prev.unlocked.rng || (prev.prestigeTree['p_unlock_rng'] ?? 0) >= 1;
        const essenceUnlocked =
          prev.unlocked.auraEssence ||
          (prev.prestigeTree['p_essence_extractor'] ?? 0) >= 1;
        const plasmaUnlocked =
          prev.unlocked.quantumPlasma ||
          (nextCoreTree['c_unlock_plasma'] ?? 0) >= 1;
        const ingotsUnlocked =
          prev.unlocked.starlightIngots ||
          (prev.prestigeTree['p_unlock_forge'] ?? 0) >= 1;
        const voidUnlocked =
          prev.unlocked.voidCores ||
          (prev.prestigeTree['p_unlock_void'] ?? 0) >= 1;

        return {
          ...prev,
          coreTree: nextCoreTree,
          currencies: {
            ...prev.currencies,
            points: finalPoints,
            coreEnergy: nextCE,
            quantumPlasma: nextQP,
            starlightIngots: nextSI,
          },
          unlocked: {
            upgrades: prev.unlocked.upgrades || finalPoints >= 10,
            coreEnergy: coreEnergyUnlocked,
            prestige: prestigeUnlocked,
            aetherCrystals: crystalsUnlocked,
            rng: rngUnlocked,
            auraEssence: essenceUnlocked,
            quantumPlasma: plasmaUnlocked,
            starlightIngots: ingotsUnlocked,
            voidCores: voidUnlocked,
            modules:
              prev.unlocked.modules ||
              coreEnergyUnlocked ||
              crystalsUnlocked ||
              essenceUnlocked ||
              plasmaUnlocked ||
              ingotsUnlocked,
          },
          overchargeBuffRemaining: Math.max(
            0,
            prev.overchargeBuffRemaining - dt
          ),
          luckPotionRemaining: Math.max(0, prev.luckPotionRemaining - dt),
          coreSurgeRemaining: Math.max(0, prev.coreSurgeRemaining - dt),
          quantumStormRemaining: Math.max(0, prev.quantumStormRemaining - dt),
          achievements: nextAchievements,
          stats: {
            ...prev.stats,
            totalPointsEarned: prev.stats.totalPointsEarned + ptGain,
            allTimePointsEarned: prev.stats.allTimePointsEarned + ptGain,
            highestPoints: Math.max(prev.stats.highestPoints, finalPoints),
            playTimeSec: prev.stats.playTimeSec + dt,
          },
        };
      });

      const curState = latestStateRef.current;
      const curDerived = latestDerivedRef.current;

      if (curDerived.autoClicksPerSec > 0) {
        autoClickAccumulatorRef.current += curDerived.autoClicksPerSec * dt;
        while (autoClickAccumulatorRef.current >= 1) {
          autoClickAccumulatorRef.current -= 1;
          handleCoreClickRef.current(undefined, undefined, true);
        }
      }

      if (curState.unlocked.aetherCrystals) {
        const magnetLvl = curState.prestigeTree['p_crystal_magnet'] ?? 0;
        const spawnInterval = magnetLvl > 0 ? 7.5 : 14;
        anomalyTimerRef.current += dt;
        if (anomalyTimerRef.current >= spawnInterval) {
          anomalyTimerRef.current = 0;
          setAnomalies((prev) => {
            if (prev.length >= 3) return prev;
            const id = anomalyIdRef.current++;
            const angle = Math.random() * Math.PI * 2;
            const radiusX = 32 + Math.random() * 10;
            const radiusY = 28 + Math.random() * 10;
            return [
              ...prev,
              {
                id,
                xPct: Math.max(12, Math.min(88, 50 + Math.cos(angle) * radiusX)),
                yPct: Math.max(16, Math.min(82, 50 + Math.sin(angle) * radiusY)),
                spawnedAt: Date.now(),
              },
            ];
          });
        }

        const curAnomalies = anomaliesRef.current;
        if (magnetLvl > 0 && curAnomalies.length > 0) {
          const nowMs = Date.now();
          for (const a of curAnomalies) {
            if (nowMs - a.spawnedAt >= 2200) {
              handleCollectAnomalyRef.current(a.id);
              break;
            }
          }
        }
      }
    }, 50);

    return () => clearInterval(interval);
  }, [pushToast]);

  // Auto-save
  const saveGameToStorage = useCallback((snapshot: GameState) => {
    try {
      const toSave: GameState = { ...snapshot, lastSavedAt: Date.now() };
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const ms = Math.max(3, state.settings.autoSaveIntervalSec) * 1000;
    const id = window.setInterval(() => {
      saveGameToStorage(latestStateRef.current);
    }, ms);

    const onBeforeUnload = () => saveGameToStorage(latestStateRef.current);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      clearInterval(id);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [saveGameToStorage, state.settings.autoSaveIntervalSec]);

  // Multi-Currency & Gate-Aware Tree Purchase
  const handleBuyTreeNode = useCallback(
    (tree: 'core' | 'prestige', nodeId: string, mode: BuyAmountMode = 1) => {
      soundEngine.unlockAudio();
      const map = tree === 'core' ? CORE_TREE_MAP : PRESTIGE_TREE_MAP;
      const node = map[nodeId];
      if (!node) return;

      setState((prev) => {
        const treeState =
          tree === 'core' ? { ...prev.coreTree } : { ...prev.prestigeTree };
        if (!isTreeNodeUnlocked(node, treeState, prev)) return prev;

        const lvl = treeState[nodeId] ?? 0;
        if (lvl >= node.maxLevel) return prev;

        const bulk = calculateBulkPurchase(
          node.costs,
          lvl,
          node.maxLevel,
          mode,
          prev.currencies
        );
        if (bulk.count <= 0) return prev;

        treeState[nodeId] = lvl + bulk.count;
        soundEngine.playUpgrade(Boolean(node.milestone));

        const nextUnlocked = { ...prev.unlocked };
        if (nodeId === 'c_unlock_energy') {
          nextUnlocked.coreEnergy = true;
          nextUnlocked.modules = true;
          pushToast(
            '⚡ Энергия Ядра разблокирована!',
            'Шкала Перегрузки на Ядре и вкладка «Модули и Кузница» теперь открыты!'
          );
        } else if (nodeId === 'c_unlock_prestige') {
          nextUnlocked.prestige = true;
          pushToast(
            '✦ Система ПРЕСТИЖА открыта!',
            'Вкладка «Престиж» теперь доступна навсегда!'
          );
        } else if (nodeId === 'c_unlock_crystals') {
          nextUnlocked.aetherCrystals = true;
          nextUnlocked.modules = true;
          pushToast(
            '❖ Кристаллы Эфира разблокированы!',
            'Лови эфирные кристаллы-аномалии вокруг Ядра Setiss!'
          );
        } else if (nodeId === 'c_unlock_plasma') {
          nextUnlocked.quantumPlasma = true;
          nextUnlocked.modules = true;
          pushToast(
            '⌬ Квантовая Плазма разблокирована!',
            'Коллайдер синтезирует Квантовую Плазму для высших гибридных веток!'
          );
        } else if (nodeId === 'p_unlock_rng') {
          nextUnlocked.rng = true;
          pushToast(
            '🎲 Рулетка Аур (RNG) разблокирована!',
            'Перейди во вкладку «RNG Аур» и испытывай удачу!'
          );
        } else if (nodeId === 'p_essence_extractor' && lvl === 0) {
          nextUnlocked.auraEssence = true;
          nextUnlocked.modules = true;
          pushToast(
            '✧ Эссенция Аур разблокирована!',
            'Скипы аур теперь приносят Эссенцию для Алтаря Аур и Древа Престижа!'
          );
        } else if (nodeId === 'p_unlock_forge') {
          nextUnlocked.starlightIngots = true;
          nextUnlocked.modules = true;
          pushToast(
            '❂ Звёздная Кузница разблокирована!',
            'Выплавляй Звёздные Слитки из 3 валют во вкладке «Модули и Кузница»!'
          );
        } else if (nodeId === 'p_unlock_void') {
          nextUnlocked.voidCores = true;
          nextUnlocked.modules = true;
          pushToast(
            '♛ Ядра Пустоты разблокированы!',
            'Финальная 8-я валюта теперь доступна для синтеза в Кузнице!'
          );
        }

        return {
          ...prev,
          currencies: bulk.nextBalance,
          coreTree: tree === 'core' ? treeState : prev.coreTree,
          prestigeTree: tree === 'prestige' ? treeState : prev.prestigeTree,
          unlocked: nextUnlocked,
        };
      });
    },
    [pushToast]
  );

  // Prestige Reset (preserves `keepOnPrestige` hybrid nodes!)
  const handlePerformPrestige = useCallback(() => {
    soundEngine.unlockAudio();
    setState((prev) => {
      const d = computeDerivedStats(prev, 0);
      if (d.pendingPrestigeShards <= 0) return prev;

      soundEngine.playPrestige();
      triggerShake();

      const keepReactor = (prev.prestigeTree['p_keep_reactor'] ?? 0) >= 1;
      const startPoints = (prev.prestigeTree['p_root'] ?? 0) * 250;
      const keptCE = keepReactor
        ? Math.floor(prev.currencies.coreEnergy * 0.5)
        : 0;

      // Keep all nodes marked keepOnPrestige
      const nextCoreTree: Record<string, number> = {};
      for (const node of CORE_TREE_NODES) {
        if (node.keepOnPrestige && (prev.coreTree[node.id] ?? 0) > 0) {
          nextCoreTree[node.id] = prev.coreTree[node.id];
        }
      }
      if (keepReactor) {
        nextCoreTree['c_unlock_energy'] = 1;
      }

      pushToast(
        `Престиж #${prev.stats.totalPrestiges + 1}! +${formatNumber(
          d.pendingPrestigeShards,
          prev.settings.numberFormat
        )} PS`,
        'Поинты конвертированы в Осколки Престижа. Проверь новые открывшиеся условия прокачек!'
      );

      return {
        ...prev,
        currencies: {
          ...prev.currencies,
          points: startPoints,
          coreEnergy: keptCE,
          prestigeShards:
            prev.currencies.prestigeShards + d.pendingPrestigeShards,
        },
        unlocked: {
          ...prev.unlocked,
          upgrades: true,
          prestige: true,
          coreEnergy: keepReactor,
        },
        coreTree: nextCoreTree,
        overchargeProgress: 0,
        overchargeBuffRemaining: 0,
        stats: {
          ...prev.stats,
          totalPointsEarned: startPoints,
          totalPrestiges: prev.stats.totalPrestiges + 1,
          totalPrestigeShardsEarned:
            prev.stats.totalPrestigeShardsEarned + d.pendingPrestigeShards,
        },
      };
    });
  }, [pushToast, triggerShake]);

  // RNG Handlers
  const handleRollLanded = useCallback(
    (aura: AuraDef, autoSkipped: boolean) => {
      if (aura.rarity >= 1000 && !autoSkipped) {
        triggerShake();
        pushToast(
          `МИФИЧЕСКАЯ АУРА: ${aura.name}!`,
          `Шанс ${formatRarity(aura.rarity)} — выбери: экипировать или скипнуть!`
        );
      }

      setState((prev) => {
        const d = computeDerivedStats(prev, 0);
        const essenceActive =
          prev.unlocked.auraEssence ||
          (prev.prestigeTree['p_essence_extractor'] ?? 0) >= 1;
        const essenceGain =
          autoSkipped && essenceActive
            ? getAuraEssenceYield(aura, d.essenceGainMult)
            : 0;

        const newEntry = {
          id: `${Date.now()}-${Math.random()}`,
          auraId: aura.id,
          timestamp: Date.now(),
          outcome: autoSkipped
            ? ('auto-skipped' as const)
            : ('pending' as const),
        };

        return {
          ...prev,
          currencies: {
            ...prev.currencies,
            auraEssence: prev.currencies.auraEssence + essenceGain,
          },
          unlocked: {
            ...prev.unlocked,
            auraEssence: prev.unlocked.auraEssence || essenceActive,
          },
          pendingAuraId: autoSkipped ? null : aura.id,
          discoveredAuras: {
            ...prev.discoveredAuras,
            [aura.id]: (prev.discoveredAuras[aura.id] ?? 0) + 1,
          },
          rollHistory: [newEntry, ...prev.rollHistory].slice(0, 30),
          stats: {
            ...prev.stats,
            totalRolls: prev.stats.totalRolls + 1,
            bestAuraRarity: Math.max(prev.stats.bestAuraRarity, aura.rarity),
          },
        };
      });
    },
    [pushToast, triggerShake]
  );

  const handleDecisionEquip = useCallback(() => {
    soundEngine.playUpgrade(true);
    setState((prev) => {
      if (!prev.pendingAuraId) return prev;
      const updatedHistory = [...prev.rollHistory];
      if (updatedHistory[0]?.outcome === 'pending') {
        updatedHistory[0] = { ...updatedHistory[0], outcome: 'equipped' };
      }
      return {
        ...prev,
        equippedAuraId: prev.pendingAuraId,
        pendingAuraId: null,
        rollHistory: updatedHistory,
      };
    });
  }, []);

  const handleDecisionSkip = useCallback(() => {
    soundEngine.playClick(false, false);
    setState((prev) => {
      if (!prev.pendingAuraId) return prev;
      const aura = AURA_MAP[prev.pendingAuraId];
      const d = computeDerivedStats(prev, 0);
      const essenceActive =
        prev.unlocked.auraEssence ||
        (prev.prestigeTree['p_essence_extractor'] ?? 0) >= 1;
      const essenceGain =
        aura && essenceActive
          ? getAuraEssenceYield(aura, d.essenceGainMult)
          : 0;

      const updatedHistory = [...prev.rollHistory];
      if (updatedHistory[0]?.outcome === 'pending') {
        updatedHistory[0] = { ...updatedHistory[0], outcome: 'skipped' };
      }

      return {
        ...prev,
        currencies: {
          ...prev.currencies,
          auraEssence: prev.currencies.auraEssence + essenceGain,
        },
        pendingAuraId: null,
        rollHistory: updatedHistory,
      };
    });
  }, []);

  // Multi-Currency Module Upgrade
  const handleBuyModule = useCallback((moduleId: string) => {
    const mod = MODULE_UPGRADES.find((m) => m.id === moduleId);
    if (!mod) return;
    soundEngine.unlockAudio();

    setState((prev) => {
      const lvl = prev.moduleUpgrades[moduleId] ?? 0;
      if (lvl >= mod.maxLevel) return prev;
      if (!areRequirementsMet(mod.requirements, prev)) return prev;
      if (!canAffordCosts(mod.costs, lvl, prev.currencies)) return prev;

      const stepCosts = getComputedCosts(mod.costs, lvl);
      const nextCur = { ...prev.currencies };
      for (const sc of stepCosts) {
        nextCur[sc.currency] -= sc.amount;
      }

      soundEngine.playUpgrade(false);
      return {
        ...prev,
        currencies: nextCur,
        moduleUpgrades: {
          ...prev.moduleUpgrades,
          [moduleId]: lvl + 1,
        },
      };
    });
  }, []);

  // Star Forge Smelting
  const handleForgeRecipe = useCallback(
    (recipeId: string) => {
      const rec = FORGE_RECIPES.find((r) => r.id === recipeId);
      if (!rec) return;
      soundEngine.unlockAudio();

      setState((prev) => {
        const canCraft = rec.inputs.every(
          (inp) => (prev.currencies[inp.currency] ?? 0) >= inp.amount
        );
        if (!canCraft) return prev;

        const d = computeDerivedStats(prev, 0);
        const yieldAmt = Math.max(
          1,
          Math.floor(
            rec.baseOutput *
              (rec.outputCurrency === 'starlightIngots'
                ? d.forgeYieldMult
                : 1 + Math.floor((d.forgeYieldMult - 1) * 0.25))
          )
        );

        const nextCur = { ...prev.currencies };
        for (const inp of rec.inputs) {
          nextCur[inp.currency] -= inp.amount;
        }
        nextCur[rec.outputCurrency] =
          (nextCur[rec.outputCurrency] ?? 0) + yieldAmt;

        soundEngine.playUpgrade(true);
        triggerShake();

        const outMeta = CURRENCY_META[rec.outputCurrency];
        pushToast(
          `Звёздная Кузница: +${yieldAmt} ${outMeta.symbol} ${outMeta.name}!`,
          'Сплав успешно завершён!'
        );

        return {
          ...prev,
          currencies: nextCur,
          stats: {
            ...prev.stats,
            totalIngotsForged:
              rec.outputCurrency === 'starlightIngots'
                ? prev.stats.totalIngotsForged + yieldAmt
                : prev.stats.totalIngotsForged,
            totalVoidCoresForged:
              rec.outputCurrency === 'voidCores'
                ? prev.stats.totalVoidCoresForged + yieldAmt
                : prev.stats.totalVoidCoresForged,
          },
        };
      });
    },
    [pushToast, triggerShake]
  );

  const handleBuyLuckPotion = useCallback(() => {
    setState((prev) => {
      if (prev.currencies.aetherCrystals < 6) return prev;
      soundEngine.playCrystal();
      return {
        ...prev,
        currencies: {
          ...prev.currencies,
          aetherCrystals: prev.currencies.aetherCrystals - 6,
        },
        luckPotionRemaining: prev.luckPotionRemaining + 90,
      };
    });
  }, []);

  const handleBuyCoreSurge = useCallback(() => {
    setState((prev) => {
      if (prev.currencies.coreEnergy < 45) return prev;
      soundEngine.playOvercharge();
      return {
        ...prev,
        currencies: {
          ...prev.currencies,
          coreEnergy: prev.currencies.coreEnergy - 45,
        },
        coreSurgeRemaining: prev.coreSurgeRemaining + 45,
      };
    });
  }, []);

  const handleBuyQuantumStorm = useCallback(() => {
    setState((prev) => {
      if (
        prev.currencies.quantumPlasma < 15 ||
        prev.currencies.auraEssence < 20
      ) {
        return prev;
      }
      soundEngine.playOvercharge();
      return {
        ...prev,
        currencies: {
          ...prev.currencies,
          quantumPlasma: prev.currencies.quantumPlasma - 15,
          auraEssence: prev.currencies.auraEssence - 20,
        },
        quantumStormRemaining: prev.quantumStormRemaining + 60,
      };
    });
  }, []);

  // Settings Handlers
  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const handleUpdateRngSettings = useCallback(
    (patch: Partial<GameSettings['rng']>) => {
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          rng: {
            ...prev.settings.rng,
            ...patch,
          },
        },
      }));
    },
    []
  );

  const handleSetAuraRule = useCallback(
    (auraId: string, action: RngFilterAction) => {
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          rng: {
            ...prev.settings.rng,
            auraRules: {
              ...prev.settings.rng.auraRules,
              [auraId]: action,
            },
          },
        },
      }));
    },
    []
  );

  const handleToggleAuraRule = useCallback((auraId: string) => {
    setState((prev) => {
      const cur = prev.settings.rng.auraRules[auraId] ?? 'keep';
      return {
        ...prev,
        settings: {
          ...prev.settings,
          rng: {
            ...prev.settings.rng,
            auraRules: {
              ...prev.settings.rng.auraRules,
              [auraId]: cur === 'keep' ? 'skip' : 'keep',
            },
          },
        },
      };
    });
  }, []);

  const handleBulkSetAuraRules = useCallback(
    (rules: Record<string, RngFilterAction>) => {
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          rng: {
            ...prev.settings.rng,
            auraRules: {
              ...prev.settings.rng.auraRules,
              ...rules,
            },
          },
        },
      }));
    },
    []
  );

  const handleExportSave = useCallback(() => {
    const json = JSON.stringify({ ...state, lastSavedAt: Date.now() });
    return btoa(encodeURIComponent(json));
  }, [state]);

  const handleImportSave = useCallback((code: string): boolean => {
    try {
      const decoded = decodeURIComponent(atob(code));
      const parsed = JSON.parse(decoded) as GameState;
      if (!parsed || typeof parsed !== 'object' || !parsed.currencies) {
        return false;
      }
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(parsed));
      const reloaded = loadSavedState();
      setState(reloaded.state);
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleHardReset = useCallback(() => {
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // ignore
    }
    const fresh = createInitialGameState();
    setState(fresh);
    setActiveTab('core');
    setAnomalies([]);
    setComboCount(0);
    pushToast(
      'Прогресс сброшен',
      'Новая игра Setiss Core Incremental началась!'
    );
  }, [pushToast]);

  // Affordable Badges
  const affordableCoreCount = useMemo(() => {
    if (!state.unlocked.upgrades) return 0;
    return CORE_TREE_NODES.filter((n) => {
      const lvl = state.coreTree[n.id] ?? 0;
      if (lvl >= n.maxLevel) return false;
      if (!isTreeNodeUnlocked(n, state.coreTree, state)) return false;
      return canAffordCosts(n.costs, lvl, state.currencies);
    }).length;
  }, [state]);

  const affordablePrestigeCount = useMemo(() => {
    if (!state.unlocked.prestige) return 0;
    return PRESTIGE_TREE_NODES.filter((n) => {
      const lvl = state.prestigeTree[n.id] ?? 0;
      if (lvl >= n.maxLevel) return false;
      if (!isTreeNodeUnlocked(n, state.prestigeTree, state)) return false;
      return canAffordCosts(n.costs, lvl, state.currencies);
    }).length;
  }, [state]);

  // Visible Currencies in Top Bar
  const visibleCurrencies: CurrencyId[] = useMemo(() => {
    const list: CurrencyId[] = ['points'];
    if (state.unlocked.coreEnergy) list.push('coreEnergy');
    if (state.unlocked.prestige) list.push('prestigeShards');
    if (state.unlocked.aetherCrystals) list.push('aetherCrystals');
    if (state.unlocked.auraEssence) list.push('auraEssence');
    if (state.unlocked.quantumPlasma) list.push('quantumPlasma');
    if (state.unlocked.starlightIngots) list.push('starlightIngots');
    if (state.unlocked.voidCores) list.push('voidCores');
    return list;
  }, [state.unlocked]);

  const getCurrencyPassiveRate = (cid: CurrencyId): number => {
    if (cid === 'points') return derived.pointsPerSec;
    if (cid === 'coreEnergy') return derived.coreEnergyPerSec;
    if (cid === 'quantumPlasma') return derived.quantumPlasmaPerSec;
    if (cid === 'starlightIngots') return derived.starlightIngotsPerSec;
    return 0;
  };

  const fmt = state.settings.numberFormat;

  return (
    <div
      className={`min-h-screen relative flex flex-col ${
        screenShaking ? 'animate-shake' : ''
      }`}
    >
      <CosmicBackground
        enabled={state.settings.backgroundParticles}
        quality={state.settings.graphicsQuality}
      />

      {/* Toast Notifications */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="sci-card border-cyan-400/60 rounded-2xl px-4 py-3 shadow-2xl flex items-start gap-3 pointer-events-auto"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500/30 to-violet-500/30 flex items-center justify-center text-cyan-400 shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-extrabold">{t.title}</div>
              <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                {t.subtitle}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Top Sticky Command Header & Multi-Currency Dock */}
      <header className="sticky top-0 z-40 sci-panel border-b border-[var(--border-primary)]">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Brand Logo */}
            <div
              onClick={() => setActiveTab('core')}
              className="flex items-center gap-3 cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-400 via-indigo-500 to-violet-600 flex items-center justify-center shadow-[0_0_22px_rgba(99,102,241,0.55)] group-hover:scale-105 transition">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-black text-base md:text-lg tracking-tight sci-gradient-text">
                    Setiss Core Incremental
                  </h1>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border border-indigo-400/30">
                    SCI v2
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] hidden sm:block">
                  8 Валют • Гибридные Древа Прокачек • Престиж • RNG Аур
                </p>
              </div>
            </div>

            {/* Live Multi-Currency Pills with /sec Rate */}
            <div className="flex flex-wrap items-center gap-1.5">
              {visibleCurrencies.map((cid) => {
                const meta = CURRENCY_META[cid];
                const val = state.currencies[cid] ?? 0;
                const rate = getCurrencyPassiveRate(cid);
                return (
                  <div
                    key={cid}
                    title={`${meta.name}: ${meta.description}`}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 tabular-nums ${meta.badgeBgClass}`}
                  >
                    <span>{meta.symbol}</span>
                    <span>{formatNumber(val, fmt)}</span>
                    <span className="opacity-75 text-[10px]">
                      {meta.shortName}
                    </span>
                    {rate > 0 && (
                      <span className="text-[10px] font-mono opacity-80 hidden xl:inline">
                        (+{formatNumber(rate, fmt, 1)}/с)
                      </span>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  handleUpdateSettings({ muted: !state.settings.muted })
                }
                title={
                  state.settings.muted ? 'Включить звук' : 'Выключить звук'
                }
                className="p-2 rounded-xl sci-subtle hover:bg-indigo-500/20 transition"
              >
                {state.settings.muted ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-cyan-500 dark:text-cyan-300" />
                )}
              </button>
            </div>
          </div>

          {/* Navigation Bar */}
          <nav className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <NavTabButton
              active={activeTab === 'core'}
              onClick={() => setActiveTab('core')}
              icon={<Zap className="w-4 h-4" />}
              label="Ядро"
            />

            {state.unlocked.upgrades ? (
              <NavTabButton
                active={activeTab === 'upgrades'}
                onClick={() => setActiveTab('upgrades')}
                icon={<Network className="w-4 h-4" />}
                label="Прокачки"
                badge={affordableCoreCount > 0 ? affordableCoreCount : undefined}
              />
            ) : (
              <div
                title="Накопи 10 Поинтов, чтобы разблокировать Древо Прокачек!"
                className="px-3.5 py-2 rounded-xl text-xs font-semibold sci-subtle opacity-60 flex items-center gap-1.5 shrink-0 cursor-not-allowed"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Прокачки (10 PT)</span>
              </div>
            )}

            {state.unlocked.prestige && (
              <NavTabButton
                active={activeTab === 'prestige'}
                onClick={() => setActiveTab('prestige')}
                icon={<Crown className="w-4 h-4" />}
                label="Престиж"
                badge={
                  derived.pendingPrestigeShards > 0
                    ? `+${formatNumber(derived.pendingPrestigeShards, fmt)}`
                    : affordablePrestigeCount > 0
                    ? affordablePrestigeCount
                    : undefined
                }
              />
            )}

            {state.unlocked.rng ? (
              <NavTabButton
                active={activeTab === 'rng'}
                onClick={() => setActiveTab('rng')}
                icon={<Dices className="w-4 h-4" />}
                label="RNG Аур"
                badge={state.pendingAuraId ? '!' : undefined}
              />
            ) : state.unlocked.prestige ? (
              <div
                onClick={() => setActiveTab('prestige')}
                title="Разблокируется в Древе Престижа (3 PS)"
                className="px-3.5 py-2 rounded-xl text-xs font-semibold sci-subtle opacity-70 hover:opacity-100 flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>RNG (3 PS в Престиже)</span>
              </div>
            ) : null}

            {state.unlocked.modules && (
              <NavTabButton
                active={activeTab === 'modules'}
                onClick={() => setActiveTab('modules')}
                icon={<Atom className="w-4 h-4" />}
                label="Модули и Кузница"
              />
            )}

            <NavTabButton
              active={activeTab === 'achievements'}
              onClick={() => setActiveTab('achievements')}
              icon={<Award className="w-4 h-4" />}
              label="Достижения"
            />

            <NavTabButton
              active={activeTab === 'settings'}
              onClick={() => setActiveTab('settings')}
              icon={<SettingsIcon className="w-4 h-4" />}
              label="Настройки"
            />
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {activeTab === 'core' && (
          <CoreStage
            state={state}
            derived={derived}
            comboRatio={comboRatio}
            comboCount={comboCount}
            floatingPopups={floatingPopups}
            anomalies={anomalies}
            affordableUpgradesCount={affordableCoreCount}
            onCoreClick={handleCoreClick}
            onCollectAnomaly={handleCollectAnomaly}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'upgrades' && state.unlocked.upgrades && (
          <UpgradeTreeCanvas
            state={state}
            nodes={CORE_TREE_NODES}
            levels={state.coreTree}
            currencies={state.currencies}
            numberFormat={fmt}
            onBuyNode={(id, mode) => handleBuyTreeNode('core', id, mode)}
            title="Древо Прокачек Ядра Setiss"
            subtitle={`${CORE_TREE_NODES.length} узлов развития, гибридные многовалютные прокачки, вечные узлы и условия Престижа`}
            headerRight={
              (state.prestigeTree['p_autobuy_core'] ?? 0) >= 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      autoBuyCoreUpgrades: !prev.autoBuyCoreUpgrades,
                    }))
                  }
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
                    state.autoBuyCoreUpgrades
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-600 dark:text-emerald-300'
                      : 'sci-subtle text-[var(--text-secondary)]'
                  }`}
                >
                  <Bot className="w-4 h-4" />
                  Авто-покупка: {state.autoBuyCoreUpgrades ? 'ВКЛ' : 'ВЫКЛ'}
                </button>
              ) : undefined
            }
          />
        )}

        {activeTab === 'prestige' && state.unlocked.prestige && (
          <PrestigeView
            state={state}
            derived={derived}
            onPerformPrestige={handlePerformPrestige}
            onBuyPrestigeNode={(id, mode) =>
              handleBuyTreeNode('prestige', id, mode)
            }
          />
        )}

        {activeTab === 'rng' && state.unlocked.rng && (
          <RngView
            state={state}
            derived={derived}
            onRollLanded={handleRollLanded}
            onDecisionEquip={handleDecisionEquip}
            onDecisionSkip={handleDecisionSkip}
            onToggleAutoRoll={() =>
              setState((prev) => ({
                ...prev,
                autoRollActive: !prev.autoRollActive,
              }))
            }
            onToggleFastRoll={() =>
              handleUpdateRngSettings({
                fastRollAnimation: !state.settings.rng.fastRollAnimation,
              })
            }
            onToggleAuraRule={handleToggleAuraRule}
            onOpenRngSettings={() => {
              setSettingsFocus('rng');
              setActiveTab('settings');
            }}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'modules' && state.unlocked.modules && (
          <WorkshopView
            state={state}
            derived={derived}
            onBuyModule={handleBuyModule}
            onForgeRecipe={handleForgeRecipe}
            onBuyLuckPotion={handleBuyLuckPotion}
            onBuyCoreSurge={handleBuyCoreSurge}
            onBuyQuantumStorm={handleBuyQuantumStorm}
          />
        )}

        {activeTab === 'achievements' && <AchievementsView state={state} />}

        {activeTab === 'settings' && (
          <SettingsView
            state={state}
            focusSection={settingsFocus}
            onClearFocus={() => setSettingsFocus(null)}
            onUpdateSettings={handleUpdateSettings}
            onSetAuraRule={handleSetAuraRule}
            onBulkSetAuraRules={handleBulkSetAuraRules}
            onUpdateRngSettings={handleUpdateRngSettings}
            onManualSave={() => saveGameToStorage(state)}
            onExportSave={handleExportSave}
            onImportSave={handleImportSave}
            onHardReset={handleHardReset}
          />
        )}
      </main>
    </div>
  );
};

const NavTabButton: React.FC<{
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: string | number;
}> = ({ active, onClick, icon, label, badge }) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition ${
      active
        ? 'sci-btn-primary'
        : 'sci-subtle text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
    }`}
  >
    {icon}
    <span>{label}</span>
    {badge !== undefined && (
      <span
        className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
          active
            ? 'bg-white/25 text-white'
            : 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300'
        }`}
      >
        {badge}
      </span>
    )}
  </button>
);

export default App;
