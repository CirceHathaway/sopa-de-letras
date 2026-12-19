import React from 'react';
import {
  Menu,
  Lightbulb,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Infinity as InfinityIcon,
  Clock
} from 'lucide-react';
import { formatTime, getDifficultyLabel } from '../utils/puzzleEngine';

export default function GameHud({
  mode,
  levelNumber,
  totalLevels,
  difficulty,
  totalSeconds,
  levelSeconds,
  maxLevelSeconds,
  foundCount,
  totalWords,
  liveWord,
  statusBanner,
  hintsLeft,
  hintCooldown,
  muted,
  themeMode,
  onToggleMute,
  onToggleTheme,
  onUseHint,
  onOpenExit
}) {
  const isElim = mode === 'elimination';
  const isSao = mode === 'sao';
  const isDanger = isElim && levelSeconds <= 10;
  const pct = totalWords > 0 ? Math.round((foundCount / totalWords) * 100) : 0;

  // Anillo SVG para Eliminación
  const ringR = 14;
  const ringC = 2 * Math.PI * ringR;
  const timeFrac =
    isElim && maxLevelSeconds > 0
      ? Math.max(0, Math.min(1, levelSeconds / maxLevelSeconds))
      : 1;
  const ringOffset = ringC * (1 - timeFrac);

  return (
    <header
      className="w-full max-w-6xl mx-auto px-2.5 sm:px-5 pt-2 pb-1.5 flex flex-col gap-1.5 shrink-0"
      style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}
    >
      {/* Fila superior compacta */}
      <div className="flex items-center justify-between gap-2">
        {/* Menú + Nivel */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            onClick={onOpenExit}
            className="p-2 rounded-xl border transition active:scale-95 cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--pill-bg)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink)'
            }}
            aria-label="Menú"
          >
            <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <div
            className="px-2.5 sm:px-3 py-1.5 rounded-xl border flex items-center gap-1.5 min-w-0"
            style={{
              backgroundColor: 'var(--pill-bg)',
              borderColor: 'var(--border-subtle)'
            }}
          >
            <span className="font-display font-bold text-xs sm:text-sm tabular-nums whitespace-nowrap">
              {isSao ? `Piso ${levelNumber}/${totalLevels}` : `Nivel ${levelNumber}/${totalLevels}`}
            </span>
            <span
              className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {getDifficultyLabel(difficulty)}
            </span>
          </div>
        </div>

        {/* Temporizador (oculto en SAO) */}
        <div className="shrink-0">
          {isSao ? (
            <div
              className="px-2.5 py-1.5 rounded-xl border flex items-center gap-1 text-xs font-bold"
              style={{
                backgroundColor: 'var(--pill-bg)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-muted)'
              }}
              title="Tiempo total guardado en segundo plano"
            >
              <InfinityIcon className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <span className="hidden sm:inline">SAO</span>
            </div>
          ) : isElim ? (
            <div
              className={`px-2.5 py-1 rounded-xl border flex items-center gap-1.5 ${
                isDanger ? 'bg-rose-600/25 border-rose-500 text-rose-400 animate-pulse' : ''
              }`}
              style={
                !isDanger
                  ? {
                      backgroundColor: 'var(--pill-bg)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--ink)'
                    }
                  : undefined
              }
            >
              <svg width="34" height="34" viewBox="0 0 36 36" className="shrink-0 -rotate-90">
                <circle
                  cx="18"
                  cy="18"
                  r={ringR}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.18"
                  strokeWidth="3.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r={ringR}
                  fill="none"
                  stroke={isDanger ? '#f43f5e' : 'var(--accent)'}
                  strokeWidth="3.5"
                  strokeDasharray={ringC}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  className="transition-all duration-300"
                />
              </svg>
              <span className="font-display font-bold text-sm sm:text-base tabular-nums pr-0.5">
                {formatTime(levelSeconds)}
              </span>
            </div>
          ) : (
            <div
              className="px-2.5 sm:px-3 py-1.5 rounded-xl border flex items-center gap-1.5"
              style={{
                backgroundColor: 'var(--pill-bg)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink)'
              }}
            >
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: 'var(--accent)' }} />
              <span className="font-display font-bold text-xs sm:text-sm tabular-nums">
                {formatTime(totalSeconds)}
              </span>
            </div>
          )}
        </div>

        {/* Acciones rápidas: Pista / Sonido / Tema */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={onUseHint}
            disabled={hintsLeft <= 0 || hintCooldown > 0}
            className="relative px-2.5 py-2 rounded-xl border flex items-center gap-1 text-xs font-bold transition active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            style={{
              backgroundColor: 'var(--pill-bg)',
              borderColor: hintsLeft > 0 ? '#facc1566' : 'var(--border-subtle)',
              color: hintsLeft > 0 ? '#facc15' : 'var(--ink-muted)'
            }}
            title="Mostrar pista"
            aria-label="Usar pista"
          >
            <Lightbulb className="w-4 h-4" />
            <span className="tabular-nums">{hintCooldown > 0 ? `${hintCooldown}s` : hintsLeft}</span>
          </button>

          <button
            onClick={onToggleMute}
            className="p-2 rounded-xl border transition active:scale-95 cursor-pointer"
            style={{
              backgroundColor: 'var(--pill-bg)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink)'
            }}
            aria-label={muted ? 'Activar sonido' : 'Silenciar'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={onToggleTheme}
            className="p-2 rounded-xl border transition active:scale-95 cursor-pointer"
            style={{
              backgroundColor: 'var(--pill-bg)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink)'
            }}
            aria-label="Cambiar tema"
          >
            {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Cápsula fija de palabra activa + barra de progreso */}
      <div className="flex items-center gap-2.5">
        <div className="flex-1 h-8 rounded-full border flex items-center justify-center px-3 overflow-hidden"
          style={{
            backgroundColor: liveWord ? 'var(--accent-soft)' : 'var(--pill-bg)',
            borderColor: liveWord ? 'var(--accent)' : 'var(--border-subtle)'
          }}
        >
          <span
            className="font-display font-bold text-xs sm:text-sm tracking-wide truncate"
            style={{ color: liveWord ? 'var(--ink)' : 'var(--ink-muted)' }}
          >
            {liveWord || statusBanner || 'Encuentra las palabras'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
              className="w-16 sm:w-24 h-2 rounded-full overflow-hidden"
              style={{ backgroundColor: 'rgba(148, 163, 184, 0.25)' }}
            >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }}
            />
          </div>
          <span className="font-display text-xs font-bold tabular-nums w-9 text-right" style={{ color: 'var(--ink-muted)' }}>
            {foundCount}/{totalWords}
          </span>
        </div>
      </div>
    </header>
  );
}
