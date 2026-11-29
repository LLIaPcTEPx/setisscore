import { ACHIEVEMENTS } from '../data/achievements';
import { AURAS, AURA_MAP } from '../data/auras';
import { PRESTIGE_TREE_MAP } from '../data/prestigeUpgrades';
import { CORE_TREE_MAP } from '../data/upgrades';
import { countSolvedSecrets } from '../data/secrets';
import { MODULE_UPGRADES } from '../data/workshopUpgrades';
import {
  AuraDef,
  BuyAmountMode,
  CostItem,
  CurrencyId,
  GameSettings,
  GameState,
  NodeRequirement,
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
    showFps: false,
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
    version: 3,
    floor: 1,
    floor2Unlocked: false,
    floor2Tree: {},
    secrets: {},
    secretFlags: {},
    floor2Achievements: {},
    grandSecretArmed: false,
    currencies: {
      points: 0,
      coreEnergy: 0,
      prestigeShards: 0,
      aetherCrystals: 0,
      auraEssence: 0,
      quantumPlasma: 0,
      starlightIngots: 0,
      voidCores: 0,
      ash: 0,
    },
    unlocked: {
      upgrades: false,
      coreEnergy: false,
      prestige: false,
      aetherCrystals: false,
      rng: false,
      auraEssence: false,
      quantumPlasma: false,
      starlightIngots: false,
      voidCores: false,
      modules: false,
    },
    coreTree: {},
    prestigeTree: {},
    moduleUpgrades: {},
    overchargeProgress: 0,
    overchargeBuffRemaining: 0,
    luckPotionRemaining: 0,
    coreSurgeRemaining: 0,
    quantumStormRemaining: 0,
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
      totalIngotsForged: 0,
      totalVoidCoresForged: 0,
      playTimeSec: 0,
      shadowClicks: 0,
      totalAshEarned: 0,
    },
    settings: createDefaultSettings(),
    lastSavedAt: Date.now(),
  };
}

export interface ComputedCost {
  currency: CurrencyId;
  amount: number;
}

export function getComputedCosts(
  costs: CostItem[],
  level: number
): ComputedCost[] {
  return costs.map((c) => ({
    currency: c.currency,
    amount: Math.max(1, Math.floor(c.baseCost * Math.pow(c.costScale, level))),
  }));
}

export function canAffordCosts(
  costs: CostItem[],
  level: number,
  currencies: Record<CurrencyId, number>
): boolean {
  const computed = getComputedCosts(costs, level);
  return computed.every((c) => (currencies[c.currency] ?? 0) >= c.amount);
}

export function calculateBulkPurchase(
  costs: CostItem[],
  currentLevel: number,
  maxLevel: number,
  mode: BuyAmountMode,
  currencies: Record<CurrencyId, number>
): { count: number; nextBalance: Record<CurrencyId, number>; previewCosts: ComputedCost[] } {
  const balance = { ...currencies };
  const targetLevels =
    mode === 'max'
      ? maxLevel - currentLevel
      : Math.min(mode, maxLevel - currentLevel);

  if (targetLevels <= 0) {
    return {
      count: 0,
      nextBalance: balance,
      previewCosts: getComputedCosts(costs, currentLevel),
    };
  }

  let bought = 0;
  const totalPreview: Record<CurrencyId, number> = {} as Record<CurrencyId, number>;

  for (let i = 0; i < targetLevels; i++) {
    const stepCosts = getComputedCosts(costs, currentLevel + i);
    const affordable = stepCosts.every(
      (sc) => (balance[sc.currency] ?? 0) >= sc.amount
    );
    if (!affordable) {
      if (bought === 0 && mode !== 'max') {
        // Show total cost of requested batch (or 1st level if mode===1)
        for (const sc of stepCosts) {
          totalPreview[sc.currency] = (totalPreview[sc.currency] ?? 0) + sc.amount;
        }
      }
      break;
    }
    for (const sc of stepCosts) {
      balance[sc.currency] = (balance[sc.currency] ?? 0) - sc.amount;
      totalPreview[sc.currency] = (totalPreview[sc.currency] ?? 0) + sc.amount;
    }
    bought += 1;
  }

  const previewCosts: ComputedCost[] =
    bought > 0
      ? costs.map((c) => ({
          currency: c.currency,
          amount: totalPreview[c.currency] ?? 0,
        }))
      : getComputedCosts(costs, currentLevel);

  return { count: bought, nextBalance: balance, previewCosts };
}

export interface RequirementEvaluation {
  met: boolean;
  current: number;
  target: number;
  label: string;
}

export function evaluateRequirement(
  req: NodeRequirement,
  state: GameState
): RequirementEvaluation {
  let current = 0;
  switch (req.type) {
    case 'prestiges':
      current = state.stats.totalPrestiges;
      break;
    case 'overcharges':
      current = state.stats.totalCoreOvercharges;
      break;
    case 'rolls':
      current = state.stats.totalRolls;
      break;
    case 'discoveredAuras':
      current = Object.keys(state.discoveredAuras).length;
      break;
    case 'bestAuraRarity':
      current = state.stats.bestAuraRarity;
      break;
    case 'crystalsClicked':
      current = state.stats.totalCrystalsClicked;
      break;
    case 'totalClicks':
      current = state.stats.totalClicks;
      break;
    case 'secrets':
      current = countSolvedSecrets(state);
      break;
  }
  return {
    met: current >= req.target,
    current,
    target: req.target,
    label: req.label,
  };
}

export function areRequirementsMet(
  reqs: NodeRequirement[] | undefined,
  state: GameState
): boolean {
  if (!reqs || reqs.length === 0) return true;
  return reqs.every((r) => evaluateRequirement(r, state).met);
}

export function isTreeNodeParentUnlocked(
  node: TreeNodeDef,
  levels: Record<string, number>
): boolean {
  if (node.parents.length === 0) return true;
  return node.parents.every((pid) => (levels[pid] ?? 0) >= 1);
}

export function isTreeNodeUnlocked(
  node: TreeNodeDef,
  levels: Record<string, number>,
  state?: GameState
): boolean {
  if (!isTreeNodeParentUnlocked(node, levels)) return false;
  if (state && !areRequirementsMet(node.requirements, state)) return false;
  return true;
}

export function isTreeNodeVisible(
  node: TreeNodeDef,
  levels: Record<string, number>,
  nodeMap: Record<string, TreeNodeDef>
): boolean {
  if (node.parents.length === 0) return true;
  if (isTreeNodeParentUnlocked(node, levels)) return true;
  return node.parents.some((pid) => {
    const parent = nodeMap[pid];
    return parent ? isTreeNodeParentUnlocked(parent, levels) : false;
  });
}

export interface DerivedStats {
  pointsPerClick: number;
  pointsPerSec: number;
  critChance: number;
  critMultiplier: number;
  comboMaxBonus: number;
  coreEnergyPerSec: number;
  overchargeFillPerClick: number;
  overchargeMultiplier: number;
  overchargeDurationSec: number;
  overchargeEnergyBurst: number;
  quantumPlasmaPerSec: number;
  starlightIngotsPerSec: number;
  forgeYieldMult: number;
  prestigeShardMult: number;
  pendingPrestigeShards: number;
  nextPrestigeShardAtPoints: number;
  crystalGainMult: number;
  crystalBaseBonus: number;
  autoClicksPerSec: number;
  rngLuck: number;
  rngCooldownMs: number;
  rngSpinDurationMs: number;
  rngRollsPerSpin: number;
  essenceGainMult: number;
  equippedAura: AuraDef | null;
  auraAmpMult: number;
  globalPointsMult: number;
  ashPerClick: number;
  ashPerSec: number;
  shadowCritChance: number;
  shadowCritMultiplier: number;
  ashSecretFlat: number;
  ashSecretMult: number;
  echoPointsPct: number;
  echoPrestigePct: number;
}

export function computeDerivedStats(
  state: GameState,
  comboRatio = 0
): DerivedStats {
  const ct = state.coreTree;
  const pt = state.prestigeTree;
  const mu = state.moduleUpgrades;
  const st2 = state.floor2Tree;

  const equippedAura = state.equippedAuraId
    ? AURA_MAP[state.equippedAuraId] ?? null
    : null;
  const auraAmpMult =
    1 +
    (mu['m_altar_aura_amp'] ?? 0) * 0.25 +
    (pt['p_aura_overlord'] ?? 0) * 0.3;

  const ampAuraMult = (raw?: number) => {
    if (!raw || raw <= 1) return 1;
    return 1 + (raw - 1) * auraAmpMult;
  };

  // Achievements bonuses
  let achPointsMult = 1;
  let achLuckMult = 1;
  let achPrestigeMult = 1;
  let achEnergyMult = 1;
  for (const ach of ACHIEVEMENTS) {
    if (!state.achievements[ach.id]) continue;
    switch (ach.id) {
      case 'ach_first_10':
      case 'ach_clicks_100':
        achPointsMult *= 1.05;
        break;
      case 'ach_core_energy':
        achPointsMult *= 1.08;
        break;
      case 'ach_clicks_1000':
      case 'ach_crystals':
        achPointsMult *= 1.1;
        break;
      case 'ach_overcharge_15':
        achPointsMult *= 1.1;
        achEnergyMult *= 1.1;
        break;
      case 'ach_prestige_1':
      case 'ach_rare_aura':
        achPointsMult *= 1.12;
        break;
      case 'ach_rng_unlock':
        achLuckMult *= 1.1;
        break;
      case 'ach_rolls_50':
        achLuckMult *= 1.12;
        break;
      case 'ach_rolls_250':
        achLuckMult *= 1.2;
        break;
      case 'ach_mythic_aura':
        achPointsMult *= 1.18;
        achLuckMult *= 1.18;
        break;
      case 'ach_prestige_5':
        achPrestigeMult *= 1.15;
        break;
      case 'ach_quantum_plasma':
      case 'ach_points_1b':
        achPointsMult *= 1.15;
        break;
      case 'ach_starlight_forge':
        achPrestigeMult *= 1.2;
        break;
      case 'ach_prestige_12':
        achPrestigeMult *= 1.25;
        achPointsMult *= 1.25;
        break;
      case 'ach_celestial_aura':
        achPointsMult *= 1.3;
        achLuckMult *= 1.3;
        break;
      case 'ach_void_core':
        achPointsMult *= 1.35;
        achPrestigeMult *= 1.35;
        break;
      case 'ach_points_1t':
        achPointsMult *= 1.4;
        break;
    }
  }

  const discoveredCount = Object.keys(state.discoveredAuras).length;
  const secondaryCosmicMult =
    Math.pow(1.5, ct['c_cosmic_citadel'] ?? 0) *
    Math.pow(1.5, mu['m_void_reliquary'] ?? 0);

  // Global Points Multiplier
  let globalPointsMult = 1;
  globalPointsMult *= Math.pow(1.45, ct['c_sync_flow'] ?? 0);
  globalPointsMult *= Math.pow(1.28, ct['c_pre_reactor'] ?? 0);
  globalPointsMult *= Math.pow(1.6, ct['c_reactor_stabilizer'] ?? 0);
  globalPointsMult *= Math.pow(1.85, ct['c_crystal_resonator'] ?? 0);
  globalPointsMult *= Math.pow(2.8, ct['c_quantum_cascade'] ?? 0);
  globalPointsMult *= Math.pow(1.38, ct['c_matter_comp'] ?? 0);
  globalPointsMult *= Math.pow(1.5, ct['c_core_accel'] ?? 0);
  globalPointsMult *= Math.pow(1.55, ct['c_gravity_well'] ?? 0);
  globalPointsMult *= Math.pow(1.45, ct['c_core_resonance'] ?? 0);
  globalPointsMult *= Math.pow(2.2, ct['c_mega_core'] ?? 0);
  globalPointsMult *= Math.pow(2.65, ct['c_hyper_rift'] ?? 0);
  globalPointsMult *= Math.pow(3.5, ct['c_starlight_bridge'] ?? 0);
  globalPointsMult *= Math.pow(2.4, ct['c_aura_conduit'] ?? 0);
  globalPointsMult *= Math.pow(4.5, ct['c_cosmic_citadel'] ?? 0);
  globalPointsMult *= Math.pow(8.0, ct['c_monolith_eternity'] ?? 0);
  globalPointsMult *= Math.pow(4.0, ct['c_godhand_core'] ?? 0);

  // Energy Synergy
  const energySynergyLvl = ct['c_energy_synergy'] ?? 0;
  if (energySynergyLvl > 0) {
    const ce = Math.max(0, state.currencies.coreEnergy);
    globalPointsMult *= 1 + Math.log10(1 + ce) * 0.48 * energySynergyLvl;
  }

  // Prestige Tree global multipliers
  globalPointsMult *= Math.pow(2.35, pt['p_root'] ?? 0);
  globalPointsMult *= Math.pow(2.0, pt['p_hybrid_overdrive'] ?? 0);
  globalPointsMult *= Math.pow(6.0, pt['p_void_ascension'] ?? 0);

  const indexMasteryLvl = pt['p_index_mastery'] ?? 0;
  if (indexMasteryLvl > 0) {
    globalPointsMult *= 1 + discoveredCount * 0.2 * indexMasteryLvl;
  }
  const singEngineLvl = pt['p_singularity_engine'] ?? 0;
  if (singEngineLvl > 0) {
    globalPointsMult *= 1 + state.stats.totalPrestiges * 0.28 * singEngineLvl;
  }

  // Modules global
  globalPointsMult *= Math.pow(1.6, mu['m_crystal_points'] ?? 0);
  globalPointsMult *= Math.pow(3.0, mu['m_void_reliquary'] ?? 0);

  // Aura & Achievements
  globalPointsMult *= ampAuraMult(equippedAura?.bonuses.pointsMult);
  globalPointsMult *= achPointsMult;

  // Echo of the Second Floor (ЭТАЖ 2 тихо баффает ЭТАЖ 1)
  const echoClickLvl = st2['s_echo_click'] ?? 0;
  const echoGlobalLvl = st2['s_echo_global'] ?? 0;
  const echoCrownLvl = st2['s_echo_crown'] ?? 0;
  const echoPrestigeLvl = st2['s_echo_prestige'] ?? 0;
  const echoPointsPct =
    0.12 * echoClickLvl + 0.15 * echoGlobalLvl + 0.35 * echoCrownLvl;
  const echoPrestigePct = 0.25 * echoPrestigeLvl;
  globalPointsMult *= 1 + echoPointsPct;

  // Active Buffs
  const overchargeMultiplier = 2 + (mu['m_overcharge_power'] ?? 0) * 0.65;
  if (state.overchargeBuffRemaining > 0) {
    globalPointsMult *= overchargeMultiplier;
  }
  if (state.coreSurgeRemaining > 0) {
    globalPointsMult *= 3;
  }
  if (state.quantumStormRemaining > 0) {
    globalPointsMult *= 5;
  }

  // Combo
  const comboLvl = ct['c_combo'] ?? 0;
  const comboMaxBonus = comboLvl * 0.35;
  const activeComboMult = 1 + Math.max(0, Math.min(1, comboRatio)) * comboMaxBonus;

  // Passive Points/sec
  const basePassive =
    (ct['c_auto_drone'] ?? 0) * 2.5 +
    (ct['c_drone_overclock'] ?? 0) * 10 +
    (ct['c_satellite'] ?? 0) * 45 +
    (ct['c_orbital_ring'] ?? 0) * 1200;

  let passiveMult = 1;
  passiveMult *= Math.pow(1.35, ct['c_auto_mult'] ?? 0);
  passiveMult *= Math.pow(1.52, ct['c_reactor_feed'] ?? 0);
  passiveMult *= Math.pow(1.75, ct['c_swarm_matrix'] ?? 0);
  passiveMult *= Math.pow(2.15, ct['c_prestige_beacon'] ?? 0);
  passiveMult *= Math.pow(2.2, ct['c_crystal_pylon'] ?? 0);
  passiveMult *= Math.pow(2.75, ct['c_dyson_sphere'] ?? 0);
  passiveMult *= Math.pow(4.2, ct['c_galactic_loom'] ?? 0);
  passiveMult *= Math.pow(1.65, mu['m_quantum_collider_amp'] ?? 0);
  passiveMult *= ampAuraMult(equippedAura?.bonuses.passiveMult);

  const pointsPerSec = basePassive * passiveMult * globalPointsMult;

  // Click Points
  const baseClick =
    1 + (ct['c_root'] ?? 0) * 1.5 + (ct['c_click_flat'] ?? 0) * 8;
  let clickMult = 1;
  clickMult *= Math.pow(1.32, ct['c_click_mult'] ?? 0);
  clickMult *= Math.pow(1.48, ct['c_click_momentum'] ?? 0);
  clickMult *= Math.pow(2.1, ct['c_prestige_blade'] ?? 0);
  clickMult *= Math.pow(1.75, ct['c_hyper_click'] ?? 0);
  clickMult *= Math.pow(2.0, ct['c_aether_lance'] ?? 0);
  clickMult *= Math.pow(2.6, ct['c_plasma_cleaver'] ?? 0);
  clickMult *= Math.pow(1.45, mu['m_energy_to_click'] ?? 0);
  clickMult *= ampAuraMult(equippedAura?.bonuses.clickMult);

  const passiveToClickShare = (ct['c_passive_to_click'] ?? 0) * 0.04;
  const pointsPerClick =
    baseClick * clickMult * globalPointsMult * activeComboMult +
    pointsPerSec * passiveToClickShare;

  // Crit
  const critChance = Math.min(
    0.8,
    (ct['c_crit_chance'] ?? 0) * 0.05 + (equippedAura?.bonuses.critChanceAdd ?? 0)
  );
  const critMultiplier =
    4 +
    (ct['c_crit_power'] ?? 0) * 1.5 +
    (ct['c_aether_lance'] ?? 0) * 2.0 +
    (equippedAura?.bonuses.critMultAdd ?? 0);

  // Core Energy (CE)
  const energyUnlocked =
    state.unlocked.coreEnergy ||
    (ct['c_unlock_energy'] ?? 0) >= 1 ||
    (pt['p_keep_reactor'] ?? 0) >= 1;

  let ceMult = 1;
  ceMult *= Math.pow(1.35, ct['c_overcharge_amp'] ?? 0);
  ceMult *= Math.pow(1.4, ct['c_reactor_stabilizer'] ?? 0);
  ceMult *= Math.pow(1.6, ct['c_plasma_dynamo'] ?? 0);
  ceMult *= Math.pow(1.22, ct['c_core_resonance'] ?? 0);
  ceMult *= Math.pow(1.5, ct['c_galactic_loom'] ?? 0);
  ceMult *= Math.pow(1.45, pt['p_energy_retention'] ?? 0);
  ceMult *= secondaryCosmicMult;
  ceMult *= ampAuraMult(equippedAura?.bonuses.coreEnergyMult);
  ceMult *= achEnergyMult;
  if (singEngineLvl > 0) {
    ceMult *= 1 + state.stats.totalPrestiges * 0.12 * singEngineLvl;
  }

  const coreEnergyPerSec = energyUnlocked
    ? (ct['c_energy_gen'] ?? 0) * 1.6 * ceMult
    : 0;
  const overchargeFillPerClick = energyUnlocked
    ? 5.5 * (1 + (ct['c_energy_gen'] ?? 0) * 0.2)
    : 0;
  const overchargeDurationSec = 8 + (mu['m_overcharge_duration'] ?? 0) * 2;
  const overchargeEnergyBurst = Math.max(
    10,
    Math.floor(12 * (1 + (mu['m_overcharge_duration'] ?? 0) * 0.25) * ceMult)
  );

  // Quantum Plasma (QP)
  const plasmaUnlocked =
    state.unlocked.quantumPlasma || (ct['c_unlock_plasma'] ?? 0) >= 1;
  let qpMult = 1;
  qpMult *= Math.pow(1.4, ct['c_quantum_cascade'] ?? 0);
  qpMult *= Math.pow(1.55, pt['p_plasma_boost'] ?? 0);
  qpMult *= Math.pow(1.5, mu['m_quantum_collider_amp'] ?? 0);
  qpMult *= secondaryCosmicMult;
  qpMult *= ampAuraMult(equippedAura?.bonuses.plasmaMult);
  if (state.quantumStormRemaining > 0) {
    qpMult *= 3;
  }

  const baseQpRate = 0.25 + (ct['c_plasma_dynamo'] ?? 0) * 0.8;
  const quantumPlasmaPerSec = plasmaUnlocked ? baseQpRate * qpMult : 0;

  // Starlight Ingots (SI) & Forge
  const forgeUnlocked =
    state.unlocked.starlightIngots || (pt['p_unlock_forge'] ?? 0) >= 1;
  const forgeYieldMult =
    (1 + (pt['p_forge_efficiency'] ?? 0) * 0.5) *
    ampAuraMult(equippedAura?.bonuses.ingotMult) *
    secondaryCosmicMult;
  const starlightIngotsPerSec = forgeUnlocked
    ? (pt['p_auto_ingot'] ?? 0) * 0.05 * forgeYieldMult
    : 0;

  // Prestige Shards (PS)
  let prestigeShardMult = 1;
  prestigeShardMult *= 1 + (ct['c_hyper_rift'] ?? 0) * 0.18;
  prestigeShardMult *= 1 + (ct['c_shard_catalyst'] ?? 0) * 0.3;
  prestigeShardMult *= 1 + (ct['c_starlight_bridge'] ?? 0) * 0.35;
  prestigeShardMult *= Math.pow(2.0, ct['c_monolith_eternity'] ?? 0);
  prestigeShardMult *= 1 + (pt['p_shard_gain'] ?? 0) * 0.35;
  prestigeShardMult *= 1 + (pt['p_plasma_boost'] ?? 0) * 0.25;
  if ((pt['p_prestige_compound'] ?? 0) > 0) {
    prestigeShardMult *=
      1 + state.stats.totalPrestiges * 0.05 * (pt['p_prestige_compound'] ?? 0);
  }
  prestigeShardMult *= Math.pow(1.8, pt['p_void_ascension'] ?? 0);
  prestigeShardMult *= 1 + (mu['m_crystal_points'] ?? 0) * 0.15;
  prestigeShardMult *= Math.pow(1.4, mu['m_starlight_anvil'] ?? 0);
  prestigeShardMult *= secondaryCosmicMult;
  prestigeShardMult *= ampAuraMult(equippedAura?.bonuses.prestigeMult);
  prestigeShardMult *= achPrestigeMult;
  prestigeShardMult *= 1 + echoPrestigePct;

  const curPoints = state.currencies.points;
  const pendingPrestigeShards =
    curPoints < 40_000
      ? 0
      : Math.max(
          1,
          Math.floor(2 * Math.pow(curPoints / 50_000, 0.48) * prestigeShardMult)
        );

  const targetShards = pendingPrestigeShards + 1;
  const nextPrestigeShardAtPoints =
    pendingPrestigeShards === 0
      ? 40_000
      : Math.ceil(
          50_000 * Math.pow(targetShards / (2 * prestigeShardMult), 1 / 0.48)
        );

  // Crystals (AC)
  let crystalGainMult = 1 + (pt['p_crystal_magnet'] ?? 0) * 0.5;
  crystalGainMult *= 1 + (ct['c_crystal_resonator'] ?? 0) * 0.2;
  crystalGainMult *= secondaryCosmicMult;
  crystalGainMult *= ampAuraMult(equippedAura?.bonuses.crystalMult);
  const crystalBaseBonus = 1 + (mu['m_crystal_abundance'] ?? 0);

  // Auto-clicks
  const autoClicksPerSec = (pt['p_auto_clicker'] ?? 0) * 2;

  // RNG Luck & Multi-roll
  let luckAdditivePct = 0;
  luckAdditivePct += (pt['p_luck_boost'] ?? 0) * 40;
  luckAdditivePct += discoveredCount * 5 * indexMasteryLvl;
  luckAdditivePct += (pt['p_aura_overlord'] ?? 0) * 50;
  luckAdditivePct += (ct['c_aura_conduit'] ?? 0) * 25;
  luckAdditivePct += (mu['m_crystal_luck'] ?? 0) * 35;
  luckAdditivePct += (equippedAura?.bonuses.luckAddPct ?? 0) * auraAmpMult;

  let rngLuck = 1 + luckAdditivePct / 100;
  rngLuck *= Math.pow(1.3, pt['p_hybrid_luck'] ?? 0);
  rngLuck *= Math.pow(1.8, pt['p_void_ascension'] ?? 0);
  rngLuck *= Math.pow(1.28, mu['m_altar_luck_mult'] ?? 0);
  rngLuck *= Math.pow(1.3, mu['m_starlight_anvil'] ?? 0);
  rngLuck *= achLuckMult;
  if (state.luckPotionRemaining > 0) {
    rngLuck *= 2.5;
  }

  const rngRollsPerSpin =
    (pt['p_triple_roll'] ?? 0) >= 1
      ? 3
      : (pt['p_multi_roll'] ?? 0) >= 1
      ? 2
      : 1;

  const speedPct =
    (pt['p_roll_speed'] ?? 0) * 22 +
    (mu['m_altar_roll_haste'] ?? 0) * 15 +
    (equippedAura?.bonuses.rollSpeedPct ?? 0);
  const speedFactor = 1 / (1 + speedPct / 100);
  const fastMode = state.settings.rng.fastRollAnimation ? 0.45 : 1;

  const rngSpinDurationMs = Math.max(300, Math.round(1600 * speedFactor * fastMode));
  const rngCooldownMs = Math.max(220, Math.round(850 * speedFactor));

  // Aura Essence (AE)
  let essenceGainMult = 1 + (pt['p_essence_extractor'] ?? 0) * 0.75;
  essenceGainMult *= 1 + (mu['m_altar_roll_haste'] ?? 0) * 0.3;
  essenceGainMult *= secondaryCosmicMult;
  essenceGainMult *= ampAuraMult(equippedAura?.bonuses.essenceMult);

  // ЭТАЖ 2 — тень сама по себе (не сбрасывается Престижем)
  const ashClickFlat =
    1 + // базовый 1 Пепел за клик — иначе ЭТАЖ 2 нельзя начать
    (st2['s_root'] ?? 0) +
    (st2['s_ash_fang'] ?? 0) +
    (st2['s_silent_motor'] ?? 0);
  const ashClickMult =
    Math.pow(1.5, st2['s_umbral_focus'] ?? 0) *
    Math.pow(2.1, st2['s_void_maw'] ?? 0) *
    Math.pow(3, st2['s_null_crown'] ?? 0) *
    Math.pow(4, st2['s_grand_memory'] ?? 0);
  const ashPerClick = ashClickFlat * ashClickMult;
  const ashPerSec =
    (st2['s_soot_drones'] ?? 0) * 1 +
    (st2['s_ash_fountain'] ?? 0) * 4 +
    (st2['s_black_reactor'] ?? 0) * 18 +
    (st2['s_ember_swarm'] ?? 0) * 60 +
    (st2['s_silent_motor'] ?? 0) * 2;
  const shadowCritChance = Math.min(0.5, (st2['s_crit_vein'] ?? 0) * 0.08);
  const shadowCritMultiplier = 3 + (st2['s_pale_hand'] ?? 0);
  const ashSecretFlat =
    (st2['s_ink_script'] ?? 0) * 8 +
    (st2['s_grave_pollen'] ?? 0) * 10 +
    (st2['s_void_lexicon'] ?? 0) * 25 +
    (st2['s_librarian'] ?? 0) * 60;
  const ashSecretMult =
    Math.pow(1.5, st2['s_ars_tenebrae'] ?? 0) *
    Math.pow(2, st2['s_dark_alchemy'] ?? 0);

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
    quantumPlasmaPerSec,
    starlightIngotsPerSec,
    forgeYieldMult,
    prestigeShardMult,
    pendingPrestigeShards,
    nextPrestigeShardAtPoints,
    crystalGainMult,
    crystalBaseBonus,
    autoClicksPerSec,
    rngLuck,
    rngCooldownMs,
    rngSpinDurationMs,
    rngRollsPerSpin,
    essenceGainMult,
    equippedAura,
    auraAmpMult,
    globalPointsMult,
    ashPerClick,
    ashPerSec,
    shadowCritChance,
    shadowCritMultiplier,
    ashSecretFlat,
    ashSecretMult,
    echoPointsPct,
    echoPrestigePct,
  };
}

export function shouldAutoSkipAura(aura: AuraDef, state: GameState): boolean {
  const rngCfg = state.settings.rng;

  if (rngCfg.alwaysKeepUndiscovered && !state.discoveredAuras[aura.id]) {
    return false;
  }

  if (rngCfg.protectRarerThanEquipped) {
    const equipped = state.equippedAuraId ? AURA_MAP[state.equippedAuraId] : null;
    if (!equipped && aura.rarity >= 38) {
      return false;
    }
    if (equipped && aura.rarity > equipped.rarity) {
      return false;
    }
  }

  return rngCfg.auraRules[aura.id] === 'skip';
}

export function getAuraEssenceYield(aura: AuraDef, mult: number): number {
  const base = Math.max(1, Math.round(1 + Math.log2(Math.max(1, aura.rarity)) * 1.4));
  return Math.max(1, Math.floor(base * mult));
}

export interface NextCurrencyGoal {
  currencyId: CurrencyId;
  progressPct: number;
  label: string;
}

export function getNextCurrencyGoal(state: GameState): NextCurrencyGoal | null {
  if (!state.unlocked.coreEnergy) {
    const pct = Math.min(100, (state.currencies.points / 2500) * 100);
    return {
      currencyId: 'coreEnergy',
      progressPct: pct,
      label: 'Реактор Перегрузки (2 500 PT)',
    };
  }
  if (!state.unlocked.prestige) {
    const ptPct = Math.min(1, state.currencies.points / 50_000);
    const cePct = Math.min(1, state.currencies.coreEnergy / 120);
    return {
      currencyId: 'prestigeShards',
      progressPct: ((ptPct + cePct) / 2) * 100,
      label: 'Врата Престижа (50K PT + 120 CE)',
    };
  }
  if (!state.unlocked.aetherCrystals) {
    const pPct = Math.min(1, state.stats.totalPrestiges / 2);
    const ptPct = Math.min(1, state.currencies.points / 500_000);
    return {
      currencyId: 'aetherCrystals',
      progressPct: (pPct * 0.6 + ptPct * 0.4) * 100,
      label: `Эфирный Сканер (Престижи: ${state.stats.totalPrestiges}/2)`,
    };
  }
  if (!state.unlocked.auraEssence) {
    const pPct = Math.min(1, state.stats.totalPrestiges / 3);
    const rPct = Math.min(1, state.stats.totalRolls / 15);
    return {
      currencyId: 'auraEssence',
      progressPct: (pPct * 0.5 + rPct * 0.5) * 100,
      label: `Экстрактор Эссенции (Престиж ${state.stats.totalPrestiges}/3, RNG ${state.stats.totalRolls}/15)`,
    };
  }
  if (!state.unlocked.quantumPlasma) {
    const pPct = Math.min(1, state.stats.totalPrestiges / 5);
    return {
      currencyId: 'quantumPlasma',
      progressPct: pPct * 100,
      label: `Квантовый Коллайдер (Престижи: ${state.stats.totalPrestiges}/5)`,
    };
  }
  if (!state.unlocked.starlightIngots) {
    const pPct = Math.min(1, state.stats.totalPrestiges / 8);
    return {
      currencyId: 'starlightIngots',
      progressPct: pPct * 100,
      label: `Звёздная Кузница (Престижи: ${state.stats.totalPrestiges}/8)`,
    };
  }
  if (!state.unlocked.voidCores) {
    const pPct = Math.min(1, state.stats.totalPrestiges / 12);
    return {
      currencyId: 'voidCores',
      progressPct: pPct * 100,
      label: `Разлом Пустоты (Престижи: ${state.stats.totalPrestiges}/12)`,
    };
  }
  return null;
}

export { CORE_TREE_MAP, PRESTIGE_TREE_MAP, MODULE_UPGRADES };
