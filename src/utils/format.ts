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
  'QaDc',
  'QiDc',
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
  const precision = scaled >= 100 ? 1 : 2;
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
  unlockHint: string;
}

export const CURRENCY_META: Record<CurrencyId, CurrencyMeta> = {
  points: {
    id: 'points',
    name: 'Поинты',
    shortName: 'PT',
    symbol: '◈',
    colorClass: 'text-cyan-600 dark:text-cyan-300',
    badgeBgClass:
      'bg-cyan-500/15 border-cyan-400/40 text-cyan-700 dark:text-cyan-200',
    hex: '#22d3ee',
    description:
      'Основная валюта Ядра Setiss. Добывается кликами, дронами и орбитальными станциями.',
    unlockHint: 'Доступно с самого старта',
  },
  coreEnergy: {
    id: 'coreEnergy',
    name: 'Энергия Ядра',
    shortName: 'CE',
    symbol: '⚡',
    colorClass: 'text-sky-600 dark:text-sky-300',
    badgeBgClass:
      'bg-sky-500/15 border-sky-400/40 text-sky-700 dark:text-sky-200',
    hex: '#38bdf8',
    description:
      'Вырабатывается при 100% Перегрузке Ядра и плазменными инжекторами. Питает реактор и гибридные узлы.',
    unlockHint: 'Узел «Реактор Перегрузки» (2 500 PT) в основном древе',
  },
  prestigeShards: {
    id: 'prestigeShards',
    name: 'Осколки Престижа',
    shortName: 'PS',
    symbol: '✦',
    colorClass: 'text-violet-600 dark:text-violet-300',
    badgeBgClass:
      'bg-violet-500/15 border-violet-400/45 text-violet-700 dark:text-violet-200',
    hex: '#a855f7',
    description:
      'Концентрированная мощь сброшенных циклов. Открывает Древо Престижа, RNG и гибридные технологии.',
    unlockHint: 'Узел «Врата Престижа» (50 000 PT + 120 CE)',
  },
  aetherCrystals: {
    id: 'aetherCrystals',
    name: 'Кристаллы Эфира',
    shortName: 'AC',
    symbol: '❖',
    colorClass: 'text-indigo-600 dark:text-indigo-300',
    badgeBgClass:
      'bg-indigo-500/15 border-indigo-400/45 text-indigo-700 dark:text-indigo-200',
    hex: '#818cf8',
    description:
      'Редкие аномалии вокруг Ядра. Нужны для Кристальной Лаборатории, зелий Удачи и Звёздной Кузницы.',
    unlockHint: 'Узел «Эфирный Сканер» (Престижей ≥ 2, 500K PT + 300 CE)',
  },
  auraEssence: {
    id: 'auraEssence',
    name: 'Эссенция Аур',
    shortName: 'AE',
    symbol: '✧',
    colorClass: 'text-fuchsia-600 dark:text-fuchsia-300',
    badgeBgClass:
      'bg-fuchsia-500/15 border-fuchsia-400/45 text-fuchsia-700 dark:text-fuchsia-200',
    hex: '#e879f9',
    description:
      'Квинтэссенция скипнутых в рулетке Аур. Усиливает Алтарь Аур и высшие ветки Престижа.',
    unlockHint: 'Узел «Экстрактор Эссенции» в Древе Престижа (Престижей ≥ 3)',
  },
  quantumPlasma: {
    id: 'quantumPlasma',
    name: 'Квантовая Плазма',
    shortName: 'QP',
    symbol: '⌬',
    colorClass: 'text-teal-600 dark:text-teal-300',
    badgeBgClass:
      'bg-teal-500/15 border-teal-400/45 text-teal-700 dark:text-teal-200',
    hex: '#2dd4bf',
    description:
      'Сверхплотная плазма квантового коллайдера. Синтезируется при Перегрузках и в коллайдерах мидгейма.',
    unlockHint: 'Узел «Квантовый Коллайдер» (Престижей ≥ 5)',
  },
  starlightIngots: {
    id: 'starlightIngots',
    name: 'Звёздные Слитки',
    shortName: 'SI',
    symbol: '❂',
    colorClass: 'text-blue-600 dark:text-blue-200',
    badgeBgClass:
      'bg-blue-500/15 border-blue-400/45 text-blue-700 dark:text-blue-200',
    hex: '#60a5fa',
    description:
      'Благородный сплав Поинтов, Энергии и Кристаллов Эфира из Звёздной Кузницы.',
    unlockHint: 'Узел «Звёздная Кузница» в Древе Престижа (Престижей ≥ 8)',
  },
  voidCores: {
    id: 'voidCores',
    name: 'Ядра Пустоты',
    shortName: 'VC',
    symbol: '♛',
    colorClass: 'text-purple-700 dark:text-purple-200',
    badgeBgClass:
      'bg-purple-500/20 border-purple-400/55 text-purple-800 dark:text-purple-200',
    hex: '#c084fc',
    description:
      'Высшая реликтовая валюта эндгейма. Создаётся слиянием Осколков Престижа, Плазмы и Слитков.',
    unlockHint: 'Узел «Разлом Пустоты» (Престижей ≥ 12)',
  },
  ash: {
    id: 'ash',
    name: 'Пепел',
    shortName: 'ASH',
    symbol: '◼',
    colorClass: 'text-neutral-700 dark:text-neutral-100',
    badgeBgClass:
      'bg-neutral-500/15 border-neutral-400/45 text-neutral-800 dark:text-neutral-100',
    hex: '#e5e5e5',
    description:
      'Пепел сгоревшей вселенной. Добывается на ЭТАЖЕ 2 кликами по Теням, автоматизацией и разгадкой секретов Архива.',
    unlockHint: 'Соберите все 20 достижений ЭТАЖА 1, чтобы открыть ЭТАЖ 2',
  },
};
