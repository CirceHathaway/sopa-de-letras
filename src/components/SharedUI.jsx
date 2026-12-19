import React, { useMemo } from 'react';
import { Check, X } from 'lucide-react';
import { VIVID_COLORS } from '../data/gameConfig';

export function AmbientGlyphs({ active }) {
  const glyphs = useMemo(() => {
    const chars = ['S', 'O', 'P', 'A', 'Ñ', 'L', 'E', 'T', 'R', 'M', 'I', 'N', 'D'];
    return chars.map((ch, i) => ({
      id: i,
      ch,
      left: `${(i * 7.8 + (i % 3) * 1.6) % 94}%`,
      size: 22 + (i % 4) * 12,
      duration: 24 + (i % 5) * 6,
      delay: -(i * 3.1)
    }));
  }, []);

  if (!active) return null;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      {glyphs.map((g) => (
        <span
          key={g.id}
          className="font-display font-bold absolute select-none ambient-drift"
          style={{
            left: g.left,
            top: '-8%',
            fontSize: `${g.size}px`,
            color: 'var(--ink)',
            opacity: 'var(--glyph-opacity)',
            animationDuration: `${g.duration}s`,
            animationDelay: `${g.delay}s`
          }}
        >
          {g.ch}
        </span>
      ))}
    </div>
  );
}

export function TileLogo({ text = 'SOPA DE LETRAS', compact = false }) {
  const words = text.split(' ');
  return (
    <div className="flex flex-col items-center gap-1.5 sm:gap-2 select-none" aria-label={text}>
      {words.map((word, wIdx) => (
        <div key={wIdx} className="flex flex-wrap justify-center gap-1 sm:gap-1.5">
          {word.split('').map((ch, cIdx) => {
            const color = VIVID_COLORS[(wIdx * 5 + cIdx) % 6];
            return (
              <span
                key={cIdx}
                className={`font-display logo-tile inline-flex items-center justify-center font-extrabold rounded-xl border ${
                  compact
                    ? 'w-7 h-7 sm:w-9 sm:h-9 text-sm sm:text-lg'
                    : 'w-9 h-9 sm:w-11 sm:h-11 text-lg sm:text-2xl'
                }`}
                style={{
                  borderColor: `${color}55`,
                  boxShadow: `0 4px 0 rgba(0,0,0,0.45), 0 0 14px ${color}25`
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function Toast({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[150] animate-fade-up px-4 w-full max-w-sm flex justify-center">
      <div
        className="px-4 py-2.5 rounded-full flex items-center gap-2.5 text-sm font-semibold shadow-2xl border"
        style={{
          backgroundColor: 'var(--tray-bg)',
          color: 'var(--ink)',
          borderColor: 'var(--accent)'
        }}
      >
        <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
        <span className="truncate">{message}</span>
        <button onClick={onClose} className="opacity-70 hover:opacity-100 ml-1" aria-label="Cerrar">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ConfirmModal({
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancelar',
  danger = false,
  onConfirm,
  onCancel
}) {
  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 animate-fade-in">
      <div
        className="tray-bezel rounded-3xl p-6 max-w-sm w-full text-center"
        style={{ color: 'var(--ink)' }}
      >
        <h3 className="font-display text-2xl font-bold mb-2">{title}</h3>
        <p className="text-sm mb-6 leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
          {description}
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3 rounded-2xl font-bold text-sm border transition active:scale-[0.98] cursor-pointer"
            style={{
              backgroundColor: 'var(--tile-bg)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink)'
            }}
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 py-3 rounded-2xl font-bold text-sm text-white shadow-lg transition active:scale-[0.98] cursor-pointer ${
              danger ? 'bg-rose-600 hover:bg-rose-700' : ''
            }`}
            style={!danger ? { backgroundColor: 'var(--accent)' } : undefined}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConfettiBurst() {
  const pieces = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => ({
      id: i,
      left: `${(i * 3.6) % 100}%`,
      color: VIVID_COLORS[i % VIVID_COLORS.length],
      delay: `${(i % 6) * 0.08}s`,
      duration: `${1.8 + (i % 4) * 0.35}s`,
      rot: `${(i % 2 === 0 ? 1 : -1) * (180 + i * 14)}deg`
    }));
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-[90]" aria-hidden="true">
      {pieces.map((p) => (
        <div
          key={p.id}
          className="confetti-piece absolute -top-4 w-2.5 h-3.5 rounded-sm"
          style={{
            left: p.left,
            backgroundColor: p.color,
            animationDelay: p.delay,
            animationDuration: p.duration,
            '--rot': p.rot
          }}
        />
      ))}
    </div>
  );
}
