export type CurrencyId =
  | 'points'
  | 'coreEnergy'
  | 'prestigeShards'
  | 'aetherCrystals'
  | 'auraEssence';

export type ThemeMode = 'system' | 'light' | 'dark';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type NumberFormatMode = 'standard' | 'scientific';

export type TabId =
  | 'core'
  | 'upgrades'
  | 'prestige'
  | 'rng'
  | 'modules'
  | 'achievements'
  | 'settings';

export type TreeBranch =
  | 'center'
  | 'click'
  | 'auto'
  | 'energy'
  | 'prestige'
  | 'rng'
  | 'economy';

export interface TreeNodeDef {
  id: string;
  tree: 'core' | 'prestige';
  name: string;
  description: string;
  branch: TreeBranch;
  icon: string;
  x: number;
  y: number;
  parents: string[];
  maxLevel: number;
  currency: CurrencyId;
  baseCost: number;
  costScale: number;
  milestone?: boolean;
  badgeText?: string;
  effectLabel: (level: number) => string;
}

export type AuraTier =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'mythic'
  | 'celestial'
  | 'cosmic'
  | 'transcendent';

export type AuraVisualStyle =
  | 'pulse'
  | 'orbitals'
  | 'facets'
  | 'vortex'
  | 'hex'
  | 'frost'
  | 'lightning'
  | 'crescent'
  | 'clockwork'
  | 'astrolabe'
  | 'abyss'
  | 'seraph'
  | 'pulsar'
  | 'archon'
  | 'singularity'
  | 'absolute';

export interface AuraBonuses {
  pointsMult?: number;
  clickMult?: number;
  passiveMult?: number;
  critChanceAdd?: number;
  critMultAdd?: number;
  coreEnergyMult?: number;
  prestigeMult?: number;
  crystalMult?: number;
  essenceMult?: number;
  luckAddPct?: number;
  rollSpeedPct?: number;
  everyNthClick?: {
    n: number;
    mult: number;
    label: string;
  };
}

export interface AuraDef {
  id: string;
  name: string;
  subtitle: string;
  tier: AuraTier;
  rarity: number; // 1 in N
  primaryColor: string;
  secondaryColor: string;
  visualStyle: AuraVisualStyle;
  bonuses: AuraBonuses;
  abilitySummary: string;
}

export type RngFilterAction = 'keep' | 'skip';

export interface RngSettings {
  auraRules: Record<string, RngFilterAction>;
  alwaysKeepUndiscovered: boolean;
  protectRarerThanEquipped: boolean;
  fastRollAnimation: boolean;
}

export interface GameSettings {
  theme: ThemeMode;
  graphicsQuality: GraphicsQuality;
  floatingNumbers: boolean;
  screenShake: boolean;
  backgroundParticles: boolean;
  numberFormat: NumberFormatMode;
  masterVolume: number; // 0..100
  sfxVolume: number; // 0..100
  rngVolume: number; // 0..100
  ambientEnabled: boolean;
  ambientVolume: number; // 0..100
  muted: boolean;
  autoSaveIntervalSec: number;
  offlineProgress: boolean;
  confirmPrestige: boolean;
  rng: RngSettings;
}

export interface ModuleUpgradeDef {
  id: string;
  category: 'reactor' | 'crystal' | 'altar';
  name: string;
  description: string;
  icon: string;
  currency: CurrencyId;
  baseCost: number;
  costScale: number;
  maxLevel: number;
  effectLabel: (level: number) => string;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  rewardText: string;
  check: (state: GameState) => boolean;
}

export interface RollLogEntry {
  id: string;
  auraId: string;
  timestamp: number;
  outcome: 'equipped' | 'skipped' | 'auto-skipped' | 'pending';
}

export interface GameStats {
  totalClicks: number;
  totalPointsEarned: number;
  allTimePointsEarned: number;
  highestPoints: number;
  totalPrestiges: number;
  totalPrestigeShardsEarned: number;
  totalCoreOvercharges: number;
  totalCrystalsClicked: number;
  totalRolls: number;
  bestAuraRarity: number;
  playTimeSec: number;
}

export interface GameState {
  version: number;
  currencies: Record<CurrencyId, number>;
  unlocked: {
    upgrades: boolean;
    coreEnergy: boolean;
    aetherCrystals: boolean;
    prestige: boolean;
    rng: boolean;
    auraEssence: boolean;
    modules: boolean;
  };
  coreTree: Record<string, number>;
  prestigeTree: Record<string, number>;
  moduleUpgrades: Record<string, number>;
  overchargeProgress: number; // 0..100
  overchargeBuffRemaining: number; // seconds
  luckPotionRemaining: number; // seconds of 2x luck elixir
  coreSurgeRemaining: number; // seconds of crystal surge
  equippedAuraId: string | null;
  pendingAuraId: string | null;
  discoveredAuras: Record<string, number>; // auraId -> times rolled
  rollHistory: RollLogEntry[];
  autoRollActive: boolean;
  autoBuyCoreUpgrades: boolean;
  achievements: Record<string, boolean>;
  stats: GameStats;
  settings: GameSettings;
  lastSavedAt: number;
}
