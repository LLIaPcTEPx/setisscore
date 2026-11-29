export type CurrencyId =
  | 'points'
  | 'coreEnergy'
  | 'prestigeShards'
  | 'aetherCrystals'
  | 'auraEssence'
  | 'quantumPlasma'
  | 'starlightIngots'
  | 'voidCores'
  | 'ash';

export type ThemeMode = 'system' | 'light' | 'dark';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type NumberFormatMode = 'standard' | 'scientific';
export type BuyAmountMode = 1 | 5 | 'max';

export type TabId =
  | 'core'
  | 'upgrades'
  | 'prestige'
  | 'rng'
  | 'modules'
  | 'achievements'
  | 'settings'
  | 'shadow'
  | 'shadowTree'
  | 'secrets'
  | 'shadowAchievements';

export type TreeBranch =
  | 'center'
  | 'click'
  | 'auto'
  | 'energy'
  | 'prestige'
  | 'rng'
  | 'economy'
  | 'quantum'
  | 'cosmic'
  | 'shade'
  | 'null'
  | 'oracle'
  | 'echo';

export interface CostItem {
  currency: CurrencyId;
  baseCost: number;
  costScale: number;
}

export type RequirementType =
  | 'prestiges'
  | 'overcharges'
  | 'rolls'
  | 'discoveredAuras'
  | 'bestAuraRarity'
  | 'crystalsClicked'
  | 'totalClicks'
  | 'secrets';

export interface NodeRequirement {
  type: RequirementType;
  target: number;
  label: string;
}

export interface TreeNodeDef {
  id: string;
  tree: 'core' | 'prestige' | 'shadow';
  name: string;
  description: string;
  branch: TreeBranch;
  icon: string;
  x: number;
  y: number;
  parents: string[];
  maxLevel: number;
  costs: CostItem[];
  requirements?: NodeRequirement[];
  keepOnPrestige?: boolean;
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
  plasmaMult?: number;
  ingotMult?: number;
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
  showFps: boolean;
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
  category: 'reactor' | 'crystal' | 'altar' | 'quantum';
  name: string;
  description: string;
  icon: string;
  costs: CostItem[];
  requirements?: NodeRequirement[];
  maxLevel: number;
  effectLabel: (level: number) => string;
}

export interface ForgeRecipeDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  outputCurrency: CurrencyId;
  baseOutput: number;
  inputs: { currency: CurrencyId; amount: number }[];
  requiredPrestiges?: number;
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
  totalIngotsForged: number;
  totalVoidCoresForged: number;
  playTimeSec: number;
  shadowClicks: number;
  totalAshEarned: number;
}

export interface GameState {
  version: number;
  floor: 1 | 2;
  floor2Unlocked: boolean;
  floor2Tree: Record<string, number>;
  secrets: Record<string, boolean>;
  secretFlags: Record<string, boolean>;
  floor2Achievements: Record<string, boolean>;
  grandSecretArmed: boolean;
  currencies: Record<CurrencyId, number>;
  unlocked: {
    upgrades: boolean;
    coreEnergy: boolean;
    prestige: boolean;
    aetherCrystals: boolean;
    rng: boolean;
    auraEssence: boolean;
    quantumPlasma: boolean;
    starlightIngots: boolean;
    voidCores: boolean;
    modules: boolean;
  };
  coreTree: Record<string, number>;
  prestigeTree: Record<string, number>;
  moduleUpgrades: Record<string, number>;
  overchargeProgress: number; // 0..100
  overchargeBuffRemaining: number; // seconds
  luckPotionRemaining: number; // seconds
  coreSurgeRemaining: number; // seconds
  quantumStormRemaining: number; // seconds
  equippedAuraId: string | null;
  pendingAuraId: string | null;
  discoveredAuras: Record<string, number>;
  rollHistory: RollLogEntry[];
  autoRollActive: boolean;
  autoBuyCoreUpgrades: boolean;
  achievements: Record<string, boolean>;
  stats: GameStats;
  settings: GameSettings;
  lastSavedAt: number;
}

export type SecretCategory =
  | 'cipher'
  | 'riddle'
  | 'math'
  | 'logic'
  | 'wordplay'
  | 'music'
  | 'meta'
  | 'lore'
  | 'action'
  | 'grand';

export interface SecretDef {
  id: string;
  index: number; // 1..100
  name: string;
  category: SecretCategory;
  tier: 1 | 2 | 3 | 4 | 5;
  description: string;
  hint: string;
  answer?: string;
  altAnswers?: string[];
  actionId?: string;
  rewardAsh: number;
}
