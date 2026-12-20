import React from 'react';
import { ArrowLeft, Trophy, Swords, Clock, Loader2, WifiOff, Medal } from 'lucide-react';
import { VIVID_COLORS } from '../data/gameConfig';
import { formatTime } from '../utils/puzzleEngine';

const RECORDS_TILES = [
  { ch: 'R', tilt: '-2.5deg', colorIdx: 0 },
  { ch: 'É', tilt: '2deg', colorIdx: 2 },
  { ch: 'C', tilt: '-1.8deg', colorIdx: 5 },
  { ch: 'O', tilt: '2.5deg', colorIdx: 8 },
  { ch: 'R', tilt: '-2deg', colorIdx: 11 },
  { ch: 'D', tilt: '1.8deg', colorIdx: 4 },
  { ch: 'S', tilt: '-2.5deg', colorIdx: 9 }
];

function RecordTile({ ch, tilt, colorIdx }) {
  return (
    <span
      className="font-display font-black text-white letter-shadow inline-flex items-center justify-center select-none shrink-0 leading-none transition-transform duration-200 hover:scale-105"
      style={{
        width: 'clamp(36px, 11vw, 78px)',
        height: 'clamp(40px, 12vw, 84px)',
        fontSize: 'clamp(1.3rem, 5.4vw, 3rem)',
        borderRadius: 'clamp(9px, 2.5vw, 18px)',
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

function RankBadge({ rank }) {
  if (rank === 1) {
    return (
      <div
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
        style={{ background: 'linear-gradient(135deg, #facc15 0%, #d97706 100%)' }}
      >
        <Medal className="w-5 h-5" />
      </div>
    );
  }
  if (rank === 2) {
    return (
      <div
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
        style={{ background: 'linear-gradient(135deg, #cbd5e1 0%, #64748b 100%)' }}
      >
        <Medal className="w-5 h-5" />
      </div>
    );
  }
  if (rank === 3) {
    return (
      <div
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
        style={{ background: 'linear-gradient(135deg, #fb923c 0%, #c2410c 100%)' }}
      >
        <Medal className="w-5 h-5" />
      </div>
    );
  }
  return (
    <div
      className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 font-display font-extrabold text-sm sm:text-base tabular-nums border"
      style={{
        backgroundColor: 'var(--pill-bg)',
        borderColor: 'var(--border-subtle)',
        color: 'var(--ink-muted)'
      }}
    >
      {rank}
    </div>
  );
}

export default function ScoreboardScreen({
  activeTab,
  scores,
  loading,
  isOnline,
  onSwitchTab,
  onGoMenu
}) {
  const isSaoTab = activeTab === 'sao';

  return (
    <div className="relative z-10 w-full min-h-[100dvh] flex flex-col px-3 sm:px-6 pt-16 pb-10 overflow-y-auto overflow-x-hidden">
      {/* Barra superior fija */}
      <div
        className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between px-4 sm:px-6 pointer-events-none"
        style={{ paddingTop: 'max(0.85rem, env(safe-area-inset-top))' }}
      >
        <button
          type="button"
          onClick={onGoMenu}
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
      </div>

      {/* Contenido centrado */}
      <main className="my-auto w-full max-w-3xl mx-auto flex flex-col items-center gap-6 sm:gap-7 py-4 animate-fade-up">
        {/* Cartel "RÉCORDS" */}
        <div className="flex flex-col items-center gap-3 w-full text-center">
          <div
            aria-label="RÉCORDS"
            className="flex flex-nowrap items-center justify-center py-2"
            style={{ gap: 'clamp(3px, 1vw, 10px)' }}
          >
            {RECORDS_TILES.map((tile, i) => (
              <RecordTile key={i} {...tile} />
            ))}
          </div>

          <p
            className="text-sm sm:text-base md:text-lg max-w-md leading-relaxed px-2"
            style={{ color: 'var(--ink-muted)' }}
          >
            Los mejores tiempos globales
          </p>
        </div>

        {/* Selector de pestañas */}
        <div
          className="w-full max-w-md grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl border"
          style={{
            backgroundColor: 'var(--pill-bg)',
            borderColor: 'var(--border-subtle)'
          }}
        >
          <button
            type="button"
            onClick={() => onSwitchTab('normal')}
            className="py-2.5 sm:py-3 px-3 rounded-xl font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition cursor-pointer"
            style={
              !isSaoTab
                ? { backgroundColor: 'var(--accent)', color: '#ffffff' }
                : { color: 'var(--ink-muted)' }
            }
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>Normal</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchTab('sao')}
            className="py-2.5 sm:py-3 px-3 rounded-xl font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition cursor-pointer"
            style={
              isSaoTab
                ? { backgroundColor: '#8b5cf6', color: '#ffffff' }
                : { color: 'var(--ink-muted)' }
            }
          >
            <Swords className="w-4 h-4 shrink-0" />
            <span>Modo SAO</span>
          </button>
        </div>

        {/* Lista de récords */}
        <section className="w-full max-w-xl tray-bezel rounded-3xl p-4 sm:p-6 min-h-[260px] flex flex-col">
          {loading ? (
            <div
              className="flex-1 flex flex-col items-center justify-center gap-3 py-12"
              style={{ color: 'var(--ink-muted)' }}
            >
              <Loader2 className="w-8 h-8 animate-spin" style={{ color: isSaoTab ? '#8b5cf6' : 'var(--accent)' }} />
              <span className="text-sm sm:text-base font-medium">Cargando récords...</span>
            </div>
          ) : !scores || scores.length === 0 ? (
            <div
              className="flex-1 flex flex-col items-center justify-center gap-2 py-12 text-center"
              style={{ color: 'var(--ink-muted)' }}
            >
              <Trophy className="w-10 h-10 opacity-40 mb-1" />
              <p className="font-display font-bold text-base sm:text-lg" style={{ color: 'var(--ink)' }}>
                Todavía no hay récords
              </p>
              <p className="text-xs sm:text-sm max-w-xs">
                {isSaoTab
                  ? 'Completá los 100 pisos del Modo SAO para inaugurar la tabla.'
                  : 'Completá los 10 niveles para guardar el primer tiempo.'}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 max-h-[55dvh] overflow-y-auto pr-1">
              {scores.map((entry, idx) => (
                <div
                  key={entry.id ?? `${entry.name}-${idx}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl border"
                  style={{
                    backgroundColor: 'var(--pill-bg)',
                    borderColor: idx === 0 ? 'rgba(250,204,21,0.45)' : 'var(--border-subtle)'
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <RankBadge rank={idx + 1} />
                    <div className="min-w-0 text-left">
                      <p
                        className="font-display font-bold text-sm sm:text-base truncate"
                        style={{ color: 'var(--ink)' }}
                      >
                        {entry.name || 'Anónimo'}
                      </p>
                      {(entry.isLocal || entry.local) && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                          Guardado local
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-1.5 font-display font-extrabold text-sm sm:text-base tabular-nums shrink-0"
                    style={{ color: isSaoTab ? '#c4b5fd' : 'var(--accent)' }}
                  >
                    <Clock className="w-4 h-4" />
                    <span>{formatTime(entry.time)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
