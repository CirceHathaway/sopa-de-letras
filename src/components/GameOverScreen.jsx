import React from 'react';
import { Heart, Menu, Clock } from 'lucide-react';
import { formatTime } from '../utils/puzzleEngine';

const GAME_WORD = [
  { ch: 'G', tilt: '-3deg', bg: '#ef4444' },
  { ch: 'A', tilt: '2deg', bg: '#f43f5e' },
  { ch: 'M', tilt: '-2deg', bg: '#e11d48' },
  { ch: 'E', tilt: '2.5deg', bg: '#f97316' }
];

const OVER_WORD = [
  { ch: 'O', tilt: '-2deg', bg: '#dc2626' },
  { ch: 'V', tilt: '3deg', bg: '#db2777' },
  { ch: 'E', tilt: '-2.5deg', bg: '#ea580c' },
  { ch: 'R', tilt: '2deg', bg: '#be123c' }
];

function GameOverTile({ ch, tilt, bg }) {
  return (
    <span
      className="font-display font-black text-white letter-shadow inline-flex items-center justify-center select-none shrink-0 leading-none w-[clamp(52px,17vw,78px)] h-[clamp(56px,18.2vw,84px)] md:w-[clamp(60px,7.8vw,86px)] md:h-[clamp(64px,8.4vw,92px)] text-[clamp(1.95rem,8vw,3.1rem)] md:text-[clamp(2.2rem,4vw,3.4rem)] rounded-[clamp(12px,3.2vw,20px)]"
      style={{
        backgroundColor: bg,
        transform: `rotate(${tilt})`,
        boxShadow:
          'inset 0 2px 0 rgba(255,255,255,0.34), inset 0 -4px 0 rgba(0,0,0,0.28), 0 7px 0 rgba(0,0,0,0.28), 0 14px 28px rgba(220,38,38,0.32)'
      }}
    >
      {ch}
    </span>
  );
}

export default function GameOverScreen({ hasRevived, totalSeconds, onRevive, onGoMenu }) {
  return (
    <div className="relative z-10 w-full min-h-[100dvh] flex flex-col items-center justify-center px-4 sm:px-6 py-10 overflow-y-auto overflow-x-hidden">
      <main className="my-auto w-full max-w-4xl mx-auto flex flex-col items-center text-center gap-7 sm:gap-8 animate-fade-up">
        <div
          aria-label="GAME OVER"
          className="flex flex-col md:flex-row items-center justify-center py-2 gap-3.5 md:gap-8"
        >
          <div className="flex flex-nowrap items-center justify-center gap-1.5 sm:gap-2 md:gap-2.5">
            {GAME_WORD.map((tile, i) => (
              <GameOverTile key={`g-${i}`} {...tile} />
            ))}
          </div>
          <div className="flex flex-nowrap items-center justify-center gap-1.5 sm:gap-2 md:gap-2.5">
            {OVER_WORD.map((tile, i) => (
              <GameOverTile key={`o-${i}`} {...tile} />
            ))}
          </div>
        </div>

        <div className="w-full max-w-sm sm:max-w-md md:max-w-lg flex flex-col items-center gap-4 sm:gap-5">
          <div className="w-full tray-bezel rounded-3xl p-6 sm:p-8 flex flex-col items-center gap-3">
            <p className="text-base sm:text-lg font-medium" style={{ color: 'var(--ink-muted)' }}>
              Se terminó el tiempo en el modo Eliminación
            </p>
            <div
              className="flex items-center gap-2.5 text-3xl sm:text-4xl font-display font-bold tabular-nums"
              style={{ color: 'var(--ink)' }}
            >
              <Clock className="w-7 h-7 sm:w-8 sm:h-8 text-rose-400" />
              <span>{formatTime(totalSeconds)}</span>
            </div>
          </div>

          {!hasRevived && (
            <button
              onClick={onRevive}
              className="w-full py-4 sm:py-5 px-6 rounded-2xl font-display font-bold text-lg sm:text-xl text-white bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center gap-2.5 shadow-xl transition active:scale-[0.98] cursor-pointer"
            >
              <Heart className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
              Revivir (+30s)
            </button>
          )}

          <button
            onClick={onGoMenu}
            className="w-full py-4 px-6 rounded-2xl font-display font-bold text-base sm:text-lg border flex items-center justify-center gap-2.5 transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
            style={{
              backgroundColor: 'var(--tray-bg)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink)'
            }}
          >
            <Menu className="w-5 h-5" />
            Salir al Menú
          </button>
        </div>
      </main>
    </div>
  );
}
