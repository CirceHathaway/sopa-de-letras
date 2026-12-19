import React from 'react';
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Grid3x3,
  Timer,
  Swords,
  ChevronRight,
  RotateCcw
} from 'lucide-react';
import { VIVID_COLORS } from '../data/gameConfig';
import { formatTime } from '../utils/puzzleEngine';

const TOP_WORDS = [
  [
    { ch: 'E', tilt: '-2.5deg', colorIdx: 0 },
    { ch: 'L', tilt: '2deg', colorIdx: 2 },
    { ch: 'I', tilt: '-1.5deg', colorIdx: 5 },
    { ch: 'G', tilt: '2.5deg', colorIdx: 8 },
    { ch: 'E', tilt: '-2deg', colorIdx: 11 }
  ],
  [
    { ch: 'T', tilt: '2deg', colorIdx: 4 },
    { ch: 'U', tilt: '-2.5deg', colorIdx: 9 }
  ]
];

const BOTTOM_WORD = [
  { ch: 'D', tilt: '-2deg', colorIdx: 6 },
  { ch: 'E', tilt: '2deg', colorIdx: 1 },
  { ch: 'S', tilt: '-1.8deg', colorIdx: 7 },
  { ch: 'A', tilt: '2.5deg', colorIdx: 12 },
  { ch: 'F', tilt: '-2.2deg', colorIdx: 3 },
  { ch: 'Í', tilt: '1.8deg', colorIdx: 10 },
  { ch: 'O', tilt: '-2.5deg', colorIdx: 13 }
];

function ModeTile({ ch, tilt, colorIdx }) {
  return (
    <span
      className="font-display font-black text-white letter-shadow inline-flex items-center justify-center select-none shrink-0 leading-none transition-transform duration-200 hover:scale-105"
      style={{
        width: 'clamp(34px, 10.4vw, 76px)',
        height: 'clamp(38px, 11.4vw, 82px)',
        fontSize: 'clamp(1.25rem, 5.2vw, 2.95rem)',
        borderRadius: 'clamp(9px, 2.4vw, 18px)',
        backgroundColor: VIVID_COLORS[colorIdx % VIVID_COLORS.length],
        transform: `rotate(${tilt})`,
        boxShadow:
          'inset 0 2px 0 rgba(255,255,255,0.38), inset 0 -4px 0 rgba(0,0,0,0.22), 0 6px 0 rgba(0,0,0,0.24), 0 12px 24px rgba(0,0,0,0.22)'
      }}
    >
      {ch}
    </span>
  );
}

export default function ModeScreen({
  saoSavedFloor,
  saoSavedTime,
  muted,
  themeMode,
  onSelectMode,
  onResetSao,
  onBack,
  onToggleMute,
  onToggleTheme
}) {
  const hasSaoProgress = saoSavedFloor > 0 || saoSavedTime > 0;

  return (
    <div className="relative z-10 w-full min-h-[100dvh] flex flex-col px-3 sm:px-6 pt-16 pb-10 overflow-y-auto overflow-x-hidden">
      {/* Barra superior fija */}
      <div
        className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between px-4 sm:px-6 pointer-events-none"
        style={{ paddingTop: 'max(0.85rem, env(safe-area-inset-top))' }}
      >
        <button
          type="button"
          onClick={onBack}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-xl border font-display font-bold text-xs sm:text-sm transition active:scale-95 cursor-pointer"
          style={{
            backgroundColor: 'var(--pill-bg)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--ink)'
          }}
          aria-label="Volver al menú"
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          <span>Volver</span>
        </button>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2.5 sm:p-3 rounded-xl border transition active:scale-95 cursor-pointer"
            style={{
              backgroundColor: 'var(--pill-bg)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink)'
            }}
            aria-label={muted ? 'Activar sonido' : 'Silenciar'}
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="p-2.5 sm:p-3 rounded-xl border transition active:scale-95 cursor-pointer"
            style={{
              backgroundColor: 'var(--pill-bg)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink)'
            }}
            aria-label="Cambiar tema"
          >
            {themeMode === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Contenido centrado */}
      <main className="my-auto w-full max-w-5xl mx-auto flex flex-col items-center justify-center text-center gap-7 sm:gap-9 py-4 animate-fade-up">
        {/* Cartel "ELIGE TU DESAFÍO" */}
        <div className="flex flex-col items-center gap-3 sm:gap-4 w-full">
          <div
            aria-label="ELIGE TU DESAFÍO"
            className="flex flex-col items-center py-2 w-full"
            style={{ gap: 'clamp(10px, 2.6vw, 20px)' }}
          >
            {/* Fila 1: ELIGE TU */}
            <div
              className="flex flex-nowrap items-center justify-center"
              style={{ gap: 'clamp(10px, 3vw, 26px)' }}
            >
              {TOP_WORDS.map((word, wIdx) => (
                <div
                  key={wIdx}
                  className="flex flex-nowrap items-center"
                  style={{ gap: 'clamp(3px, 1vw, 10px)' }}
                >
                  {word.map((tile, tIdx) => (
                    <ModeTile key={`${wIdx}-${tIdx}`} {...tile} />
                  ))}
                </div>
              ))}
            </div>

            {/* Fila 2: DESAFÍO */}
            <div
              className="flex flex-nowrap items-center justify-center"
              style={{ gap: 'clamp(3px, 1vw, 10px)' }}
            >
              {BOTTOM_WORD.map((tile, tIdx) => (
                <ModeTile key={tIdx} {...tile} />
              ))}
            </div>
          </div>

          <p
            className="text-sm sm:text-base md:text-lg max-w-md leading-relaxed px-2"
            style={{ color: 'var(--ink-muted)' }}
          >
            Seleccioná un modo para empezar la partida
          </p>
        </div>

        {/* Tarjetas de modos */}
        <div className="w-full max-w-md md:max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 px-1 sm:px-0">
          {/* Tradicional */}
          <button
            type="button"
            onClick={() => onSelectMode('traditional')}
            className="tray-bezel rounded-3xl p-5 sm:p-6 flex flex-col justify-between text-left gap-4 transition hover:-translate-y-0.5 hover:brightness-105 active:scale-[0.98] cursor-pointer h-full"
          >
            <div className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <div
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-white shrink-0"
                  style={{
                    backgroundColor: '#10b981',
                    boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.3), 0 6px 16px rgba(16,185,129,0.28)'
                  }}
                >
                  <Grid3x3 className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <span
                  className="text-[11px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
                  style={{
                    backgroundColor: 'rgba(16,185,129,0.16)',
                    color: '#34d399'
                  }}
                >
                  10 Niveles
                </span>
              </div>

              <div>
                <h2
                  className="font-display font-extrabold text-xl sm:text-2xl"
                  style={{ color: 'var(--ink)' }}
                >
                  Tradicional
                </h2>
                <p
                  className="text-sm sm:text-[15px] mt-1.5 leading-relaxed"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  Avanzá a tu ritmo sin límite de tiempo a través de dificultades progresivas.
                </p>
              </div>
            </div>

            <div
              className="flex items-center justify-between pt-3 border-t text-sm font-display font-bold"
              style={{ borderColor: 'var(--border-subtle)', color: '#34d399' }}
            >
              <span>Jugar clásico</span>
              <ChevronRight className="w-5 h-5" />
            </div>
          </button>

          {/* Eliminación */}
          <button
            type="button"
            onClick={() => onSelectMode('elimination')}
            className="tray-bezel rounded-3xl p-5 sm:p-6 flex flex-col justify-between text-left gap-4 transition hover:-translate-y-0.5 hover:brightness-105 active:scale-[0.98] cursor-pointer h-full"
          >
            <div className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <div
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-white shrink-0"
                  style={{
                    backgroundColor: '#f97316',
                    boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.3), 0 6px 16px rgba(249,115,22,0.28)'
                  }}
                >
                  <Timer className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <span
                  className="text-[11px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
                  style={{
                    backgroundColor: 'rgba(249,115,22,0.16)',
                    color: '#fb923c'
                  }}
                >
                  Contrarreloj
                </span>
              </div>

              <div>
                <h2
                  className="font-display font-extrabold text-xl sm:text-2xl"
                  style={{ color: 'var(--ink)' }}
                >
                  Eliminación
                </h2>
                <p
                  className="text-sm sm:text-[15px] mt-1.5 leading-relaxed"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  Completá los 10 niveles antes de que llegue a cero. Sumás +5s por palabra.
                </p>
              </div>
            </div>

            <div
              className="flex items-center justify-between pt-3 border-t text-sm font-display font-bold"
              style={{ borderColor: 'var(--border-subtle)', color: '#fb923c' }}
            >
              <span>Desafiar reloj</span>
              <ChevronRight className="w-5 h-5" />
            </div>
          </button>

          {/* Modo SAO (100 pisos) */}
          <div className="tray-bezel rounded-3xl flex flex-col overflow-hidden transition hover:-translate-y-0.5 h-full">
            <button
              type="button"
              onClick={() => onSelectMode('sao')}
              className="p-5 sm:p-6 flex flex-col justify-between text-left gap-4 flex-1 transition hover:brightness-105 active:scale-[0.98] cursor-pointer"
            >
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-white shrink-0"
                    style={{
                      backgroundColor: '#8b5cf6',
                      boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.3), 0 6px 16px rgba(139,92,246,0.3)'
                    }}
                  >
                    <Swords className="w-6 h-6 sm:w-7 sm:h-7" />
                  </div>
                  <span
                    className="text-[11px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
                    style={{
                      backgroundColor: 'rgba(139,92,246,0.18)',
                      color: '#c4b5fd'
                    }}
                  >
                    100 Pisos
                  </span>
                </div>

                <div>
                  <h2
                    className="font-display font-extrabold text-xl sm:text-2xl"
                    style={{ color: 'var(--ink)' }}
                  >
                    Modo SAO
                  </h2>
                  <p
                    className="text-sm sm:text-[15px] mt-1.5 leading-relaxed"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    14 palabras por piso con guardado automático. ¿Podés llegar al piso 100?
                  </p>
                </div>
              </div>

              {!hasSaoProgress && (
                <div
                  className="flex items-center justify-between pt-3 border-t text-sm font-display font-bold"
                  style={{ borderColor: 'var(--border-subtle)', color: '#c4b5fd' }}
                >
                  <span>Entrar a la torre</span>
                  <ChevronRight className="w-5 h-5" />
                </div>
              )}

              {hasSaoProgress && (
                <div
                  className="flex items-center justify-between pt-3 border-t text-sm font-display font-bold"
                  style={{ borderColor: 'var(--border-subtle)', color: '#c4b5fd' }}
                >
                  <span className="tabular-nums">
                    Retomar · Piso {saoSavedFloor + 1}/100 ({formatTime(saoSavedTime)})
                  </span>
                  <ChevronRight className="w-5 h-5 shrink-0" />
                </div>
              )}
            </button>

            {hasSaoProgress && (
              <div
                className="px-5 py-2.5 border-t flex items-center justify-end"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--pill-bg)'
                }}
              >
                <button
                  type="button"
                  onClick={onResetSao}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-400 hover:text-rose-300 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reiniciar progreso SAO</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
