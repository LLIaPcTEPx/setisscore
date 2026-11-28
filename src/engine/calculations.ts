import { ACHIEVEMENTS } from '../data/achievements';
import { AURAS, AURA_MAP } from '../data/auras';
import { PRESTIGE_TREE_MAP } from '../data/prestigeUpgrades';
import { CORE_TREE_MAP } from '../data/upgrades';
import { MODULE_UPGRADES } from '../data/workshopUpgrades';
import {
  AuraDef,
  GameSettings,
  GameState,
  ModuleUpgradeDef,
  RngFilterAction,
  TreeNodeDef,
} from '../types/game';

export function createDefaultSettings(): GameSettings {
  const defaultAuraRules: Record<string, RngFilterAction> = {};
  for (const aura of AURAS) {
    defaultAuraRules[aura.id] = 'keep';
  }

  return {
    theme: 'system',
    graphicsQuality: 'high',
    floatingNumbers: true,
    screenShake: true,
    backgroundParticles: true,
    numberFormat: 'standard',
    masterVolume: 70,
    sfxVolume: 75,
    rngVolume: 85,
    ambientEnabled: false,
    ambientVolume: 35,
    muted: false,
    autoSaveIntervalSec: 10,
    offlineProgress: true,
    confirmPrestige: true,
    rng: {
      auraRules: defaultAuraRules,
      alwaysKeepUndiscovered: false,
      protectRarerThanEquipped: true,
      fastRollAnimation: false,
    },
  };
}

export function createInitialGameState(): GameState {
  return {
    version: 1,
    currencies: {
      points: 0,
      coreEnergy: 0,
      prestigeShards: 0,
      aetherCrystals: 0,
      auraEssence: 0,
    },
    unlocked: {
      upgrades: false,
      coreEnergy: false,
      aetherCrystals: false,
      prestige: false,
      rng: false,
      auraEssence: false,
      modules: false,
    },
    coreTree: {},
    prestigeTree: {},
    moduleUpgrades: {},
    overchargeProgress: 0,
    overchargeBuffRemaining: 0,
    luckPotionRemaining: 0,
    coreSurgeRemaining: 0,
    equippedAuraId: null,
    pendingAuraId: null,
    discoveredAuras: {},
    rollHistory: [],
    autoRollActive: false,
    autoBuyCoreUpgrades: false,
    achievements: {},
    stats: {
      totalClicks: 0,
      totalPointsEarned: 0,
      allTimePointsEarned: 0,
      highestPoints: 0,
      totalPrestiges: 0,
      totalPrestigeShardsEarned: 0,
      totalCoreOvercharges: 0,
      totalCrystalsClicked: 0,
      totalRolls: 0,
      bestAuraRarity: 0,
      playTimeSec: 0,
    },
    settings: createDefaultSettings(),
    lastSavedAt: Date.now(),
  };
}

export function getTreeNodeCost(node: TreeNodeDef, level: number): number {
  return Math.floor(node.baseCost * Math.pow(node.costScale, level));
}

export function getModuleCost(mod: ModuleUpgradeDef, level: number): number {
  return Math.floor(mod.baseCost * Math.pow(mod.costScale, level));
}

export function isTreeNodeUnlocked(
  node: TreeNodeDef,
  levels: Record<string, number>
): boolean {
  if (node.parents.length === 0) return true;
  return node.parents.every((pid) => (levels[pid] ?? 0) >= 1);
}

export function isTreeNodeVisible(
  node: TreeNodeDef,
  levels: Record<string, number>,
  nodeMap: Record<string, TreeNodeDef>
): boolean {
  if (node.parents.length === 0) return true;
  if (isTreeNodeUnlocked(node, levels)) return true;
  // Show locked silhouette 1 layer ahead if at least one parent is itself unlocked
  return node.parents.some((pid) => {
    const parent = nodeMap[pid];
    return parent ? isTreeNodeUnlocked(parent, levels) : false;
  });
}

export interface DerivedStats {
  pointsPerClick: number;
  pointsPerSec: number;
  critChance: number; // 0..1
  critMultiplier: number;
  comboMaxBonus: number; // e.g. 1.75 for +175%
  coreEnergyPerSec: number;
  overchargeFillPerClick: number;
  overchargeMultiplier: number;
  overchargeDurationSec: number;
  overchargeEnergyBurst: number;
  prestigeShardMult: number;
  pendingPrestigeShards: number;
  nextPrestigeShardAtPoints: number;
  crystalGainMult: number;
  crystalBaseBonus: number;
  autoClicksPerSec: number;
  rngLuck: number;
  rngCooldownMs: number;
  rngSpinDurationMs: number;
  essenceGainMult: number;
  equippedAura: AuraDef | null;
  auraAmpMult: number;
}

export function computeDerivedStats(
  state: GameState,
  comboRatio = 0
): DerivedStats {
  const ct = state.coreTree;
  const pt = state.prestigeTree;
  const mu = state.moduleUpgrades;

  const equippedAura = state.equippedAuraId
    ? AURA_MAP[state.equippedAuraId] ?? null
    : null;
  const auraAmpMult = 1 + (mu['m_altar_aura_amp'] ?? 0) * 0.25;

  // Helper to amplify positive multiplier > 1 from equipped aura
  const ampAuraMult = (raw?: number) => {
    if (!raw || raw <= 1) return 1;
    return 1 + (raw - 1) * auraAmpMult;
  };

  // Achievements bonuses
  let achPointsMult = 1;
  let achLuckMult = 1;
  let achPrestigeMult = 1;
  for (const ach of ACHIEVEMENTS) {
    if (state.achievements[ach.id]) {
      if (
        ach.id === 'ach_first_10' ||
        ach.id === 'ach_clicks_100' ||
        ach.id === 'ach_core_energy' ||
        ach.id === 'ach_crystals'
      ) {
        achPointsMult *= 1.05;
      } else if (ach.id === 'ach_prestige_1' || ach.id === 'ach_rare_aura' || ach.id === 'ach_points_1m') {
        achPointsMult *= 1.1;
      } else if (ach.id === 'ach_rng_unlock' || ach.id === 'ach_rolls_50') {
        achLuckMult *= 1.1;
      } else if (ach.id === 'ach_mythic_aura') {
        achPointsMult *= 1.15;
        achLuckMult *= 1.15;
      } else if (ach.id === 'ach_prestige_5') {
        achPrestigeMult *= 1.15;
      } else if (ach.id === 'ach_celestial_aura') {
        achPointsMult *= 1.25;
        achLuckMult *= 1.25;
      }
    }
  }

  const discoveredCount = Object.keys(state.discoveredAuras).length;

  // Global Points multiplier
  let globalPointsMult = 1;
  globalPointsMult *= Math.pow(1.5, ct['c_sync_flow'] ?? 0);
  globalPointsMult *= Math.pow(1.42, ct['c_matter_comp'] ?? 0);
  globalPointsMult *= Math.pow(1.6, ct['c_core_accel'] ?? 0);
  globalPointsMult *= Math.pow(1.5, ct['c_core_resonance'] ?? 0);
  globalPointsMult *= Math.pow(2.25, ct['c_mega_core'] ?? 0);
  globalPointsMult *= Math.pow(3.0, ct['c_hyper_rift'] ?? 0);

  // Energy synergy
  const energySynergyLvl = ct['c_energy_synergy'] ?? 0;
  if (energySynergyLvl > 0) {
    const ce = Math.max(0, state.currencies.coreEnergy);
    const synergyMult = 1 + Math.log10(1 + ce) * 0.45 * energySynergyLvl;
    globalPointsMult *= synergyMult;
  }

  // Prestige tree multipliers
  globalPointsMult *= Math.pow(2.5, pt['p_root'] ?? 0);
  const indexMasteryLvl = pt['p_index_mastery'] ?? 0;
  if (indexMasteryLvl > 0) {
    globalPointsMult *= 1 + discoveredCount * 0.18 * indexMasteryLvl;
  }
  const singEngineLvl = pt['p_singularity_engine'] ?? 0;
  if (singEngineLvl > 0) {
    globalPointsMult *= 1 + state.stats.totalPrestiges * 0.25 * singEngineLvl;
  }

  // Module multipliers
  globalPointsMult *= Math.pow(1.55, mu['m_crystal_points'] ?? 0);

  // Aura global points
  globalPointsMult *= ampAuraMult(equippedAura?.bonuses.pointsMult);

  // Achievements
  globalPointsMult *= achPointsMult;

  // Active Overcharge Buff
  const overchargeMultiplier = 2 + (mu['m_overcharge_power'] ?? 0) * 0.6;
  if (state.overchargeBuffRemaining > 0) {
    globalPointsMult *= overchargeMultiplier;
  }

  // Active Crystal Surge Buff
  if (state.coreSurgeRemaining > 0) {
    globalPointsMult *= 3;
  }

  // Combo bonus
  const comboLvl = ct['c_combo'] ?? 0;
  const comboMaxBonus = comboLvl * 0.35;
  const activeComboMult = 1 + Math.max(0, Math.min(1, comboRatio)) * comboMaxBonus;

  // Passive Points / sec
  const basePassive =
    (ct['c_auto_drone'] ?? 0) * 2.5 + (ct['c_satellite'] ?? 0) * 24;
  let passiveMult = 1;
  passiveMult *= Math.pow(1.38, ct['c_auto_mult'] ?? 0);
  passiveMult *= Math.pow(1.9, ct['c_swarm_matrix'] ?? 0);
  passiveMult *= ampAuraMult(equippedAura?.bonuses.passiveMult);

  const pointsPerSec = basePassive * passiveMult * globalPointsMult;

  // Click Points
  const baseClick = 1 + (ct['c_root'] ?? 0) * 1.5;
  let clickMult = 1;
  clickMult *= Math.pow(1.35, ct['c_click_mult'] ?? 0);
  clickMult *= Math.pow(1.8, ct['c_hyper_click'] ?? 0);
  clickMult *= Math.pow(1.45, mu['m_energy_to_click'] ?? 0);
  clickMult *= ampAuraMult(equippedAura?.bonuses.clickMult);

  const passiveToClickShare = (ct['c_crit_power'] ?? 0) * 0.04;
  const rawClick =
    baseClick * clickMult * globalPointsMult * activeComboMult +
    pointsPerSec * passiveToClickShare;

  // Keep exact 1 on fresh game
  const pointsPerClick = rawClick;

  // Crit
  const critChance = Math.min(
    0.75,
    (ct['c_crit_chance'] ?? 0) * 0.06 + (equippedAura?.bonuses.critChanceAdd ?? 0)
  );
  const critMultiplier =
    4 +
    (ct['c_crit_power'] ?? 0) * 1.5 +
    (equippedAura?.bonuses.critMultAdd ?? 0);

  // Core Energy
  const energyUnlocked =
    state.unlocked.coreEnergy ||
    (ct['c_unlock_energy'] ?? 0) >= 1 ||
    (pt['p_keep_reactor'] ?? 0) >= 1;

  let ceMult = Math.pow(1.25, ct['c_core_resonance'] ?? 0);
  ceMult *= ampAuraMult(equippedAura?.bonuses.coreEnergyMult);
  if (singEngineLvl > 0) {
    ceMult *= 1 + state.stats.totalPrestiges * 0.1 * singEngineLvl;
  }

  const coreEnergyPerSec = energyUnlocked
    ? (ct['c_energy_gen'] ?? 0) * 1.5 * ceMult
    : 0;
  const overchargeFillPerClick = energyUnlocked
    ? 6.5 * (1 + (ct['c_energy_gen'] ?? 0) * 0.25)
    : 0;
  const overchargeDurationSec = 8 + (mu['m_overcharge_duration'] ?? 0) * 2;
  const overchargeEnergyBurst = Math.max(
    5,
    Math.floor(8 * (1 + (mu['m_overcharge_duration'] ?? 0) * 0.25) * ceMult)
  );

  // Prestige Shards math
  let prestigeShardMult = 1;
  prestigeShardMult *= 1 + (ct['c_hyper_rift'] ?? 0) * 0.2;
  prestigeShardMult *= 1 + (pt['p_shard_gain'] ?? 0) * 0.35;
  prestigeShardMult *= 1 + (mu['m_crystal_points'] ?? 0) * 0.12;
  prestigeShardMult *= ampAuraMult(equippedAura?.bonuses.prestigeMult);
  prestigeShardMult *= achPrestigeMult;

  const curPoints = state.currencies.points;
  const pendingPrestigeShards =
    curPoints < 2000
      ? 0
      : Math.max(
          1,
          Math.floor(2 * Math.pow(curPoints / 2500, 0.52) * prestigeShardMult)
        );

  const targetShards = pendingPrestigeShards + 1;
  const nextPrestigeShardAtPoints =
    pendingPrestigeShards === 0
      ? 2000
      : Math.ceil(
          2500 *
            Math.pow(targetShards / (2 * prestigeShardMult), 1 / 0.52)
        );

  // Crystals
  let crystalGainMult = 1 + (pt['p_crystal_magnet'] ?? 0) * 0.5;
  crystalGainMult *= ampAuraMult(equippedAura?.bonuses.crystalMult);
  const crystalBaseBonus = 1 + (mu['m_crystal_abundance'] ?? 0);

  // Auto clicks
  const autoClicksPerSec = (pt['p_auto_clicker'] ?? 0) * 2;

  // RNG Luck
  let luckAdditivePct = 0;
  luckAdditivePct += (pt['p_luck_boost'] ?? 0) * 40;
  luckAdditivePct += discoveredCount * 4 * indexMasteryLvl;
  luckAdditivePct += (mu['m_crystal_luck'] ?? 0) * 30;
  luckAdditivePct += (equippedAura?.bonuses.luckAddPct ?? 0) * auraAmpMult;

  let rngLuck = 1 + luckAdditivePct / 100;
  rngLuck *= Math.pow(1.28, mu['m_altar_luck_mult'] ?? 0);
  rngLuck *= achLuckMult;
  if (state.luckPotionRemaining > 0) {
    rngLuck *= 2.5;
  }

  // RNG Speed
  const speedPct =
    (pt['p_roll_speed'] ?? 0) * 22 +
    (mu['m_altar_roll_haste'] ?? 0) * 15 +
    (equippedAura?.bonuses.rollSpeedPct ?? 0);
  const speedFactor = 1 / (1 + speedPct / 100);
  const fastMode = state.settings.rng.fastRollAnimation ? 0.45 : 1;

  const rngSpinDurationMs = Math.max(320, Math.round(1650 * speedFactor * fastMode));
  const rngCooldownMs = Math.max(250, Math.round(900 * speedFactor));

  // Aura Essence
  let essenceGainMult = 1 + (pt['p_essence_extractor'] ?? 0) * 0.75;
  essenceGainMult *= 1 + (mu['m_altar_roll_haste'] ?? 0) * 0.3;
  essenceGainMult *= ampAuraMult(equippedAura?.bonuses.essenceMult);

  return {
    pointsPerClick,
    pointsPerSec,
    critChance,
    critMultiplier,
    comboMaxBonus,
    coreEnergyPerSec,
    overchargeFillPerClick,
    overchargeMultiplier,
    overchargeDurationSec,
    overchargeEnergyBurst,
    prestigeShardMult,
    pendingPrestigeShards,
    nextPrestigeShardAtPoints,
    crystalGainMult,
    crystalBaseBonus,
    autoClicksPerSec,
    rngLuck,
    rngCooldownMs,
    rngSpinDurationMs,
    essenceGainMult,
    equippedAura,
    auraAmpMult,
  };
}

export function shouldAutoSkipAura(aura: AuraDef, state: GameState): boolean {
  const rngCfg = state.settings.rng;

  // Protect undiscovered if enabled
  if (rngCfg.alwaysKeepUndiscovered && !state.discoveredAuras[aura.id]) {
    return false;
  }

  // Protect rarer than currently equipped if enabled
  if (rngCfg.protectRarerThanEquipped) {
    const equipped = state.equippedAuraId ? AURA_MAP[state.equippedAuraId] : null;
    if (!equipped && aura.rarity >= 22) {
      return false;
    }
    if (equipped && aura.rarity > equipped.rarity) {
      return false;
    }
  }

  return rngCfg.auraRules[aura.id] === 'skip';
}

export function getAuraEssenceYield(aura: AuraDef, mult: number): number {
  const base = Math.max(1, Math.round(1 + Math.log2(Math.max(1, aura.rarity)) * 1.35));
  return Math.max(1, Math.floor(base * mult));
}

export { CORE_TREE_MAP, PRESTIGE_TREE_MAP, MODULE_UPGRADES };
