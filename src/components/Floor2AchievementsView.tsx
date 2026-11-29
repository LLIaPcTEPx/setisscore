import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  KeyRound,
  Lock,
  Skull,
  X,
} from 'lucide-react';
import {
  FLOOR2_ACHIEVEMENTS,
  GRAND_ACHIEVEMENT_ID,
  GRAND_ROBLOX_USERNAME,
  GRAND_SECRET_CODE,
} from '../data/floor2Achievements';
import { GameState } from '../types/game';
import { GameIcon } from './GameIcon';

const GLYPHS = '▓▒░█ΞΨΩΦΘΛΔЖ$#%&@*!?';
const scramble = (len: number) =>
  Array.from({ length: len }, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join('');

interface Floor2AchievementsViewProps {
  state: GameState;
  onSolveGrand: () => void;
  onShadowDot: () => void;
}

export const Floor2AchievementsView: React.FC<Floor2AchievementsViewProps> = ({
  state,
  onSolveGrand,
  onShadowDot,
}) => {
  const grandSolved = Boolean(state.floor2Achievements[GRAND_ACHIEVEMENT_ID]);
  const grandRevealed = state.grandSecretArmed || grandSolved;
  const [scrambledName, setScrambledName] = useState(() => scramble(11));
  const [code, setCode] = useState('');
  const [codeWrong, setCodeWrong] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [showRobloxHint, setShowRobloxHint] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const unlockedCount = FLOOR2_ACHIEVEMENTS.filter(
    (a) => state.floor2Achievements[a.id]
  ).length;
  const totalSolved = unlockedCount + (grandSolved ? 1 : 0);
  const totalCount = FLOOR2_ACHIEVEMENTS.length + 1; // + сломанное
  const solvedAll = unlockedCount >= FLOOR2_ACHIEVEMENTS.length;

  // Имя сломанного достижения постоянно рассыпается на белиберду
  useEffect(() => {
    if (!grandRevealed || grandSolved) return;
    const id = window.setInterval(() => {
      setScrambledName(
        Math.random() < 0.06 ? `░▒▓ ПАНИКА ▓▒░` : scramble(9 + Math.floor(Math.random() * 6))
      );
    }, 90);
    return () => window.clearInterval(id);
  }, [grandRevealed, grandSolved]);

  const submitCode = () => {
    const trimmed = code.trim();
    if (trimmed === GRAND_SECRET_CODE) {
      onSolveGrand();
    } else {
      setCodeWrong(true);
      setAttempts((n) => n + 1);
      window.setTimeout(() => setCodeWrong(false), 900);
    }
  };

  return (
    <div className="relative space-y-5">
      {/* Крошечное живое пятнышко в углу (секрет №91) */}
      {!state.secrets['sec_act_shadow_dot'] && (
        <button
          type="button"
          aria-label="."
          title="."
          onClick={onShadowDot}
          className="absolute -bottom-1 right-1 w-2 h-2 rounded-full bg-white/70 animate-flicker cursor-pointer z-20"
          style={{ boxShadow: '0 0 6px rgba(255,255,255,0.8)' }}
        />
      )}

      {/* Шапка */}
      <div className="sci-card rounded-3xl p-5 md:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-extrabold text-neutral-100 flex items-center gap-2">
            <Award className="w-6 h-6 text-neutral-200" />
            Достижения Теневого Архива
          </h2>
          <p className="text-xs md:text-sm text-neutral-400 mt-0.5">
            Тихие награды ЭТАЖА 2. Механическая сила — в Древе Тени; здесь —
            память о том, что ты сделал.
          </p>
        </div>
        <div className="px-4 py-2 rounded-2xl sci-subtle font-mono font-bold text-sm text-neutral-200">
          Открыто: {totalSolved} / {totalCount}
        </div>
      </div>

      {/* ГЛАВНОЕ СЛОМАННОЕ ДОСТИЖЕНИЕ */}
      {grandRevealed && !grandSolved && (
        <div
          className={`relative rounded-3xl border-2 border-white/60 bg-black p-5 md:p-7 space-y-4 overflow-hidden shadow-[0_0_50px_rgba(255,255,255,0.16)] ${
            codeWrong ? 'animate-wrong' : ''
          }`}
        >
          <div
            className="absolute inset-0 pointer-events-none opacity-40"
            style={{
              background:
                'repeating-linear-gradient(0deg, transparent 0px, transparent 3px, rgba(255,255,255,0.05) 3px, rgba(255,255,255,0.05) 4px)',
            }}
          />
          <div className="relative flex flex-wrap items-start gap-4">
            <div className="w-14 h-14 rounded-2xl border border-white/40 bg-white/5 flex items-center justify-center text-neutral-100 shrink-0 animate-glitch">
              <Skull className="w-8 h-8" />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-[0.4em] text-neutral-500">
                ⚠ Достижение повреждено · файл не читается
              </div>
              <div className="font-mono font-black text-lg md:text-2xl text-neutral-100 animate-glitch select-text break-all">
                {scrambledName}
              </div>
              <div className="font-mono text-sm md:text-base text-neutral-300 select-text">
                g eh4jhxsxzx
              </div>
              <div className="font-mono text-[11px] md:text-xs text-neutral-500 leading-relaxed select-text">
                Это шифр Виженера. Пробел в послании — не часть шифротекста.
                Ключ прячет загадка:
              </div>
              <div className="rounded-2xl border border-white/20 bg-white/5 px-4 py-3 font-serif italic text-sm md:text-base text-neutral-100 select-text">
                «Когда всё рухнет в первый же вечер — оно вырвется из груди
                первым. Шесть английских букв и восклицательный знак. Тот, кто
                его закричит первым, получит ключ ко всему.»
              </div>
              <button
                type="button"
                onClick={() => setShowRobloxHint((v) => !v)}
                className="text-[10px] uppercase tracking-widest text-neutral-600 hover:text-neutral-300 underline underline-offset-4 transition"
              >
                {showRobloxHint ? 'Скрыть маршрут' : 'Куда ведёт ключ?'}
              </button>
              {showRobloxHint && (
                <div className="rounded-xl border border-white/15 bg-black/60 px-4 py-2.5 font-mono text-[11px] md:text-xs text-neutral-300 select-text">
                  roblox.com → аккаунт{' '}
                  <span className="text-white font-bold">{GRAND_ROBLOX_USERNAME}</span>{' '}
                  → в описании профиля ждёт финальный код.
                </div>
              )}
            </div>
          </div>

          {/* Поле ввода финального кода */}
          <div className="relative border-t border-white/15 pt-4">
            <label
              htmlFor="grand-code"
              className="text-[10px] font-mono uppercase tracking-[0.4em] text-neutral-500 block mb-2"
            >
              Введите финальный код
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-md">
              <div className="relative flex-1">
                <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                <input
                  id="grand-code"
                  ref={inputRef}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  spellCheck={false}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setCodeWrong(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submitCode();
                  }}
                  placeholder="_ _ _ _ _ _"
                  className={`w-full rounded-2xl pl-11 pr-4 py-3 font-mono text-lg tracking-[0.5em] bg-black border text-white placeholder-neutral-700 focus:outline-none focus:ring-2 ${
                    codeWrong
                      ? 'border-red-500/70 focus:ring-red-500/40'
                      : 'border-white/30 focus:ring-white/40'
                  }`}
                />
              </div>
              <button
                type="button"
                onClick={submitCode}
                className="px-6 py-3 rounded-2xl font-extrabold text-sm bg-white text-black hover:bg-neutral-200 transition"
              >
                ВВЕСТИ
              </button>
            </div>
            {codeWrong && (
              <p className="mt-2 font-mono text-[11px] text-red-400 font-bold">
                КОД НЕВЕРЕН. АРХИВ МОЛЧИТ.{' '}
                {attempts >= 3 && 'Проверь описание аккаунта ещё раз.'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Финальная форма раскрытого главного секрета */}
      {grandSolved && (
        <div className="relative rounded-3xl border border-white bg-neutral-100 text-black p-5 md:p-6 flex items-center gap-4 shadow-[0_0_60px_rgba(255,255,255,0.4)]">
          <div className="w-14 h-14 rounded-2xl bg-black text-white flex items-center justify-center shrink-0">
            <Skull className="w-8 h-8" />
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.4em] text-black/60">
              Секрет №100 раскрыт
            </div>
            <div className="font-black text-xl">ПАНИКА — КЛЮЧ КО ВСЕМУ</div>
            <div className="text-xs text-black/70 mt-1">
              Ты прошёл весь путь: шифр → загадка → Roblox → код. Архив Теней
              признал тебя Хранителем.
            </div>
          </div>
        </div>
      )}

      {/* Сетка обычных достижений */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {FLOOR2_ACHIEVEMENTS.map((ach) => {
          const done = Boolean(state.floor2Achievements[ach.id]);
          return (
            <div
              key={ach.id}
              className={`sci-card rounded-2xl p-4 flex flex-col justify-between gap-3 transition ${
                done
                  ? 'border-white/60 shadow-[0_0_22px_rgba(255,255,255,0.16)]'
                  : 'opacity-70'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-white text-black'
                        : 'sci-subtle text-neutral-400'
                    }`}
                  >
                    <GameIcon name={ach.icon} className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-neutral-100">
                      {ach.name}
                    </div>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {ach.description}
                    </p>
                  </div>
                </div>
                {done ? (
                  <CheckCircle2 className="w-5 h-5 text-neutral-100 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-neutral-600 shrink-0" />
                )}
              </div>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-300">
                  {ach.rewardText}
                </span>
                <span className="text-[11px] text-neutral-500 flex items-center gap-1">
                  {done ? <CheckCircle2 className="w-3 h-3" /> : <X className="w-3 h-3" />}
                  {done ? 'Получено' : 'В процессе'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {solvedAll && grandSolved && (
        <div className="text-center text-[11px] font-mono uppercase tracking-[0.35em] text-neutral-500 pt-2">
          Архив полностью прочитан · 13 / 13
        </div>
      )}
    </div>
  );
};
