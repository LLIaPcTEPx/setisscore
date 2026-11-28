import React from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import { GameState } from '../types/game';
import { GameIcon } from './GameIcon';

interface AchievementsViewProps {
  state: GameState;
}

export const AchievementsView: React.FC<AchievementsViewProps> = ({ state }) => {
  const unlockedCount = ACHIEVEMENTS.filter(
    (a) => state.achievements[a.id]
  ).length;

  return (
    <div className="space-y-5">
      <div className="sci-card rounded-3xl p-5 md:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-extrabold sci-gradient-text flex items-center gap-2">
            <Award className="w-6 h-6 text-cyan-400" />
            Достижения Ядра Setiss
          </h2>
          <p className="text-xs md:text-sm text-[var(--text-secondary)] mt-0.5">
            Каждое открытое достижение даёт вечный мультипликативный бонус,
            который никогда не сбрасывается!
          </p>
        </div>
        <div className="px-4 py-2 rounded-2xl sci-subtle font-mono font-bold text-sm">
          Открыто: {unlockedCount} / {ACHIEVEMENTS.length}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {ACHIEVEMENTS.map((ach) => {
          const done = Boolean(state.achievements[ach.id]);
          return (
            <div
              key={ach.id}
              className={`sci-card rounded-2xl p-4 flex flex-col justify-between gap-3 transition ${
                done
                  ? 'border-cyan-400/50 shadow-[0_0_20px_rgba(34,211,238,0.14)]'
                  : 'opacity-70'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-gradient-to-br from-cyan-500/25 to-violet-500/30 text-cyan-500 dark:text-cyan-300'
                        : 'sci-subtle text-[var(--text-muted)]'
                    }`}
                  >
                    <GameIcon name={ach.icon} className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm">{ach.name}</div>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {ach.description}
                    </p>
                  </div>
                </div>
                {done ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                )}
              </div>

              <div className="pt-2 border-t border-[var(--border-primary)] flex items-center justify-between text-xs">
                <span className="font-semibold text-violet-600 dark:text-violet-300">
                  Награда: {ach.rewardText}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {done ? 'Получено' : 'В процессе'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
