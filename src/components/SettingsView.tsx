import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Dices,
  Download,
  Monitor,
  Moon,
  Palette,
  Save,
  Sliders,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { AURAS, AURA_MAP, AURA_TIER_META } from '../data/auras';
import {
  GameSettings,
  GameState,
  GraphicsQuality,
  RngFilterAction,
  ThemeMode,
} from '../types/game';
import {
  formatDuration,
  formatNumber,
  formatRarity,
} from '../utils/format';

interface SettingsViewProps {
  state: GameState;
  focusSection?: 'rng' | null;
  onClearFocus?: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onSetAuraRule: (auraId: string, action: RngFilterAction) => void;
  onBulkSetAuraRules: (rules: Record<string, RngFilterAction>) => void;
  onUpdateRngSettings: (patch: Partial<GameSettings['rng']>) => void;
  onManualSave: () => void;
  onExportSave: () => string;
  onImportSave: (raw: string) => boolean;
  onHardReset: () => void;
  onArmGrandSecret: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  focusSection,
  onClearFocus,
  onUpdateSettings,
  onSetAuraRule,
  onBulkSetAuraRules,
  onUpdateRngSettings,
  onManualSave,
  onExportSave,
  onImportSave,
  onHardReset,
  onArmGrandSecret,
}) => {
  const rngRef = useRef<HTMLDivElement | null>(null);
  const [saveCodeInput, setSaveCodeInput] = useState('');
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [revealAllAuraNames, setRevealAllAuraNames] = useState(false);

  const s = state.settings;
  const fmt = s.numberFormat;

  useEffect(() => {
    if (focusSection === 'rng' && rngRef.current) {
      rngRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      onClearFocus?.();
    }
  }, [focusSection, onClearFocus]);

  const showTempToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 3000);
  };

  const applyPresetBelowRarity = (minRarityToKeep: number) => {
    const next: Record<string, RngFilterAction> = {};
    for (const aura of AURAS) {
      next[aura.id] = aura.rarity < minRarityToKeep ? 'skip' : 'keep';
    }
    onBulkSetAuraRules(next);
    showTempToast(
      minRarityToKeep <= 1
        ? 'Все ауры выставлены на «Оставить на выбор»'
        : `Авто-скип включён для аур чаще чем 1 из ${minRarityToKeep}`
    );
  };

  const applyPresetWeakerThanEquipped = () => {
    const equipped = state.equippedAuraId ? AURA_MAP[state.equippedAuraId] : null;
    if (!equipped) {
      showTempToast('Сначала экипируйте ауру в разделе RNG!');
      return;
    }
    const next: Record<string, RngFilterAction> = {};
    for (const aura of AURAS) {
      next[aura.id] = aura.rarity <= equipped.rarity ? 'skip' : 'keep';
    }
    onBulkSetAuraRules(next);
    showTempToast(`Авто-скип включён для аур не реже «${equipped.name}»`);
  };

  const handleCopyExport = async () => {
    const code = onExportSave();
    setSaveCodeInput(code);
    try {
      await navigator.clipboard.writeText(code);
      showTempToast('Код сохранения скопирован в буфер обмена!');
    } catch {
      showTempToast('Код сохранения сгенерирован в текстовом поле ниже!');
    }
  };

  const handleImport = () => {
    if (!saveCodeInput.trim()) return;
    const ok = onImportSave(saveCodeInput.trim());
    if (ok) {
      showTempToast('Сохранение успешно загружено!');
      setSaveCodeInput('');
    } else {
      showTempToast('Ошибка: некорректный код сохранения!');
    }
  };

  const themeOptions: { id: ThemeMode; label: string; icon: React.ReactNode }[] = [
    {
      id: 'system',
      label: 'Основной по браузеру',
      icon: <Monitor className="w-4 h-4" />,
    },
    {
      id: 'light',
      label: 'Светлый',
      icon: <Sun className="w-4 h-4" />,
    },
    {
      id: 'dark',
      label: 'Тёмный',
      icon: <Moon className="w-4 h-4" />,
    },
  ];

  const qualityOptions: {
    id: GraphicsQuality;
    label: string;
    desc: string;
  }[] = [
    {
      id: 'low',
      label: 'Низкое',
      desc: 'Для очень слабых устройств: ноль размытий, теней и анимаций',
    },
    {
      id: 'medium',
      label: 'Среднее',
      desc: 'Баланс плавности и свечения',
    },
    { id: 'high', label: 'Высокое', desc: 'Полные эффекты Ядра, Аур и космоса' },
  ];

  return (
    <div className="relative space-y-6 pb-2">
      {statusToast && (
        <div className="fixed bottom-5 right-5 z-50 sci-card border-cyan-400/60 px-4 py-3 rounded-2xl text-xs font-bold text-cyan-500 dark:text-cyan-300 shadow-xl flex items-center gap-2">
          <Check className="w-4 h-4" />
          {statusToast}
        </div>
      )}

      {/* 1. THEME & GRAPHICS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="sci-card rounded-3xl p-5 md:p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-cyan-500 dark:text-cyan-300" />
            <div>
              <h2 className="font-extrabold text-lg">Тема и Графика</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Настройка цветовой темы и визуального качества эффектов
              </p>
            </div>
          </div>

          {/* Theme Mode Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Режим темы сайта
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {themeOptions.map((opt) => {
                const active = s.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: opt.id })}
                    className={`p-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 border transition ${
                      active
                        ? 'sci-btn-primary border-transparent'
                        : 'sci-subtle text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Graphics Quality */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Качество графики
            </label>
            <div className="grid grid-cols-3 gap-2">
              {qualityOptions.map((q) => {
                const active = s.graphicsQuality === q.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onUpdateSettings({ graphicsQuality: q.id })}
                    className={`p-3 rounded-2xl text-left border transition ${
                      active
                        ? 'border-cyan-400/75 bg-cyan-500/15'
                        : 'sci-subtle opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="font-bold text-xs">{q.label}</div>
                    <div className="text-[10px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                      {q.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Extra Visual Toggles */}
          <div className="space-y-2.5 pt-1">
            <ToggleRow
              label="Всплывающие числа при клике"
              description="Показывать +Поинты и криты над Ядром"
              checked={s.floatingNumbers}
              onChange={(v) => onUpdateSettings({ floatingNumbers: v })}
            />
            <ToggleRow
              label="Фоновое звёздное поле"
              description="Космические частицы голубо-фиолетовой туманности"
              checked={s.backgroundParticles}
              onChange={(v) => onUpdateSettings({ backgroundParticles: v })}
            />
            <ToggleRow
              label="Эффект тряски экрана"
              description="Визуальный импульс при мифических аурах и Перегрузке"
              checked={s.screenShake}
              onChange={(v) => onUpdateSettings({ screenShake: v })}
            />
            <ToggleRow
              label="Счётчик FPS"
              description="Показывать кадры в секунду и время кадра в левом нижнем углу (на очень слабых устройствах включайте «Низкое» качество графики)"
              checked={s.showFps}
              onChange={(v) => onUpdateSettings({ showFps: v })}
            />
            <ToggleRow
              label="Научный формат чисел (1.25e12)"
              description="Использовать экспоненциальную запись вместо K, M, B, T"
              checked={s.numberFormat === 'scientific'}
              onChange={(v) =>
                onUpdateSettings({ numberFormat: v ? 'scientific' : 'standard' })
              }
            />
            <ToggleRow
              label="Окно подтверждения перед Престижем"
              description="Защищает от случайного сброса Поинтов"
              checked={s.confirmPrestige}
              onChange={(v) => onUpdateSettings({ confirmPrestige: v })}
            />
          </div>
        </div>

        {/* 2. SOUND & AUDIO */}
        <div className="sci-card rounded-3xl p-5 md:p-6 space-y-5 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {s.muted ? (
                  <VolumeX className="w-5 h-5 text-rose-400" />
                ) : (
                  <Volume2 className="w-5 h-5 text-violet-500 dark:text-violet-300" />
                )}
                <div>
                  <h2 className="font-extrabold text-lg">Звук и Аудио</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Процедурный синтезатор кликов, рулетки и космоса
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlockAudio();
                    soundEngine.playUpgrade(true);
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold sci-subtle hover:opacity-90"
                >
                  Тест звука
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ muted: !s.muted })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    s.muted
                      ? 'bg-rose-500/20 border-rose-400/50 text-rose-500'
                      : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-600 dark:text-emerald-300'
                  }`}
                >
                  {s.muted ? 'Звук ВЫКЛ' : 'Звук ВКЛ'}
                </button>
              </div>
            </div>

            <SliderRow
              label="Общая громкость"
              value={s.masterVolume}
              onChange={(v) => onUpdateSettings({ masterVolume: v })}
            />
            <SliderRow
              label="Звуки кликов и прокачек (SFX)"
              value={s.sfxVolume}
              onChange={(v) => onUpdateSettings({ sfxVolume: v })}
            />
            <SliderRow
              label="Звуки рулетки и фанфары RNG"
              value={s.rngVolume}
              onChange={(v) => onUpdateSettings({ rngVolume: v })}
            />

            <div className="pt-2 border-t border-[var(--border-primary)] space-y-3">
              <ToggleRow
                label="Космический фоновый эмбиент"
                description="Мягкий синтезаторный гул глубокого космоса"
                checked={s.ambientEnabled}
                onChange={(v) => {
                  soundEngine.unlockAudio();
                  onUpdateSettings({ ambientEnabled: v });
                }}
              />
              {s.ambientEnabled && (
                <SliderRow
                  label="Громкость эмбиента"
                  value={s.ambientVolume}
                  onChange={(v) => onUpdateSettings({ ambientVolume: v })}
                />
              )}
            </div>
          </div>

          {/* Save & Data Controls */}
          <div className="pt-4 border-t border-[var(--border-primary)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" />
                Сохранение и данные
              </span>
              <button
                type="button"
                onClick={() => {
                  onManualSave();
                  showTempToast('Игра сохранена!');
                }}
                className="sci-btn-primary px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                Сохранить сейчас
              </button>
            </div>

            <ToggleRow
              label="Оффлайн-прогресс"
              description="Начислять пассивные Поинты за время отсутствия в игре"
              checked={s.offlineProgress}
              onChange={(v) => onUpdateSettings({ offlineProgress: v })}
            />

            <div className="flex gap-2">
              <input
                type="text"
                value={saveCodeInput}
                onChange={(e) => setSaveCodeInput(e.target.value)}
                placeholder="Вставьте код сохранения или нажмите Экспорт..."
                className="flex-1 rounded-xl px-3 py-2 text-xs sci-subtle focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
              />
              <button
                type="button"
                onClick={handleCopyExport}
                title="Экспортировать код сохранения"
                className="px-3 py-2 rounded-xl text-xs font-bold sci-subtle hover:bg-indigo-500/20 flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                <Download className="w-3.5 h-3.5" />
                Экспорт
              </button>
              <button
                type="button"
                onClick={handleImport}
                title="Импортировать код сохранения"
                className="px-3 py-2 rounded-xl text-xs font-bold sci-subtle hover:bg-indigo-500/20 flex items-center gap-1"
              >
                <Upload className="w-3.5 h-3.5" />
                Импорт
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. RNG AUTO-SKIP & KEEP CONFIGURATION */}
      <div
        ref={rngRef}
        className="sci-card rounded-3xl p-5 md:p-6 space-y-5 border-violet-400/40"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300 border border-fuchsia-400/35 mb-1">
              <Dices className="w-3.5 h-3.5" />
              ФИЛЬТР РУЛЕТКИ АУР
            </div>
            <h2 className="font-extrabold text-lg md:text-xl">
              Настройка RNG: Авто-скип и Выбор Аур
            </h2>
            <p className="text-xs md:text-sm text-[var(--text-secondary)]">
              Выбери, какие ауры игра должна <strong>автоматически скипать</strong> при
              выпадении, а какие — <strong>оставлять на выбор</strong> (чтобы ты мог
              экипировать или скипнуть вручную).
            </p>
          </div>

          {/* Quick Bulk Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyPresetBelowRarity(1)}
              className="px-3 py-2 rounded-xl text-xs font-bold sci-subtle hover:bg-emerald-500/20 transition"
            >
              Оставить все на выбор
            </button>
            <button
              type="button"
              onClick={() => applyPresetBelowRarity(20)}
              className="px-3 py-2 rounded-xl text-xs font-bold sci-subtle hover:bg-indigo-500/20 transition"
            >
              Скипать чаще 1 из 20
            </button>
            <button
              type="button"
              onClick={() => applyPresetBelowRarity(75)}
              className="px-3 py-2 rounded-xl text-xs font-bold sci-subtle hover:bg-indigo-500/20 transition"
            >
              Скипать чаще 1 из 75
            </button>
            <button
              type="button"
              onClick={applyPresetWeakerThanEquipped}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-violet-500/20 border border-violet-400/40 text-violet-700 dark:text-violet-200 hover:bg-violet-500/30 transition"
            >
              Скипать слабее надетой
            </button>
          </div>
        </div>

        {/* Smart RNG Protection Rules */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <ToggleRow
            label="Защита более редких аур"
            description="Никогда не авто-скипать ауру, если она реже твоей текущей надетой"
            checked={s.rng.protectRarerThanEquipped}
            onChange={(v) => onUpdateRngSettings({ protectRarerThanEquipped: v })}
          />
          <ToggleRow
            label="Оставлять новые открытия"
            description="Останавливать авто-скип, если аура выпала впервые для Индекса"
            checked={s.rng.alwaysKeepUndiscovered}
            onChange={(v) => onUpdateRngSettings({ alwaysKeepUndiscovered: v })}
          />
          <ToggleRow
            label="Показать названия закрытых аур"
            description="Раскрыть имена всех 16 аур в списке фильтра ниже"
            checked={revealAllAuraNames}
            onChange={setRevealAllAuraNames}
          />
        </div>

        {/* Per-Aura Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {AURAS.map((aura) => {
            const discovered = (state.discoveredAuras[aura.id] ?? 0) > 0;
            const action = s.rng.auraRules[aura.id] ?? 'keep';
            const tierMeta = AURA_TIER_META[aura.tier];
            const showName = discovered || revealAllAuraNames;

            return (
              <div
                key={aura.id}
                className="sci-subtle rounded-2xl p-3 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tierMeta.badgeClass}`}
                    >
                      {tierMeta.label}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-[var(--text-secondary)]">
                      {formatRarity(aura.rarity)}
                    </span>
                  </div>
                  <div className="font-extrabold text-sm mt-1.5 truncate">
                    {showName ? aura.name : '??? (Не открыта)'}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] line-clamp-1 mt-0.5">
                    {showName ? aura.abilitySummary : 'Скрытая аура рулетки'}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/10 dark:bg-black/25">
                  <button
                    type="button"
                    onClick={() => onSetAuraRule(aura.id, 'keep')}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition ${
                      action === 'keep'
                        ? 'bg-emerald-500 text-white shadow'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    На выбор
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetAuraRule(aura.id, 'skip')}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition ${
                      action === 'skip'
                        ? 'bg-rose-500 text-white shadow'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Авто-скип
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. STATS & DANGER ZONE */}
      <div className="sci-card rounded-3xl p-5 md:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-[var(--text-secondary)]">
          <span>
            Время в игре:{' '}
            <strong className="text-[var(--text-primary)]">
              {formatDuration(state.stats.playTimeSec)}
            </strong>
          </span>
          <span>
            Всего Поинтов за всё время:{' '}
            <strong className="text-[var(--text-primary)] tabular-nums">
              {formatNumber(state.stats.allTimePointsEarned, fmt)}
            </strong>
          </span>
          <span>
            Макс. Поинтов:{' '}
            <strong className="text-[var(--text-primary)] tabular-nums">
              {formatNumber(state.stats.highestPoints, fmt)}
            </strong>
          </span>
          <span>
            Лучшая выбитая аура:{' '}
            <strong className="text-[var(--text-primary)]">
              {state.stats.bestAuraRarity > 0
                ? formatRarity(state.stats.bestAuraRarity)
                : '—'}
            </strong>
          </span>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2.5 rounded-xl text-xs font-bold border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 flex items-center gap-1.5 shrink-0 transition"
          >
            <Trash2 className="w-4 h-4" />
            Полный сброс сохранения
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-bold text-rose-500">Точно удалить всё?</span>
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onHardReset();
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500"
            >
              Да, сбросить
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-2 rounded-xl text-xs font-semibold sci-subtle"
            >
              Отмена
            </button>
          </div>
        )}
      </div>

      {/* Тихая кнопка в самом низу угла — только ЭТАЖ 1, только если ЭТАЖ 2 открыт */}
      {state.floor === 1 && state.floor2Unlocked && !state.grandSecretArmed && (
        <button
          type="button"
          aria-label="почему здесь пробелы исчезают…"
          title=" "
          onClick={onArmGrandSecret}
          className="absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full bg-neutral-300 dark:bg-white/70 opacity-30 hover:opacity-95 transition-opacity cursor-crosshair"
          style={{ boxShadow: '0 0 5px rgba(255,255,255,0.75)' }}
        />
      )}
    </div>
  );
};

const ToggleRow: React.FC<{
  label: string;
  description: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}> = ({ label, description, checked, onChange }) => (
  <div className="sci-subtle rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
    <div>
      <div className="text-xs font-bold">{label}</div>
      <div className="text-[11px] text-[var(--text-secondary)]">
        {description}
      </div>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
        checked
          ? 'bg-gradient-to-r from-cyan-500 to-violet-600'
          : 'bg-slate-400/40 dark:bg-slate-700'
      }`}
    >
      <div
        className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

const SliderRow: React.FC<{
  label: string;
  value: number;
  onChange: (val: number) => void;
}> = ({ label, value, onChange }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-xs font-semibold">
      <span>{label}</span>
      <span className="font-mono tabular-nums text-cyan-600 dark:text-cyan-300">
        {value}%
      </span>
    </div>
    <input
      type="range"
      min={0}
      max={100}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-indigo-500 cursor-pointer h-2 rounded-lg"
    />
  </div>
);
