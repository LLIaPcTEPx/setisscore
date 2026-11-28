import { AuraDef, AuraTier } from '../types/game';

export const AURA_TIER_META: Record<
  AuraTier,
  {
    label: string;
    badgeClass: string;
    glowHex: string;
  }
> = {
  common: {
    label: 'Обычная',
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-400/30',
    glowHex: '#38bdf8',
  },
  uncommon: {
    label: 'Необычная',
    badgeClass: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-400/35',
    glowHex: '#06b6d4',
  },
  rare: {
    label: 'Редкая',
    badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-400/40',
    glowHex: '#6366f1',
  },
  epic: {
    label: 'Эпическая',
    badgeClass: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-400/45',
    glowHex: '#8b5cf6',
  },
  mythic: {
    label: 'Мифическая',
    badgeClass: 'bg-purple-500/20 text-purple-700 dark:text-purple-300 border-purple-400/50',
    glowHex: '#c084fc',
  },
  celestial: {
    label: 'Небесная',
    badgeClass: 'bg-fuchsia-500/20 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-400/55',
    glowHex: '#e879f9',
  },
  cosmic: {
    label: 'Божественная',
    badgeClass: 'bg-pink-500/20 text-pink-700 dark:text-pink-200 border-pink-400/60',
    glowHex: '#f472b6',
  },
  transcendent: {
    label: 'Трансцендентная',
    badgeClass:
      'bg-gradient-to-r from-cyan-500/25 via-indigo-500/25 to-fuchsia-500/25 text-indigo-800 dark:text-white border-cyan-300/70',
    glowHex: '#22d3ee',
  },
};

export const AURAS: AuraDef[] = [
  {
    id: 'aura_pulse',
    name: 'Импульс',
    subtitle: 'Базовое дыхание энергетического ядра',
    tier: 'common',
    rarity: 2,
    primaryColor: '#38bdf8',
    secondaryColor: '#6366f1',
    visualStyle: 'pulse',
    bonuses: {
      clickMult: 1.35,
      pointsMult: 1.15,
    },
    abilitySummary: '×1.35 Поинтов за клик • ×1.15 ко всем Поинтам',
  },
  {
    id: 'aura_ion_breeze',
    name: 'Бриз Ионов',
    subtitle: 'Парные ионные кольца ускоряют генераторы',
    tier: 'common',
    rarity: 4,
    primaryColor: '#22d3ee',
    secondaryColor: '#3b82f6',
    visualStyle: 'orbitals',
    bonuses: {
      passiveMult: 1.5,
      coreEnergyMult: 1.25,
    },
    abilitySummary: '×1.5 Поинтов/сек • ×1.25 Энергии Ядра',
  },
  {
    id: 'aura_quartz_glow',
    name: 'Кварцевое Сияние',
    subtitle: 'Преломляет клики через эфирные грани',
    tier: 'uncommon',
    rarity: 7,
    primaryColor: '#67e8f9',
    secondaryColor: '#818cf8',
    visualStyle: 'facets',
    bonuses: {
      pointsMult: 1.75,
      critChanceAdd: 0.06,
    },
    abilitySummary: '×1.75 ко всем Поинтам • +6% шанс крит. клика',
  },
  {
    id: 'aura_cobalt_vortex',
    name: 'Кобальтовый Вихрь',
    subtitle: 'Магнитная воронка затягивает частицы материи',
    tier: 'uncommon',
    rarity: 12,
    primaryColor: '#3b82f6',
    secondaryColor: '#6366f1',
    visualStyle: 'vortex',
    bonuses: {
      clickMult: 2.2,
      coreEnergyMult: 1.5,
      pointsMult: 1.4,
    },
    abilitySummary: '×2.2 сила клика • ×1.4 ко всем Поинтам • ×1.5 Энергии Ядра',
  },
  {
    id: 'aura_amethyst',
    name: 'Аметистовый Резонанс',
    subtitle: 'Шестигранная матрица стабильной сингулярности',
    tier: 'rare',
    rarity: 22,
    primaryColor: '#8b5cf6',
    secondaryColor: '#22d3ee',
    visualStyle: 'hex',
    bonuses: {
      pointsMult: 2.8,
      luckAddPct: 25,
    },
    abilitySummary: '×2.8 ко всем Поинтам • +25% к Удаче RNG',
  },
  {
    id: 'aura_frost_nova',
    name: 'Морозная Сверхновая',
    subtitle: 'Криогенный синтез многократно усиливает криты',
    tier: 'rare',
    rarity: 40,
    primaryColor: '#7dd3fc',
    secondaryColor: '#a855f7',
    visualStyle: 'frost',
    bonuses: {
      pointsMult: 3.6,
      critMultAdd: 2.0,
      crystalMult: 1.35,
    },
    abilitySummary: '×3.6 ко всем Поинтам • +2.0× крит. урон • ×1.35 Кристаллов Эфира',
  },
  {
    id: 'aura_plasma_storm',
    name: 'Плазменный Шторм',
    subtitle: 'Дуговые разряды бьют по ядру каждые 8 кликов',
    tier: 'epic',
    rarity: 75,
    primaryColor: '#38bdf8',
    secondaryColor: '#c084fc',
    visualStyle: 'lightning',
    bonuses: {
      pointsMult: 5.0,
      everyNthClick: {
        n: 8,
        mult: 10,
        label: 'Цепная молния',
      },
    },
    abilitySummary: '×5.0 ко всем Поинтам • Каждый 8-й клик бьёт Молнией (×10)',
  },
  {
    id: 'aura_lunar_aether',
    name: 'Лунный Эфир',
    subtitle: 'Серебристо-фиолетовый нимб притягивает осколки престижа',
    tier: 'epic',
    rarity: 140,
    primaryColor: '#a5b4fc',
    secondaryColor: '#d946ef',
    visualStyle: 'crescent',
    bonuses: {
      pointsMult: 7.2,
      prestigeMult: 1.4,
      luckAddPct: 40,
    },
    abilitySummary: '×7.2 ко всем Поинтам • ×1.4 Осколков Престижа • +40% Удачи RNG',
  },
  {
    id: 'aura_chrono_shift',
    name: 'Хроно-Сдвиг',
    subtitle: 'Искривляет локальное время вокруг рулетки и генераторов',
    tier: 'epic',
    rarity: 260,
    primaryColor: '#06b6d4',
    secondaryColor: '#8b5cf6',
    visualStyle: 'clockwork',
    bonuses: {
      pointsMult: 10,
      passiveMult: 1.6,
      rollSpeedPct: 35,
    },
    abilitySummary: '×10 ко всем Поинтам • ×1.6 пассивный доход • +35% скорость крутки RNG',
  },
  {
    id: 'aura_astral_navigator',
    name: 'Звёздный Навигатор',
    subtitle: 'Древняя астролябия направляет поток редких кристаллов',
    tier: 'mythic',
    rarity: 500,
    primaryColor: '#22d3ee',
    secondaryColor: '#e879f9',
    visualStyle: 'astrolabe',
    bonuses: {
      pointsMult: 16,
      crystalMult: 2.0,
      luckAddPct: 75,
    },
    abilitySummary: '×16 ко всем Поинтам • ×2.0 Кристаллов Эфира • +75% Удачи RNG',
  },
  {
    id: 'aura_orion_abyss',
    name: 'Бездна Ориона',
    subtitle: 'Аккреционный диск фиолетовой чёрной дыры',
    tier: 'mythic',
    rarity: 1000,
    primaryColor: '#7c3aed',
    secondaryColor: '#38bdf8',
    visualStyle: 'abyss',
    bonuses: {
      pointsMult: 26,
      prestigeMult: 2.0,
      everyNthClick: {
        n: 5,
        mult: 18,
        label: 'Грави-схлопывание',
      },
    },
    abilitySummary: '×26 Поинтов • ×2.0 Осколков Престижа • Каждый 5-й клик: Грави-взрыв (×18)',
  },
  {
    id: 'aura_quantum_seraph',
    name: 'Квантовый Серафим',
    subtitle: 'Шесть лучевых крыльев чистого квантового света',
    tier: 'mythic',
    rarity: 2200,
    primaryColor: '#67e8f9',
    secondaryColor: '#c084fc',
    visualStyle: 'seraph',
    bonuses: {
      pointsMult: 45,
      coreEnergyMult: 2.8,
      luckAddPct: 115,
      rollSpeedPct: 40,
    },
    abilitySummary: '×45 Поинтов • ×2.8 Энергии Ядра • +115% Удачи • +40% скорость RNG',
  },
  {
    id: 'aura_galactic_pulsar',
    name: 'Галактический Пульсар',
    subtitle: 'Релятивистские джеты пронзают ткань пространства',
    tier: 'celestial',
    rarity: 5000,
    primaryColor: '#38bdf8',
    secondaryColor: '#f472b6',
    visualStyle: 'pulsar',
    bonuses: {
      pointsMult: 85,
      prestigeMult: 3.0,
      essenceMult: 2.5,
      luckAddPct: 160,
    },
    abilitySummary: '×85 Поинтов • ×3.0 Осколков Престижа • ×2.5 Эссенции Аур • +160% Удачи',
  },
  {
    id: 'aura_aether_archon',
    name: 'Архонт Эфира',
    subtitle: 'Повелитель высших эфирных контуров и рун',
    tier: 'celestial',
    rarity: 11000,
    primaryColor: '#818cf8',
    secondaryColor: '#22d3ee',
    visualStyle: 'archon',
    bonuses: {
      pointsMult: 175,
      coreEnergyMult: 4.0,
      crystalMult: 3.5,
      prestigeMult: 4.0,
      luckAddPct: 220,
    },
    abilitySummary: '×175 Поинтов • ×4 Престижа и Энергии • ×3.5 Кристаллов • +220% Удачи',
  },
  {
    id: 'aura_eternity_singularity',
    name: 'Сингулярность Вечности',
    subtitle: 'Горизонт событий, где время и материя сливаются воедино',
    tier: 'cosmic',
    rarity: 25000,
    primaryColor: '#c084fc',
    secondaryColor: '#22d3ee',
    visualStyle: 'singularity',
    bonuses: {
      pointsMult: 380,
      prestigeMult: 6.0,
      essenceMult: 4.0,
      luckAddPct: 300,
      everyNthClick: {
        n: 4,
        mult: 25,
        label: 'Коллапс Вечности',
      },
    },
    abilitySummary: '×380 Поинтов • ×6 Престижа • +300% Удачи • Каждый 4-й клик ×25',
  },
  {
    id: 'aura_setiss_absolute',
    name: 'SETISS CORE: АБСОЛЮТ',
    subtitle: 'Истинная пробуждённая форма первородного Ядра Setiss',
    tier: 'transcendent',
    rarity: 60000,
    primaryColor: '#22d3ee',
    secondaryColor: '#e879f9',
    visualStyle: 'absolute',
    bonuses: {
      pointsMult: 888,
      clickMult: 2.5,
      passiveMult: 2.5,
      coreEnergyMult: 8.0,
      prestigeMult: 9.0,
      crystalMult: 6.0,
      essenceMult: 6.0,
      luckAddPct: 450,
      rollSpeedPct: 60,
      everyNthClick: {
        n: 3,
        mult: 35,
        label: 'Сверхновая Setiss',
      },
    },
    abilitySummary: '×888 Поинтов • ×9 Престижа • +450% Удачи • Каждый 3-й клик: Сверхновая (×35)',
  },
];

export const AURA_MAP: Record<string, AuraDef> = Object.fromEntries(
  AURAS.map((a) => [a.id, a])
);

export function rollWeightedAura(luck: number): AuraDef {
  // Authentic Sol's RNG style roll: check rarest down to most common
  const sortedDesc = [...AURAS].sort((a, b) => b.rarity - a.rarity);
  for (const aura of sortedDesc) {
    if (aura.rarity <= 2) continue;
    const effectiveChance = Math.min(0.55, luck / aura.rarity);
    if (Math.random() < effectiveChance) {
      return aura;
    }
  }
  return AURAS[0];
}
