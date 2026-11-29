import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Lock,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  SECRET_CATEGORY_META,
  SECRETS,
  TOTAL_SECRETS,
  answersMatch,
} from '../data/secrets';
import { SecretCategory, GameState } from '../types/game';
import { formatNumber } from '../utils/format';

interface SecretsViewProps {
  state: GameState;
  onGrantSecret: (secretId: string) => void;
}

type Filter = 'all' | SecretCategory;

export const SecretsView: React.FC<SecretsViewProps> = ({
  state,
  onGrantSecret,
}) => {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [wrongIds, setWrongIds] = useState<Record<string, number>>({});
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [showSolved, setShowSolved] = useState(true);

  const fmt = state.settings.numberFormat;
  const solved = SECRETS.filter((s) => state.secrets[s.id]).length;
  const pct = (solved / TOTAL_SECRETS) * 100;

  const categoryCounts = useMemo(() => {
    const counts: Partial<Record<SecretCategory, { solved: number; total: number }>> = {};
    for (const s of SECRETS) {
      const cur = counts[s.category] ?? { solved: 0, total: 0 };
      cur.total += 1;
      if (state.secrets[s.id]) cur.solved += 1;
      counts[s.category] = cur;
    }
    return counts;
  }, [state.secrets]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SECRETS.filter((s) => {
      if (filter !== 'all' && s.category !== filter) return false;
      if (!showSolved && state.secrets[s.id]) return false;
      if (q) {
        const hay = `${s.name} ${s.description} ${
          SECRET_CATEGORY_META[s.category].label
        } №${s.index}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filter, query, showSolved, state.secrets]);

  const submitAnswer = (secretId: string) => {
    const secret = SECRETS.find((s) => s.id === secretId);
    if (!secret || state.secrets[secretId]) return;
    const value = inputs[secretId] ?? '';
    if (answersMatch(secret, value)) {
      onGrantSecret(secretId);
      setInputs((prev) => ({ ...prev, [secretId]: '' }));
    } else {
      setWrongIds((prev) => ({ ...prev, [secretId]: (prev[secretId] ?? 0) + 1 }));
    }
  };

  const tierMarks = (tier: number) => '◆'.repeat(tier) + '◇'.repeat(5 - tier);

  return (
    <div className="space-y-5">
      {/* Шапка Архива */}
      <div className="sci-card rounded-3xl p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-[0.24em] bg-white/10 border border-white/25 text-neutral-200 uppercase mb-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              Архив Теней · 100 секретов
            </div>
            <h2 className="text-2xl font-black text-neutral-100">
              Секреты, Которые Никто не Запоминал
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5 max-w-xl">
              Каждый секрет — отдельная тайна со своей темой. Ни одной похожей
              загадки. За каждый — Пепел и путь к узлам Древа Тени.
            </p>
          </div>
          <div className="text-right">
            <div className="text-4xl font-black text-neutral-100 tabular-nums leading-none">
              {solved}
              <span className="text-neutral-500 text-2xl">/{TOTAL_SECRETS}</span>
            </div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-neutral-500 mt-1">
              Раскрыто
            </div>
          </div>
        </div>

        <div className="w-full h-3 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-neutral-100 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Поиск + фильтры */}
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по архиву, № секрета, описанию…"
              className="w-full rounded-2xl pl-11 pr-10 py-2.5 text-sm bg-black/40 border border-white/15 text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-white/30"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowSolved((v) => !v)}
            className="px-4 py-2.5 rounded-2xl text-xs font-bold border border-white/20 bg-white/5 hover:bg-white/10 text-neutral-200 transition whitespace-nowrap"
          >
            {showSolved ? 'Скрыть решённые' : 'Показать решённые'}
          </button>
        </div>

        {/* Категории */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
              filter === 'all'
                ? 'bg-neutral-100 text-black border-neutral-100'
                : 'bg-white/5 text-neutral-300 border-white/15 hover:bg-white/10'
            }`}
          >
            Все · {solved}/{TOTAL_SECRETS}
          </button>
          {(
            Object.keys(SECRET_CATEGORY_META) as SecretCategory[]
          ).map((cat) => {
            const meta = SECRET_CATEGORY_META[cat];
            const c = categoryCounts[cat] ?? { solved: 0, total: 0 };
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(filter === cat ? 'all' : cat)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition tabular-nums ${
                  filter === cat
                    ? 'bg-neutral-100 text-black border-neutral-100'
                    : 'bg-white/5 text-neutral-300 border-white/15 hover:bg-white/10'
                }`}
              >
                {meta.label} · {c.solved}/{c.total}
              </button>
            );
          })}
        </div>
      </div>

      {/* Сетка секретов */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((secret) => {
          const isSolved = Boolean(state.secrets[secret.id]);
          const meta = SECRET_CATEGORY_META[secret.category];
          const wrong = wrongIds[secret.id] ?? 0;
          const isGrandLocked =
            secret.category === 'grand' && !isSolved && !state.grandSecretArmed;
          const isAction = secret.category === 'action';
          const hintOpen = openHints[secret.id];

          return (
            <div
              key={`${secret.id}-w${wrong}`}
              className={`rounded-2xl border p-4 flex flex-col gap-3 transition ${
                isSolved
                  ? 'bg-neutral-100 border-neutral-100 text-black shadow-[0_0_28px_rgba(255,255,255,0.18)]'
                  : 'sci-card text-neutral-100'
              } ${wrong > 0 && !isSolved ? 'animate-wrong' : ''}`}
            >
              {/* Верх карточки */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div
                    className={`text-[10px] font-mono font-bold tracking-widest uppercase ${
                      isSolved ? 'text-black/60' : 'text-neutral-500'
                    }`}
                  >
                    №{String(secret.index).padStart(3, '0')} · {meta.label} ·{' '}
                    {tierMarks(secret.tier)}
                  </div>
                  <div
                    className={`font-extrabold text-sm mt-0.5 leading-snug ${
                      isSolved ? 'text-black' : 'text-neutral-100'
                    }`}
                  >
                    {isGrandLocked ? '▓▒░ ??? ░▒▓' : secret.name}
                  </div>
                </div>
                {isSolved ? (
                  <span className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" />
                  </span>
                ) : (
                  <span className="w-7 h-7 rounded-full bg-white/5 border border-white/15 flex items-center justify-center shrink-0 text-neutral-500">
                    <Lock className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>

              {/* Текст загадки */}
              <p
                className={`text-xs leading-relaxed whitespace-pre-line ${
                  isSolved ? 'text-black/80' : 'text-neutral-300'
                }`}
              >
                {isGrandLocked
                  ? 'Что-то здесь сломано. Архив молчит… или притворяется.'
                  : secret.description}
              </p>

              {/* Подсказка */}
              {!isGrandLocked && !isSolved && (
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenHints((prev) => ({
                        ...prev,
                        [secret.id]: !prev[secret.id],
                      }))
                    }
                    className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-neutral-500 hover:text-neutral-200 transition"
                  >
                    {hintOpen ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                    {hintOpen ? 'Скрыть подсказку' : 'Подсказка'}
                  </button>
                  {hintOpen && (
                    <p className="text-[11px] text-neutral-400 mt-1 italic border-l-2 border-white/15 pl-2">
                      {secret.hint}
                    </p>
                  )}
                </div>
              )}

              {/* Интерактив */}
              {isSolved ? (
                <div className="mt-auto pt-2 border-t border-black/15 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-widest text-black">
                  <span>Раскрыто</span>
                  <span className="tabular-nums">
                    +{formatNumber(secret.rewardAsh, fmt)} ◼
                  </span>
                </div>
              ) : isGrandLocked ? (
                <div className="mt-auto pt-2 border-t border-white/10 flex items-center gap-2 text-[11px] font-bold text-neutral-500">
                  <Lock className="w-3.5 h-3.5" />
                  Скрыто до тех пор, пока не щёлкнет маленькая кнопка внизу Настроек ЭТАЖА 1…
                </div>
              ) : isAction ? (
                <div className="mt-auto pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-widest font-bold text-neutral-400 flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3" />
                    Выполни условие в игре
                  </span>
                  <span className="text-[11px] font-bold text-neutral-400 tabular-nums">
                    +{secret.rewardAsh} ◼
                  </span>
                </div>
              ) : (
                <div className="mt-auto space-y-1.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={inputs[secret.id] ?? ''}
                      onChange={(e) =>
                        setInputs((prev) => ({
                          ...prev,
                          [secret.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') submitAnswer(secret.id);
                      }}
                      placeholder="Твой ответ…"
                      className={`flex-1 min-w-0 rounded-xl px-3 py-2 text-xs bg-black/40 border placeholder-neutral-600 text-neutral-100 focus:outline-none focus:ring-2 focus:ring-white/30 ${
                        wrong > 0
                          ? 'border-red-400/60'
                          : 'border-white/15'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => submitAnswer(secret.id)}
                      className="px-3.5 py-2 rounded-xl text-[11px] font-extrabold bg-neutral-100 text-black hover:bg-white transition"
                    >
                      Отпереть
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className={wrong > 0 ? 'text-red-400 font-bold' : 'text-neutral-600'}>
                      {wrong > 0 ? 'НЕВЕРНО. Архив молчит.' : 'Ответ — одно-два слова'}
                    </span>
                    <span className="text-neutral-500 font-bold tabular-nums">
                      +{secret.rewardAsh} ◼
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="sci-card rounded-2xl p-8 text-center text-neutral-500 text-sm">
          <HelpCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
          Ничего не найдено. Попробуй другой запрос или категорию.
        </div>
      )}
    </div>
  );
};
