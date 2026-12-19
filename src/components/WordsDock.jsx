import React, { useState } from 'react';
import { ChevronUp, X, Check } from 'lucide-react';

export default function WordsDock({ placedWords, onPulseWord }) {
  const [expanded, setExpanded] = useState(false);

  const pending = placedWords.filter((w) => !w.found);
  const found = placedWords.filter((w) => w.found);
  const sortedForDesktop = [...pending, ...found];

  const renderChip = (item, compact = false) => (
    <button
      key={item.word}
      type="button"
      onClick={() => {
        if (item.found) onPulseWord(item.word);
      }}
      className={`font-display font-bold rounded-xl border transition-all flex items-center gap-1 shrink-0 ${
        compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs sm:text-sm'
      } ${item.found ? 'opacity-80 cursor-pointer hover:opacity-100' : 'cursor-default'}`}
      style={
        item.found
          ? {
              backgroundColor: item.color,
              borderColor: 'rgba(255,255,255,0.35)',
              color: '#ffffff'
            }
          : {
              backgroundColor: 'var(--pill-bg)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink)'
            }
      }
    >
      {item.found && <Check className="w-3 h-3 shrink-0" />}
      <span className={item.found ? 'line-through decoration-white/80' : ''}>{item.word}</span>
    </button>
  );

  return (
    <>
      {/* PANEL LATERAL EN ESCRITORIO (>= 1024px) */}
      <aside className="hidden lg:flex flex-col w-64 xl:w-72 shrink-0 h-full max-h-full tray-bezel rounded-3xl p-4 overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <h3
            className="font-display font-bold text-sm uppercase tracking-wider"
            style={{ color: 'var(--ink-muted)' }}
          >
            Palabras ocultas
          </h3>
          <span
            className="text-xs font-bold px-2 py-0.5 rounded-full tabular-nums text-white"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            {found.length}/{placedWords.length}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 overflow-y-auto pr-1 content-start flex-1">
          {sortedForDesktop.map((item) => renderChip(item, false))}
        </div>

        <p
          className="text-[11px] mt-3 pt-2.5 border-t text-center"
          style={{ color: 'var(--ink-muted)', borderColor: 'var(--border-subtle)' }}
        >
          Tocá una palabra encontrada para resaltarla en el tablero
        </p>
      </aside>

      {/* DOCK COMPACTO INFERIOR EN CELULAR / TABLET (< 1024px) */}
      <section
        className="lg:hidden shrink-0 w-full tray-bezel rounded-t-[20px] border-x-0 border-b-0 px-3 pt-2"
        style={{ paddingBottom: 'max(0.55rem, env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-center justify-between mb-1.5">
          <span
            className="font-display text-[11px] font-bold uppercase tracking-wider"
            style={{ color: 'var(--ink-muted)' }}
          >
            Restantes ({pending.length})
          </span>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border cursor-pointer active:scale-95"
            style={{
              backgroundColor: 'var(--pill-bg)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink)'
            }}
          >
            <span>Ver todas ({placedWords.length})</span>
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-[60px] overflow-hidden justify-center">
          {(pending.length > 0 ? pending : found).slice(0, 8).map((item) => renderChip(item, true))}
        </div>
      </section>

      {/* HOJA EXPANDIBLE PARA VER TODA LA LISTA EN CELULAR / TABLET */}
      {expanded && (
        <div
          className="lg:hidden fixed inset-0 z-[120] bg-black/65 backdrop-blur-sm flex items-end animate-fade-in"
          onClick={() => setExpanded(false)}
        >
          <div
            className="w-full tray-bezel rounded-t-[28px] border-x-0 border-b-0 p-5 max-h-[75dvh] flex flex-col animate-fade-up"
            style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-lg font-bold" style={{ color: 'var(--ink)' }}>
                  Palabras ocultas
                </h3>
                <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                  {found.length} de {placedWords.length} encontradas
                </p>
              </div>
              <button
                onClick={() => setExpanded(false)}
                className="p-2 rounded-xl border cursor-pointer"
                style={{
                  backgroundColor: 'var(--pill-bg)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--ink)'
                }}
                aria-label="Cerrar lista"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 overflow-y-auto content-start">
              {sortedForDesktop.map((item) => renderChip(item, false))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
