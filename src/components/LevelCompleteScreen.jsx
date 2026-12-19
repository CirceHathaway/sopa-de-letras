import React from 'react';
import { ChevronRight, Save, Loader2, Clock, Trophy } from 'lucide-react';
import { ConfettiBurst } from './SharedUI';
import { VIVID_COLORS } from '../data/gameConfig';
import { formatTime } from '../utils/puzzleEngine';

const TILTS = ['-3deg', '2deg', '-1.5deg', '2.5deg', '-2deg', '1.8deg'];

function CompleteTile({ ch, index, isLongSingle }) {
  const bg = VIVID_COLORS[index % VIVID_COLORS.length];
  const tilt = TILTS[index % TILTS.length];

  return (
    <span
      className={`font-display font-black text-white letter-shadow inline-flex items-center justify-center select-none shrink-0 leading-none ${
        isLongSingle
          ? 'w-[clamp(30px,10vw,58px)] h-[clamp(34px,11vw,64px)] lg:w-[clamp(48px,5.2vw,62px)] lg:h-[clamp(52px,5.7vw,68px)] text-[clamp(1.2rem,5.2vw,2.35rem)] lg:text-[clamp(1.85rem,2.7vw,2.5rem)] rounded-[clamp(8px,2.2vw,15px)]'
          : 'w-[clamp(26px,8.3vw,68px)] h-[clamp(30px,9.2vw,74px)] text-[clamp(1.05rem,4.7vw,2.65rem)] rounded-[clamp(7px,2vw,16px)]'
      }`}
      style={{
        backgroundColor: bg,
        transform: `rotate(${tilt})`,
        boxShadow:
          'inset 0 2px 0 rgba(255,255,255,0.38), inset 0 -3px 0 rgba(0,0,0,0.22), 0 5px 0 rgba(0,0,0,0.24), 0 10px 20px rgba(0,0,0,0.22)'
      }}
    >
      {ch}
    </span>
  );
}

function VictoryTitle({ titleText, isSaoFinal }) {
  if (isSaoFinal) {
    // En celular/tablet se divide en 2 filas de 8 para que no quede diminuto; en escritorio va en 1 fila
    const full = Array.from(titleText);
    return (
      <div aria-label={titleText} className="w-full py-2 flex justify-center">
        <div className="flex lg:hidden flex-col items-center gap-2.5 sm:gap-3">
          <div className="flex flex-nowrap items-center justify-center gap-1 sm:gap-1.5">
            {full.slice(0, 8).map((ch, i) => (
              <CompleteTile key={`a-${i}`} ch={ch} index={i} isLongSingle />
            ))}
          </div>
          <div className="flex flex-nowrap items-center justify-center gap-1 sm:gap-1.5">
            {full.slice(8).map((ch, i) => (
              <CompleteTile key={`b-${i}`} ch={ch} index={i + 8} isLongSingle />
            ))}
          </div>
        </div>

        <div className="hidden lg:flex flex-nowrap items-center justify-center gap-1.5">
          {full.map((ch, i) => (
            <CompleteTile key={`f-${i}`} ch={ch} index={i} isLongSingle />
          ))}
        </div>
      </div>
    );
  }

  const lines = titleText.split(' ');
  let runningIdx = 0;

  return (
    <div
      aria-label={titleText}
      className="w-full py-2 flex flex-col items-center"
      style={{ gap: 'clamp(8px, 2.2vw, 18px)' }}
    >
      {lines.map((line, lIdx) => (
        <div
          key={lIdx}
          className="flex flex-nowrap items-center justify-center"
          style={{ gap: 'clamp(2.5px, 0.7vw, 8px)' }}
        >
          {Array.from(line).map((ch, cIdx) => {
            const tileIdx = runningIdx++;
            return <CompleteTile key={`${lIdx}-${cIdx}`} ch={ch} index={tileIdx} isLongSingle={false} />;
          })}
        </div>
      ))}
    </div>
  );
}

export default function LevelCompleteScreen({
  mode,
  isFinalLevel,
  levelNumber,
  totalSeconds,
  playerName,
  saving,
  onChangeName,
  onNextLevel,
  onSaveScore
}) {
  const isSao = mode === 'sao';
  const isSaoFinal = isSao && isFinalLevel;

  const titleText = isSaoFinal
    ? '¡CONGRATULATION!'
    : isSao
      ? 'PISO COMPLETADO'
      : isFinalLevel
        ? 'JUEGO COMPLETADO'
        : 'NIVEL COMPLETADO';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!saving) onSaveScore();
  };

  return (
    <div className="relative z-10 w-full min-h-[100dvh] flex flex-col items-center justify-center px-3 sm:px-6 py-8 sm:py-10 overflow-y-auto overflow-x-hidden">
      <ConfettiBurst />

      <main className="my-auto w-full max-w-6xl mx-auto flex flex-col items-center text-center gap-6 sm:gap-7 animate-fade-up">
        <div
          className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl flex items-center justify-center text-white shadow-xl"
          style={{
            backgroundColor: isSaoFinal ? '#8b5cf6' : 'var(--accent)',
            boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.35), 0 10px 28px rgba(0,0,0,0.28)'
          }}
        >
          <Trophy className="w-10 h-10 sm:w-12 sm:h-12" />
        </div>

        <VictoryTitle titleText={titleText} isSaoFinal={isSaoFinal} />

        <div className="w-full max-w-sm sm:max-w-md md:max-w-lg flex flex-col items-center gap-5 sm:gap-6 px-1 sm:px-0">
          <div className="w-full tray-bezel rounded-3xl p-6 sm:p-8 flex flex-col items-center gap-2.5">
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
              {isSaoFinal
                ? 'Completaste los 100 pisos'
                : isSao
                  ? `Piso ${levelNumber} de 100 superado`
                  : isFinalLevel
                    ? 'Completaste los 10 niveles'
                    : `Nivel ${levelNumber} de 10 superado`}
            </span>

            <div
              className="flex items-center gap-2.5 text-3xl sm:text-5xl font-display font-bold tabular-nums"
              style={{ color: 'var(--ink)' }}
            >
              <Clock className="w-7 h-7 sm:w-9 sm:h-9" style={{ color: 'var(--accent)' }} />
              <span>{formatTime(totalSeconds)}</span>
            </div>
            <span className="text-xs sm:text-sm" style={{ color: 'var(--ink-muted)' }}>
              {isSaoFinal ? 'Tiempo Final SAO' : 'Tiempo total acumulado'}
            </span>
          </div>

          {isFinalLevel ? (
            // Al terminar el modo normal o el Piso 100 de SAO se guarda y vuelve directo al menú (sin botón Volver al Menú)
            <form onSubmit={handleSubmit} className="w-full flex flex-col gap-3.5">
              <input
                type="text"
                value={playerName}
                onChange={(e) => onChangeName(e.target.value.slice(0, 14))}
                placeholder="Tu Nombre (Máx 14)"
                maxLength={14}
                autoFocus
                className="w-full py-4 px-4 rounded-2xl border text-center font-display font-bold text-base sm:text-lg outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--pill-bg)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--ink)'
                }}
              />

              <button
                type="submit"
                disabled={saving}
                className="w-full py-4 sm:py-5 px-6 rounded-2xl font-display font-bold text-lg sm:text-xl text-white flex items-center justify-center gap-2.5 shadow-xl transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                style={{ backgroundColor: isSaoFinal ? '#8b5cf6' : 'var(--accent)' }}
              >
                {saving ? (
                  <>
                    <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5 sm:w-6 sm:h-6" />
                    Guardar
                  </>
                )}
              </button>
            </form>
          ) : (
            <button
              onClick={onNextLevel}
              className="w-full py-4 sm:py-5 px-6 rounded-2xl font-display font-bold text-lg sm:text-xl text-white flex items-center justify-center gap-2.5 shadow-xl transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
              style={{ backgroundColor: isSao ? '#8b5cf6' : 'var(--accent)' }}
            >
              {isSao ? 'Siguiente Piso' : 'Siguiente Nivel'}
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
