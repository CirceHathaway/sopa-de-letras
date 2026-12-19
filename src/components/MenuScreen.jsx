import React from 'react';
import {
  Play,
  Trophy,
  Share2,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  WifiOff,
  Download,
  Swords,
  ChevronRight
} from 'lucide-react';
import { VIVID_COLORS } from '../data/gameConfig';
import { formatTime } from '../utils/puzzleEngine';

const TOP_WORDS = [
  [
    { ch: 'S', tilt: '-3deg', colorIdx: 0 },
    { ch: 'O', tilt: '2deg', colorIdx: 2 },
    { ch: 'P', tilt: '-1.5deg', colorIdx: 5 },
    { ch: 'A', tilt: '2.5deg', colorIdx: 8 }
  ],
  [
    { ch: 'D', tilt: '-2deg', colorIdx: 11 },
    { ch: 'E', tilt: '3deg', colorIdx: 4 }
  ]
];

const BOTTOM_WORD = [
  { ch: 'L', tilt: '-2.5deg', colorIdx: 6 },
  { ch: 'E', tilt: '1.5deg', colorIdx: 1 },
  { ch: 'T', tilt: '-2deg', colorIdx: 9 },
  { ch: 'R', tilt: '2.5deg', colorIdx: 3 },
  { ch: 'A', tilt: '-1.5deg', colorIdx: 12 },
  { ch: 'S', tilt: '2deg', colorIdx: 7 }
];

function MenuTile({ ch, tilt, colorIdx }) {
  return (
    <span
      className="font-display font-black text-white letter-shadow inline-flex items-center justify-center select-none shrink-0 leading-none transition-transform duration-200 hover:scale-105"
      style={{
        width: 'clamp(41px, 12.6vw, 88px)',
        height: 'clamp(45px, 13.8vw, 94px)',
        fontSize: 'clamp(1.55rem, 6.8vw, 3.4rem)',
        borderRadius: 'clamp(10px, 3vw, 20px)',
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

export default function MenuScreen({
  saoSavedFloor,
  saoSavedTime,
  muted,
  themeMode,
  isOnline,
  canInstall,
  onPlay,
  onResumeSao,
  onOpenScores,
  onShare,
  onToggleMute,
  onToggleTheme,
  onInstall
}) {
  const hasSaoProgress = saoSavedFloor > 0 || saoSavedTime > 0;

  return (
    <div className="relative z-10 w-full min-h-[100dvh] flex flex-col px-3 sm:px-6 pt-16 pb-10 overflow-y-auto overflow-x-hidden">
      {/* Barra superior fija: no empuja ni descentra el contenido en celular ni escritorio */}
      <div
        className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between px-4 sm:px-6 pointer-events-none"
        style={{ paddingTop: 'max(0.85rem, env(safe-area-inset-top))' }}
      >
        <div className="pointer-events-auto">
          {!isOnline && (
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-bold border"
              style={{
                backgroundColor: 'var(--tray-bg)',
                borderColor: 'rgba(245,158,11,0.45)',
                color: '#fbbf24'
              }}
            >
              <WifiOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              Sin conexión
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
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

      {/* Contenido 100% centrado horizontal y verticalmente en celular, tablet y escritorio */}
      <main className="my-auto w-full max-w-4xl mx-auto flex flex-col items-center justify-center text-center gap-7 sm:gap-9 animate-fade-up">
        <div className="flex flex-col items-center gap-4 sm:gap-5 w-full">
          <div
            aria-label="SOPA DE LETRAS"
            className="flex flex-col items-center py-2 w-full"
            style={{ gap: 'clamp(10px, 2.8vw, 22px)' }}
          >
            {/* Fila 1: SOPA DE */}
            <div
              className="flex flex-nowrap items-center justify-center"
              style={{ gap: 'clamp(8px, 3vw, 26px)' }}
            >
              {TOP_WORDS.map((word, wIdx) => (
                <div
                  key={wIdx}
                  className="flex flex-nowrap items-center"
                  style={{ gap: 'clamp(3px, 1vw, 10px)' }}
                >
                  {word.map((tile, tIdx) => (
                    <MenuTile key={`${wIdx}-${tIdx}`} {...tile} />
                  ))}
                </div>
              ))}
            </div>

            {/* Fila 2: LETRAS */}
            <div
              className="flex flex-nowrap items-center justify-center"
              style={{ gap: 'clamp(3px, 1vw, 10px)' }}
            >
              {BOTTOM_WORD.map((tile, tIdx) => (
                <MenuTile key={tIdx} {...tile} />
              ))}
            </div>
          </div>

          <p
            className="text-base sm:text-lg md:text-xl max-w-md leading-relaxed px-2"
            style={{ color: 'var(--ink-muted)' }}
          >
            Desafía tu mente y llega a lo más alto
          </p>
        </div>

        {/* Acceso rápido y botones principales */}
        <div className="w-full max-w-sm sm:max-w-md flex flex-col gap-3.5 px-2 sm:px-0">
          {hasSaoProgress && (
            <button
              onClick={onResumeSao}
              className="w-full tray-bezel rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 transition hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-white"
                  style={{ backgroundColor: '#8b5cf6' }}
                >
                  <Swords className="w-5 h-5" />
                </div>
                <div className="text-left min-w-0">
                  <p className="font-display font-bold text-sm sm:text-base truncate" style={{ color: 'var(--ink)' }}>
                    Retomar Modo SAO · Piso {saoSavedFloor + 1}/100
                  </p>
                  <p className="text-xs sm:text-sm tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                    Tiempo guardado: {formatTime(saoSavedTime)}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 shrink-0" style={{ color: 'var(--ink-muted)' }} />
            </button>
          )}

          <button
            onClick={onPlay}
            className="w-full py-4 sm:py-5 px-6 rounded-2xl font-display font-bold text-lg sm:text-xl text-white flex items-center justify-center gap-2.5 shadow-xl transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
            style={{
              backgroundColor: 'var(--accent)',
              boxShadow: '0 8px 24px var(--accent-soft)'
            }}
          >
            <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
            JUGAR
          </button>

          <button
            onClick={onOpenScores}
            className="w-full py-4 px-6 rounded-2xl font-display font-bold text-base sm:text-lg border flex items-center justify-center gap-2.5 transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
            style={{
              backgroundColor: 'var(--tray-bg)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink)'
            }}
          >
            <Trophy className="w-5 h-5 text-amber-400" />
            SCORE GLOBAL
          </button>

          <button
            onClick={onShare}
            className="w-full py-3.5 sm:py-4 px-6 rounded-2xl font-display font-bold text-base sm:text-lg border flex items-center justify-center gap-2.5 transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
            style={{
              backgroundColor: 'var(--pill-bg)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink)'
            }}
          >
            <Share2 className="w-4 h-4 sm:w-5 sm:h-5" />
            COMPARTIR
          </button>

          {canInstall && (
            <button
              onClick={onInstall}
              className="w-full py-3 px-5 rounded-2xl text-sm sm:text-base font-bold border flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer mt-1"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent)',
                color: 'var(--ink)'
              }}
            >
              <Download className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: 'var(--accent)' }} />
              Instalar aplicación
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
