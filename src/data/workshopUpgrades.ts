import { ForgeRecipeDef, ModuleUpgradeDef } from '../types/game';

export const MODULE_UPGRADES: ModuleUpgradeDef[] = [
  // REACTOR MODULES (Core Energy & Points)
  {
    id: 'm_overcharge_power',
    category: 'reactor',
    name: 'Катушка Сверхнапряжения',
    description: 'Усиливает множитель Поинтов во время активной Перегрузки Ядра (по умолчанию ×2).',
    icon: 'Zap',
    costs: [{ currency: 'coreEnergy', baseCost: 25, costScale: 1.9 }],
    maxLevel: 12,
    effectLabel: (lvl) => `Перегрузка даёт ×${(2 + lvl * 0.65).toFixed(2)} Поинтов`,
  },
  {
    id: 'm_overcharge_duration',
    category: 'reactor',
    name: 'Теплоотвод Контура',
    description: 'Продлевает длительность Перегрузки Ядра и увеличивает выброс Энергии.',
    icon: 'Clock',
    costs: [{ currency: 'coreEnergy', baseCost: 40, costScale: 2.0 }],
    maxLevel: 10,
    effectLabel: (lvl) => `${8 + lvl * 2} сек Перегрузки • +${lvl * 25}% выброса CE`,
  },
  {
    id: 'm_energy_to_click',
    category: 'reactor',
    name: 'Плазменный Наконечник',
    description: 'Гибридный модуль (Энергия Ядра + Поинты): направляет поток реактора в клик.',
    icon: 'Crosshair',
    costs: [
      { currency: 'coreEnergy', baseCost: 60, costScale: 2.1 },
      { currency: 'points', baseCost: 25_000, costScale: 2.4 },
    ],
    maxLevel: 10,
    effectLabel: (lvl) => `×${Math.pow(1.45, lvl).toFixed(2)} к силе клика`,
  },

  // CRYSTAL LAB (Aether Crystals)
  {
    id: 'm_crystal_luck',
    category: 'crystal',
    name: 'Линза Предвидения',
    description: 'Фокусирует свет Кристаллов Эфира на рулетке RNG, навсегда повышая Удачу.',
    icon: 'Sparkles',
    costs: [{ currency: 'aetherCrystals', baseCost: 5, costScale: 1.75 }],
    maxLevel: 15,
    effectLabel: (lvl) => `+${lvl * 35}% к Удаче RNG`,
  },
  {
    id: 'm_crystal_points',
    category: 'crystal',
    name: 'Резонатор Эфира',
    description: 'Гармонический кристалл умножает все Поинты и Осколки Престижа.',
    icon: 'Gem',
    costs: [
      { currency: 'aetherCrystals', baseCost: 8, costScale: 1.9 },
      { currency: 'coreEnergy', baseCost: 250, costScale: 2.0 },
    ],
    maxLevel: 10,
    effectLabel: (lvl) => `×${Math.pow(1.6, lvl).toFixed(2)} Поинтов • +${lvl * 15}% Престижа`,
  },
  {
    id: 'm_crystal_abundance',
    category: 'crystal',
    name: 'Призма Изобилия',
    description: 'Каждая пойманная эфирная аномалия приносит больше Кристаллов Эфира.',
    icon: 'Layers',
    costs: [{ currency: 'aetherCrystals', baseCost: 12, costScale: 2.05 }],
    maxLevel: 8,
    effectLabel: (lvl) => `+${lvl} баз. кристалла за аномалию`,
  },

  // AURA ALTAR (Aura Essence)
  {
    id: 'm_altar_luck_mult',
    category: 'altar',
    name: 'Печать Небожителя',
    description: 'Мультипликативно умножает итоговую Удачу (Luck) в рулетке Аур!',
    icon: 'Stars',
    costs: [{ currency: 'auraEssence', baseCost: 15, costScale: 1.88 }],
    maxLevel: 12,
    effectLabel: (lvl) => `×${Math.pow(1.28, lvl).toFixed(2)} к итоговой Удаче RNG`,
  },
  {
    id: 'm_altar_aura_amp',
    category: 'altar',
    name: 'Усилитель Экипировки',
    description: 'Двойная цена (Эссенция Аур + Осколки Престижа): усиливает бонусы надетой Ауры!',
    icon: 'Flame',
    costs: [
      { currency: 'auraEssence', baseCost: 25, costScale: 2.0 },
      { currency: 'prestigeShards', baseCost: 5, costScale: 1.8 },
    ],
    maxLevel: 10,
    effectLabel: (lvl) => `+${lvl * 25}% к силе экипированной Ауры`,
  },
  {
    id: 'm_altar_roll_haste',
    category: 'altar',
    name: 'Сингулярный Привод',
    description: 'Сокращает задержку рулетки и увеличивает добычу Эссенции Аур при скипах.',
    icon: 'FastForward',
    costs: [{ currency: 'auraEssence', baseCost: 30, costScale: 2.1 }],
    maxLevel: 8,
    effectLabel: (lvl) => `+${lvl * 15}% скорости RNG и +${lvl * 30}% Эссенции`,
  },

  // QUANTUM & FORGE CHAMBER (Quantum Plasma, Starlight Ingots, Void Cores)
  {
    id: 'm_quantum_collider_amp',
    category: 'quantum',
    name: 'Тороид Коллайдера',
    description: 'Умножает выработку Квантовой Плазмы и пассивных Поинтов/сек.',
    icon: 'Atom',
    costs: [
      { currency: 'quantumPlasma', baseCost: 10, costScale: 1.9 },
      { currency: 'coreEnergy', baseCost: 1200, costScale: 2.1 },
    ],
    maxLevel: 10,
    effectLabel: (lvl) => `×${Math.pow(1.5, lvl).toFixed(2)} Плазмы и ×${Math.pow(1.65, lvl).toFixed(2)} Поинтов/с`,
  },
  {
    id: 'm_starlight_anvil',
    category: 'quantum',
    name: 'Звёздная Наковальня',
    description: 'Использует Звёздные Слитки для мощного усиления Осколков Престижа и Удачи RNG!',
    icon: 'Hammer',
    requirements: [{ type: 'prestiges', target: 8, label: 'Совершить 8 Престижей' }],
    costs: [
      { currency: 'starlightIngots', baseCost: 1, costScale: 1.85 },
      { currency: 'quantumPlasma', baseCost: 25, costScale: 1.95 },
    ],
    maxLevel: 8,
    effectLabel: (lvl) => `×${Math.pow(1.4, lvl).toFixed(2)} Престижа и ×${Math.pow(1.3, lvl).toFixed(2)} Удачи`,
  },
  {
    id: 'm_void_reliquary',
    category: 'quantum',
    name: 'Реликварий Пустоты',
    description: 'Питается Ядрами Пустоты (VC): абсолютный множитель для всех валют Ядра Setiss!',
    icon: 'Crown',
    requirements: [{ type: 'prestiges', target: 12, label: 'Совершить 12 Престижей' }],
    costs: [
      { currency: 'voidCores', baseCost: 1, costScale: 1.9 },
      { currency: 'starlightIngots', baseCost: 4, costScale: 1.9 },
    ],
    maxLevel: 6,
    effectLabel: (lvl) => `×${Math.pow(3.0, lvl).toFixed(2)} Поинтов и ×${Math.pow(1.5, lvl).toFixed(2)} вторичных валют`,
  },
];

export const FORGE_RECIPES: ForgeRecipeDef[] = [
  {
    id: 'forge_starlight_ingot',
    name: 'Выплавить Звёздный Слиток (❂ SI)',
    description:
      'Сплавляет Поинты, Энергию Ядра и Кристаллы Эфира под звёздным давлением в благородный Звёздный Слиток.',
    icon: 'Hammer',
    outputCurrency: 'starlightIngots',
    baseOutput: 1,
    requiredPrestiges: 8,
    inputs: [
      { currency: 'points', amount: 1_000_000_000 },
      { currency: 'coreEnergy', amount: 5_000 },
      { currency: 'aetherCrystals', amount: 15 },
    ],
  },
  {
    id: 'forge_void_core',
    name: 'Синтезировать Ядро Пустоты (♛ VC)',
    description:
      'Сжимает Осколки Престижа, Квантовую Плазму и Звёздные Слитки в реликтовое Ядро Пустоты для финальных прокачек!',
    icon: 'Crown',
    outputCurrency: 'voidCores',
    baseOutput: 1,
    requiredPrestiges: 12,
    inputs: [
      { currency: 'prestigeShards', amount: 120 },
      { currency: 'quantumPlasma', amount: 80 },
      { currency: 'starlightIngots', amount: 4 },
    ],
  },
];
