import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { getLineCells, snapToValidAxis } from '../utils/puzzleEngine';

export default function SculptedWordBoard({
  grid,
  rows,
  cols,
  placedWords,
  selectionStart,
  selectionEnd,
  hintCells,
  pulseWord,
  shakeError,
  accentColor,
  burstEvent,
  boardKey,
  onStartCell,
  onMoveCell,
  onEndCell
}) {
  const wrapperRef = useRef(null);
  const gridRef = useRef(null);
  const pointerActiveRef = useRef(false);
  const movedRef = useRef(false);
  const completedByTapRef = useRef(false);
  const hadStartBeforeDownRef = useRef(false);
  const lastSnappedRef = useRef(null);
  const dragOriginRef = useRef(null);

  const [layout, setLayout] = useState({ cellSize: 36, gapPx: 3, compact: false });
  const { cellSize, gapPx, compact } = layout;

  useLayoutEffect(() => {
    const compute = () => {
      if (!wrapperRef.current || !rows || !cols) return;
      const rect = wrapperRef.current.getBoundingClientRect();
      const boxW = Math.floor(rect.width);
      const boxH = Math.floor(rect.height);
      if (boxW < 40 || boxH < 40) return;

      const isCompact = window.innerWidth < 640;
      const nextGap = isCompact ? 3 : rows >= 12 || cols >= 14 ? 4 : 5;
      const bezelReserve = isCompact ? 16 : 26;
      const availW = Math.max(80, boxW - bezelReserve);
      const availH = Math.max(80, boxH - bezelReserve);

      const byW = (availW - (cols - 1) * nextGap) / cols;
      const byH = (availH - (rows - 1) * nextGap) / rows;
      const maxCell = isCompact ? 62 : 72;
      const nextCell = Math.max(20, Math.floor(Math.min(byW, byH, maxCell)));

      setLayout((prev) =>
        prev.cellSize === nextCell && prev.gapPx === nextGap && prev.compact === isCompact
          ? prev
          : { cellSize: nextCell, gapPx: nextGap, compact: isCompact }
      );
    };

    compute();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(compute) : null;
    if (ro && wrapperRef.current) ro.observe(wrapperRef.current);
    window.addEventListener('resize', compute);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', compute);
    };
  }, [rows, cols]);

  const gridW = cols * cellSize + (cols - 1) * gapPx;
  const gridH = rows * cellSize + (rows - 1) * gapPx;

  const getCenter = (r, c) => ({
    x: c * (cellSize + gapPx) + cellSize / 2,
    y: r * (cellSize + gapPx) + cellSize / 2
  });

  const getRawCellFromPointer = (clientX, clientY) => {
    if (!gridRef.current) return null;
    const rect = gridRef.current.getBoundingClientRect();
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    const step = cellSize + gapPx;
    const c = Math.max(0, Math.min(cols - 1, Math.floor(relX / step)));
    const r = Math.max(0, Math.min(rows - 1, Math.floor(relY / step)));
    return { r, c };
  };

  const activeCells = useMemo(() => {
    if (!selectionStart) return [];
    const end = selectionEnd || selectionStart;
    return getLineCells(selectionStart, end) || [selectionStart];
  }, [selectionStart, selectionEnd]);

  const activeCellKeys = useMemo(() => {
    return new Set(activeCells.map((p) => `${p.r}-${p.c}`));
  }, [activeCells]);

  const foundCellKeys = useMemo(() => {
    const map = new Set();
    placedWords.forEach((pw) => {
      if (pw.found) {
        pw.coords.forEach((pt) => map.add(`${pt.r}-${pt.c}`));
      }
    });
    return map;
  }, [placedWords]);

  const hintCellKeys = useMemo(() => {
    return new Set((hintCells || []).map((pt) => `${pt.r}-${pt.c}`));
  }, [hintCells]);

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    const cell = getRawCellFromPointer(e.clientX, e.clientY);
    if (!cell) return;

    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}

    pointerActiveRef.current = true;
    movedRef.current = false;
    completedByTapRef.current = false;
    dragOriginRef.current = cell;

    if (selectionStart) {
      hadStartBeforeDownRef.current = true;
      if (selectionStart.r !== cell.r || selectionStart.c !== cell.c) {
        completedByTapRef.current = true;
        pointerActiveRef.current = false;
        onEndCell(selectionStart, cell);
        return;
      }
      lastSnappedRef.current = cell;
    } else {
      hadStartBeforeDownRef.current = false;
      lastSnappedRef.current = cell;
      onStartCell(cell);
    }
  };

  const handlePointerMove = (e) => {
    if (!pointerActiveRef.current || !dragOriginRef.current) return;
    const raw = getRawCellFromPointer(e.clientX, e.clientY);
    if (!raw) return;

    e.preventDefault();
    const anchor = selectionStart || dragOriginRef.current;
    const snapped = snapToValidAxis(anchor, raw, rows, cols);

    if (
      !lastSnappedRef.current ||
      snapped.r !== lastSnappedRef.current.r ||
      snapped.c !== lastSnappedRef.current.c
    ) {
      if (snapped.r !== anchor.r || snapped.c !== anchor.c) {
        movedRef.current = true;
      }
      lastSnappedRef.current = snapped;
      onMoveCell(snapped);
    }
  };

  const handlePointerUp = (e) => {
    if (completedByTapRef.current) {
      completedByTapRef.current = false;
      return;
    }
    if (!pointerActiveRef.current) return;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}

    pointerActiveRef.current = false;
    const anchor = selectionStart || dragOriginRef.current;
    const finalEnd = lastSnappedRef.current || anchor;

    if (movedRef.current && anchor && finalEnd) {
      onEndCell(anchor, finalEnd);
    } else if (hadStartBeforeDownRef.current && anchor) {
      onEndCell(anchor, anchor);
    }
    movedRef.current = false;
    hadStartBeforeDownRef.current = false;
  };

  const burstParticles = useMemo(() => {
    if (!burstEvent) return [];
    return Array.from({ length: 12 }, (_, i) => {
      const angle = (i / 12) * Math.PI * 2;
      const dist = cellSize * (0.9 + (i % 3) * 0.45);
      return {
        id: i,
        dx: `${Math.round(Math.cos(angle) * dist)}px`,
        dy: `${Math.round(Math.sin(angle) * dist)}px`
      };
    });
  }, [burstEvent, cellSize]);

  const activeStartPt = selectionStart ? getCenter(selectionStart.r, selectionStart.c) : null;
  const activeEndPt = selectionEnd ? getCenter(selectionEnd.r, selectionEnd.c) : activeStartPt;

  const fontSize = Math.max(13, Math.floor(cellSize * (compact ? 0.6 : 0.56)));
  const tileRadius = Math.max(6, Math.floor(cellSize * 0.22));

  return (
    <div
      ref={wrapperRef}
      className="w-full h-full min-h-0 min-w-0 flex items-center justify-center overflow-hidden"
    >
      <div
        key={boardKey}
        className={`tray-bezel rounded-[20px] sm:rounded-[26px] p-1.5 sm:p-2.5 flex items-center justify-center animate-fade-in ${
          shakeError ? 'animate-shake' : ''
        }`}
      >
        <div
          ref={gridRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative touch-none select-none cursor-pointer"
          style={{ width: gridW, height: gridH }}
        >
          {/* Capa 1: Fichas 3D esculpidas */}
          <div
            className="relative z-10 grid pointer-events-none"
            style={{
              gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
              gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
              gap: `${gapPx}px`
            }}
          >
            {grid.map((row, r) =>
              row.map((_, c) => {
                const isHint = hintCellKeys.has(`${r}-${c}`);
                return (
                  <div
                    key={`${r}-${c}`}
                    className="board-tile transition-transform duration-150"
                    style={{
                      borderRadius: `${tileRadius}px`,
                      boxShadow: isHint
                        ? '0 0 0 2px #facc15, 0 0 14px rgba(250,204,21,0.55)'
                        : undefined
                    }}
                  />
                );
              })
            )}
          </div>

          {/* Capa 2: Cápsulas SVG de colores vívidos */}
          <svg
            viewBox={`0 0 ${gridW} ${gridH}`}
            className="absolute inset-0 w-full h-full pointer-events-none z-20 overflow-visible"
          >
            {placedWords
              .filter((pw) => pw.found && pw.color)
              .map((pw) => {
                const p1 = getCenter(pw.start.r, pw.start.c);
                const p2 = getCenter(pw.end.r, pw.end.c);
                const isPulsing = pulseWord === pw.word;
                return (
                  <g key={pw.word} className={isPulsing ? 'ribbon-pulse' : undefined}>
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={pw.color}
                      strokeWidth={cellSize * (isPulsing ? 1.02 : 0.9)}
                      strokeLinecap="round"
                      strokeOpacity={isPulsing ? 0.52 : 0.34}
                    />
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={pw.color}
                      strokeWidth={cellSize * 0.74}
                      strokeLinecap="round"
                      strokeOpacity={0.9}
                    />
                  </g>
                );
              })}

            {hintCells && hintCells.length >= 1 && (() => {
              const p1 = getCenter(hintCells[0].r, hintCells[0].c);
              const last = hintCells[hintCells.length - 1];
              const p2 = getCenter(last.r, last.c);
              return (
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#facc15"
                  strokeWidth={cellSize * 0.72}
                  strokeLinecap="round"
                  strokeOpacity={0.45}
                />
              );
            })()}

            {activeStartPt && activeEndPt && (
              <g>
                <line
                  x1={activeStartPt.x}
                  y1={activeStartPt.y}
                  x2={activeEndPt.x}
                  y2={activeEndPt.y}
                  stroke={accentColor}
                  strokeWidth={cellSize * 0.92}
                  strokeLinecap="round"
                  strokeOpacity={0.35}
                />
                <line
                  x1={activeStartPt.x}
                  y1={activeStartPt.y}
                  x2={activeEndPt.x}
                  y2={activeEndPt.y}
                  stroke={accentColor}
                  strokeWidth={cellSize * 0.74}
                  strokeLinecap="round"
                  strokeOpacity={0.92}
                />
              </g>
            )}
          </svg>

          {/* Capa 3: Letras nítidas encima de las cápsulas */}
          <div
            className="absolute inset-0 z-30 grid pointer-events-none"
            style={{
              gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
              gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
              gap: `${gapPx}px`
            }}
          >
            {grid.map((row, r) =>
              row.map((ch, c) => {
                const key = `${r}-${c}`;
                const isLit = foundCellKeys.has(key) || activeCellKeys.has(key);
                return (
                  <span
                    key={key}
                    className={`font-display flex items-center justify-center font-extrabold leading-none transition-transform duration-100 ${
                      isLit ? 'text-white letter-shadow scale-[1.04]' : ''
                    }`}
                    style={{
                      fontSize: `${fontSize}px`,
                      color: isLit ? '#ffffff' : 'var(--ink)'
                    }}
                  >
                    {ch}
                  </span>
                );
              })
            )}
          </div>

          {/* Capa 4: Micro-explosión de partículas */}
          {burstEvent && (() => {
            const pt = getCenter(burstEvent.r, burstEvent.c);
            return (
              <div
                key={burstEvent.id}
                className="absolute z-40 pointer-events-none"
                style={{ left: pt.x, top: pt.y }}
              >
                {burstParticles.map((p) => (
                  <span
                    key={p.id}
                    className="burst-particle absolute w-2 h-2 rounded-full -translate-x-1/2 -translate-y-1/2"
                    style={{
                      backgroundColor: burstEvent.color,
                      '--dx': p.dx,
                      '--dy': p.dy
                    }}
                  />
                ))}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
