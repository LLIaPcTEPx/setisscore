import { CurrencyId, NumberFormatMode } from '../types/game';

const STANDARD_SUFFIXES = [
  '',
  'K',
  'M',
  'B',
  'T',
  'Qa',
  'Qi',
  'Sx',
  'Sp',
  'Oc',
  'No',
  'Dc',
  'UDc',
  'DDc',
  'TDc',
];

export function formatNumber(
  value: number,
  mode: NumberFormatMode = 'standard',
  decimalsForSmall = 0
): string {
  if (!Number.isFinite(value)) return '∞';
  if (Math.abs(value) < 0.0001) return '0';

  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);

  if (abs < 1000) {
    if (decimalsForSmall > 0 && !Number.isInteger(abs)) {
      return sign + abs.toFixed(decimalsForSmall).replace(/\.?0+$/, '');
    }
    return sign + Math.floor(abs).toLocaleString('ru-RU');
  }

  if (mode === 'scientific') {
    const exp = Math.floor(Math.log10(abs));
    const mantissa = abs / Math.pow(10, exp);
    return `${sign}${mantissa.toFixed(2)}e${exp}`;
  }

  const tier = Math.floor(Math.log10(abs) / 3);
  if (tier >= STANDARD_SUFFIXES.length) {
    const exp = Math.floor(Math.log10(abs));
    const mantissa = abs / Math.pow(10, exp);
    return `${sign}${mantissa.toFixed(2)}e${exp}`;
  }

  const scaled = abs / Math.pow(1000, tier);
  const precision = scaled >= 100 ? 1 : scaled >= 10 ? 2 : 2;
  return `${sign}${scaled.toFixed(precision)}${STANDARD_SUFFIXES[tier]}`;
}

export function formatRarity(rarity: number): string {
  return `1 из ${rarity.toLocaleString('ru-RU')}`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}ч ${mins}м ${secs}с`;
  }
  if (mins > 0) {
    return `${mins}м ${secs}с`;
  }
  return `${secs}с`;
}

export interface CurrencyMeta {
  id: CurrencyId;
  name: string;
  shortName: string;
  symbol: string;
  colorClass: string;
  badgeBgClass: string;
  hex: string;
  description: string;
}

export const CURRENCY_META: Record<CurrencyId, CurrencyMeta> = {
  points: {
    id: 'points',
    name: 'Поинты',
    shortName: 'PT',
    symbol: '◈',
    colorClass: 'text-cyan-500 dark:text-cyan-300',
    badgeBgClass: 'bg-cyan-500/15 border-cyan-400/35 text-cyan-600 dark:text-cyan-300',
    hex: '#22d3ee',
    description: 'Основная валюта Ядра Setiss. Добывается кликами и автоматическими генераторами.',
  },
  coreEnergy: {
    id: 'coreEnergy',
    name: 'Энергия Ядра',
    shortName: 'CE',
    symbol: '⚡',
    colorClass: 'text-sky-500 dark:text-sky-300',
    badgeBgClass: 'bg-sky-500/15 border-sky-400/35 text-sky-600 dark:text-sky-300',
    hex: '#38bdf8',
    description: 'Вырабатывается при Перегрузке Ядра и плазменными инжекторами. Питает модули реактора.',
  },
  prestigeShards: {
    id: 'prestigeShards',
    name: 'Осколки Престижа',
    shortName: 'PS',
    symbol: '✦',
    colorClass: 'text-violet-600 dark:text-violet-300',
    badgeBgClass: 'bg-violet-500/15 border-violet-400/35 text-violet-700 dark:text-violet-300',
    hex: '#a855f7',
    description: 'Концентрированная мощь сброшенных циклов. Открывает Древо Престижа и систему RNG.',
  },
  aetherCrystals: {
    id: 'aetherCrystals',
    name: 'Кристаллы Эфира',
    shortName: 'AC',
    symbol: '❖',
    colorClass: 'text-indigo-600 dark:text-indigo-300',
    badgeBgClass: 'bg-indigo-500/15 border-indigo-400/35 text-indigo-700 dark:text-indigo-300',
    hex: '#818cf8',
    description: 'Редкие эфирные аномалии вокруг Ядра. Усиливают кристаллическую лабораторию и зелья Удачи.',
  },
  auraEssence: {
    id: 'auraEssence',
    name: 'Эссенция Аур',
    shortName: 'AE',
    symbol: '✧',
    colorClass: 'text-fuchsia-600 dark:text-fuchsia-300',
    badgeBgClass: 'bg-fuchsia-500/15 border-fuchsia-400/35 text-fuchsia-700 dark:text-fuchsia-300',
    hex: '#e879f9',
    description: 'Квинтэссенция аур, получаемая при прокрутках и скипах в рулетке RNG. Тратится в Алтаре Аур.',
  },
};
