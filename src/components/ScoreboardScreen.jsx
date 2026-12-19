import React from 'react';
import { Trophy, Swords, Menu, WifiOff, Globe } from 'lucide-react';
import { TileLogo } from './SharedUI';
import { formatTime } from '../utils/puzzleEngine';

export default function ScoreboardScreen({
  activeTab,
  scores,
  loading,
  isOnline,
  onSwitchTab,
  onGoMenu
}) {
  const rankBadge = (idx) => {
    if (idx === 0) return '🥇';
    if (idx === 1) return '🥈';
    if (idx === 2) return '🥉';
    return `#${idx + 1}`;
  };

  return (
    <div className="relative z-10 w-full min-h-[100dvh] flex flex-col items-center px-5 sm:px-8 pt-12 pb-10 overflow-y-auto">
      <main className="my-auto w-full max-w-md mx-auto flex flex-col items-center gap-5 animate-fade-up">
        <div className="flex flex-col items-center gap-2 text-center">
          <TileLogo text="RECORDS" compact />
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--ink-muted)' }}>
            {isOnline ? (
              <>
                <Globe className="w-3.5 h-3.5 text-emerald-400" />
                Ranking global sincronizado
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                Mostrando récords locales
              </>
            )}
          </div>
        </div>

        {/* Pestañas */}
        <div
          className="w-full p-1.5 rounded-2xl border grid grid-cols-2 gap-1.5"
          style={{
            backgroundColor: 'var(--tray-bg)',
            borderColor: 'var(--border-subtle)'
          }}
        >
          <button
            onClick={() => onSwitchTab('normal')}
            className={`py-2.5 px-3 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'normal' ? 'text-white shadow-lg' : 'opacity-70 hover:opacity-100'
            }`}
            style={
              activeTab === 'normal'
                ? { backgroundColor: 'var(--accent)' }
                : { color: 'var(--ink)' }
            }
          >
            <Trophy className="w-4 h-4" />
            Global (Top 3)
          </button>

          <button
            onClick={() => onSwitchTab('sao')}
            className={`py-2.5 px-3 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'sao' ? 'text-white shadow-lg bg-violet-600' : 'opacity-70 hover:opacity-100'
            }`}
            style={activeTab !== 'sao' ? { color: 'var(--ink)' } : undefined}
          >
            <Swords className="w-4 h-4" />
            SAO (Top 5)
          </button>
        </div>

        {/* Lista de récords */}
        <div className="w-full tray-bezel rounded-3xl p-4 flex flex-col gap-2.5 min-h-[200px] justify-center">
          {loading ? (
            <p className="text-center text-sm py-8" style={{ color: 'var(--ink-muted)' }}>
              Cargando récords...
            </p>
          ) : scores.length === 0 ? (
            <p className="text-center text-sm py-8" style={{ color: 'var(--ink-muted)' }}>
              Aún no hay récords registrados en esta categoría.
            </p>
          ) : (
            scores.map((entry, idx) => (
              <div
                key={`${entry.name}-${entry.time}-${idx}`}
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border"
                style={{
                  backgroundColor: 'var(--pill-bg)',
                  borderColor: idx === 0 ? 'rgba(250,204,21,0.45)' : 'var(--border-subtle)'
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-display font-bold text-lg w-8 text-center shrink-0">
                    {rankBadge(idx)}
                  </span>
                  <span className="font-bold text-sm sm:text-base truncate" style={{ color: 'var(--ink)' }}>
                    {entry.name}
                  </span>
                </div>
                <span className="font-display font-bold text-sm sm:text-base tabular-nums shrink-0" style={{ color: 'var(--accent)' }}>
                  {formatTime(entry.time)}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Botón Menú presente en ambas pestañas */}
        <button
          onClick={onGoMenu}
          className="px-8 py-3.5 rounded-2xl font-display font-bold text-base border flex items-center justify-center gap-2 transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
          style={{
            backgroundColor: 'var(--tray-bg)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--ink)'
          }}
        >
          <Menu className="w-4 h-4" />
          Menú
        </button>
      </main>
    </div>
  );
}
