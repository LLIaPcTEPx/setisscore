import { SECRETS } from './secrets';
import { GameState } from '../types/game';

export interface Floor2AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  rewardText: string;
  check: (state: GameState) => boolean;
}

const solved = (state: GameState, category: string) =>
  SECRETS.filter((s) => s.category === category && state.secrets[s.id]).length;

const solvedTotal = (state: GameState) =>
  SECRETS.filter((s) => state.secrets[s.id]).length;

// ======================================================================
// ДОСТИЖЕНИЯ АРХИВА ТЕНЕЙ — 12 видимых + 1 сломанное скрытое (a_grand_panic).
// Награды здесь — только слава и красивый список: механические бонусы
// ЭТАЖА 2 живут в Древе Тени и в Пепле.
// ======================================================================
export const FLOOR2_ACHIEVEMENTS: Floor2AchievementDef[] = [
  {
    id: 'f2_ash_250',
    name: 'Пыль в Кармане',
    description: 'Накопи 250 Пепла суммарно на ЭТАЖЕ 2.',
    icon: 'Sparkles',
    rewardText: 'Архив заметил тебя',
    check: (s) => s.stats.totalAshEarned >= 250,
  },
  {
    id: 'f2_shadow_500',
    name: 'Стук в Темноте',
    description: 'Соверши 500 кликов по Теневому Ядру.',
    icon: 'MousePointerClick',
    rewardText: 'Тени отвечают на стук',
    check: (s) => s.stats.shadowClicks >= 500,
  },
  {
    id: 'f2_sec_10',
    name: 'Читатель Записок',
    description: 'Раскрой 10 секретов Архива.',
    icon: 'BookOpen',
    rewardText: '+Архив признаёт тебя',
    check: (s) => solvedTotal(s) >= 10,
  },
  {
    id: 'f2_sec_25',
    name: 'Расшифровщик',
    description: 'Раскрой 25 секретов Архива.',
    icon: 'Key',
    rewardText: 'Клики тьмы звучат глубже',
    check: (s) => solvedTotal(s) >= 25,
  },
  {
    id: 'f2_sec_50',
    name: 'Магистр Архива',
    description: 'Раскрой 50 секретов Архива.',
    icon: 'ScrollText',
    rewardText: 'Половина страниц прочитана',
    check: (s) => solvedTotal(s) >= 50,
  },
  {
    id: 'f2_sec_75',
    name: 'Хранитель Пепла',
    description: 'Раскрой 75 секретов Архива.',
    icon: 'ShieldCheck',
    rewardText: 'Ты почти библиотекарь',
    check: (s) => solvedTotal(s) >= 75,
  },
  {
    id: 'f2_sec_100',
    name: 'Архив Покорён',
    description: 'Раскрой все 100 секретов Архива.',
    icon: 'Crown',
    rewardText: 'Все сто страниц твои',
    check: (s) => solvedTotal(s) >= 100,
  },
  {
    id: 'f2_ciphers_8',
    name: 'Полиглот Тени',
    description: 'Раскрой 8 секретов категории «Шифры».',
    icon: 'Key',
    rewardText: 'Ключей больше, чем замков',
    check: (s) => solved(s, 'cipher') >= 8,
  },
  {
    id: 'f2_riddles_8',
    name: 'Отгадывающий',
    description: 'Раскрой 8 секретов категории «Загадки».',
    icon: 'HelpCircle',
    rewardText: 'Загадки любят тебя',
    check: (s) => solved(s, 'riddle') >= 8,
  },
  {
    id: 'f2_echo_crown',
    name: 'Отголосок Света',
    description: 'Купи узел «Эхо: Венец Света» в Древе Тени.',
    icon: 'Sun',
    rewardText: 'Свет помнит, как помогать',
    check: (s) => (s.floor2Tree['s_echo_crown'] ?? 0) >= 1,
  },
  {
    id: 'f2_void_20',
    name: 'Коллекционер Бездны',
    description: 'Имей 20 Ядер Пустоты одновременно.',
    icon: 'Diamond',
    rewardText: 'Тяжёлые сокровища',
    check: (s) => s.currencies.voidCores >= 20,
  },
  {
    id: 'f2_tree_20',
    name: 'Корневик Бездны',
    description: 'Купи суммарно 20 уровней в Древе Тени.',
    icon: 'Network',
    rewardText: 'Архив врос в тебя',
    check: (s) =>
      Object.values(s.floor2Tree).reduce((a, b) => a + b, 0) >= 20,
  },
];

export const FLOOR2_ACHIEVEMENT_MAP: Record<string, Floor2AchievementDef> =
  Object.fromEntries(FLOOR2_ACHIEVEMENTS.map((a) => [a.id, a]));

// --------------------------------------------------------------------
// ГЛАВНОЕ СЛОМАННОЕ ДОСТИЖЕНИЕ. Появляется только если игрок
// нажал маленькую кнопку внизу Настроек на ЭТАЖЕ 1.
// g eh4jhxsxzx  — шифр Виженера, ключ: panic!
// Ключ ведёт в Roblox: аккаунт geh4jhxsxzx, в описании — код 881259.
// --------------------------------------------------------------------
export const GRAND_ACHIEVEMENT_ID = 'a_grand_panic';
export const GRAND_SECRET_CODE = '881259';
export const GRAND_ROBLOX_USERNAME = 'geh4jhxsxzx';
