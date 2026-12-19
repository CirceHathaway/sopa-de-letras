import { ALPHABET, GAME_LEVELS, WORD_DICTIONARY } from '../data/gameConfig';

export function getSaoDifficulty(levelIndex) {
  const realLevel = levelIndex + 1;
  if (realLevel <= 25) return 'facil';
  if (realLevel <= 65) return 'medio';
  return 'dificil';
}

export function getDifficultyLabel(diff) {
  if (diff === 'facil') return 'Fácil';
  if (diff === 'medio') return 'Medio';
  return 'Difícil';
}

export function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeGridDimensions(mode, levelIndex, width, height) {
  const isLandscape = width >= 768 && width > height;
  const lvl = levelIndex + 1;

  // Celular vertical (< 640px): columnas cómodas + filas ajustadas al alto real
  if (width < 640) {
    let cols;
    if (mode === 'sao') {
      cols = width < 360 ? 9 : 10;
    } else if (lvl <= 2) {
      cols = 8;
    } else if (lvl <= 5) {
      cols = 9;
    } else {
      cols = width < 360 ? 9 : 10;
    }

    const estAvailW = Math.max(240, width - 22);
    const estAvailH = Math.max(300, height - 185);
    const targetRatio = estAvailH / estAvailW;
    const minRows = Math.max(cols + 2, 10);
    const maxRows = mode === 'sao' || lvl >= 6 ? 15 : 13;
    const rows = Math.max(minRows, Math.min(maxRows, Math.floor(cols * targetRatio * 0.92)));
    return { cols, rows };
  }

  // Tablet vertical (640px - 1023px)
  if (width < 1024 && !isLandscape) {
    let cols;
    if (mode === 'sao') cols = 12;
    else if (lvl <= 2) cols = 10;
    else if (lvl <= 7) cols = 11;
    else cols = 12;

    const estAvailW = Math.max(480, width - 40);
    const estAvailH = Math.max(500, height - 195);
    const targetRatio = estAvailH / estAvailW;
    const minRows = cols + 1;
    const maxRows = mode === 'sao' || lvl >= 6 ? 15 : 14;
    const rows = Math.max(minRows, Math.min(maxRows, Math.floor(cols * targetRatio * 0.94)));
    return { cols, rows };
  }

  // Tablet horizontal y escritorio (sin cambios)
  if (mode === 'sao') return { cols: 17, rows: 11 };
  if (lvl <= 2) return { cols: 12, rows: 9 };
  if (lvl <= 4) return { cols: 13, rows: 10 };
  if (lvl <= 7) return { cols: 15, rows: 10 };
  return { cols: 17, rows: 11 };
}

// Gira filas <-> columnas conservando palabras encontradas y colores
export function transposePuzzle(puzzle) {
  const { grid, placedWords, rows, cols, difficulty } = puzzle;
  if (!grid || grid.length === 0) return puzzle;

  const newRows = cols;
  const newCols = rows;
  const newGrid = Array.from({ length: newRows }, (_, r) =>
    Array.from({ length: newCols }, (_, c) => grid[c][r])
  );
  const newPlacedWords = placedWords.map((pw) => {
    const coords = pw.coords.map((pt) => ({ r: pt.c, c: pt.r }));
    return {
      ...pw,
      coords,
      start: coords[0],
      end: coords[coords.length - 1]
    };
  });

  return {
    grid: newGrid,
    placedWords: newPlacedWords,
    rows: newRows,
    cols: newCols,
    difficulty
  };
}

function getAllowedDirections(difficulty) {
  const base = [
    { dr: 0, dc: 1 },  // →
    { dr: 1, dc: 0 },  // ↓
    { dr: 1, dc: 1 },  // ↘
    { dr: -1, dc: 1 }  // ↗
  ];
  if (difficulty === 'facil') return base;
  return [
    ...base,
    { dr: 0, dc: -1 },  // ←
    { dr: -1, dc: 0 },  // ↑
    { dr: -1, dc: -1 }, // ↖
    { dr: 1, dc: -1 }   // ↙
  ];
}

function canPlaceWord(grid, word, startRow, startCol, dir, rows, cols) {
  const endRow = startRow + (word.length - 1) * dir.dr;
  const endCol = startCol + (word.length - 1) * dir.dc;
  if (endRow < 0 || endRow >= rows || endCol < 0 || endCol >= cols) return false;
  for (let i = 0; i < word.length; i++) {
    const r = startRow + i * dir.dr;
    const c = startCol + i * dir.dc;
    const existing = grid[r][c];
    if (existing !== '' && existing !== word[i]) return false;
  }
  return true;
}

function placeWord(grid, word, rows, cols, difficulty) {
  const dirs = getAllowedDirections(difficulty);
  for (let attempt = 0; attempt < 420; attempt++) {
    const row = Math.floor(Math.random() * rows);
    const col = Math.floor(Math.random() * cols);
    const dir = dirs[Math.floor(Math.random() * dirs.length)];
    if (canPlaceWord(grid, word, row, col, dir, rows, cols)) {
      const coords = [];
      for (let i = 0; i < word.length; i++) {
        const r = row + i * dir.dr;
        const c = col + i * dir.dc;
        grid[r][c] = word[i];
        coords.push({ r, c });
      }
      return {
        word,
        coords,
        start: coords[0],
        end: coords[coords.length - 1],
        found: false,
        color: null
      };
    }
  }
  return null;
}

export function generatePuzzle({ mode, levelIndex, width, height, customDict }) {
  const difficulty =
    mode === 'sao' ? getSaoDifficulty(levelIndex) : GAME_LEVELS[levelIndex].difficulty;

  const targetCount = mode === 'sao' ? 14 : GAME_LEVELS[levelIndex].count;
  const { cols, rows } = computeGridDimensions(mode, levelIndex, width, height);
  const maxLen = Math.max(rows, cols);

  const dictSource =
    customDict?.[difficulty]?.length >= 20 ? customDict[difficulty] : WORD_DICTIONARY[difficulty];
  const fullPool = dictSource.filter((w) => w.length <= maxLen && w.length >= 3);

  let usedHistory = [];
  try {
    usedHistory = JSON.parse(localStorage.getItem('sopa_used_words') || '[]');
  } catch {
    usedHistory = [];
  }

  let available = fullPool.filter((w) => !usedHistory.includes(w));
  if (available.length < targetCount) {
    usedHistory = usedHistory.filter((w) => !fullPool.includes(w));
    available = [...fullPool];
  }

  const shuffled = [...available];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  let finalGrid = null;
  let finalPlaced = [];

  for (let retry = 0; retry < 45; retry++) {
    const offset = retry % Math.max(1, shuffled.length - targetCount);
    const candidate = shuffled
      .slice(offset, offset + targetCount)
      .sort((a, b) => b.length - a.length);
    const grid = Array.from({ length: rows }, () => Array(cols).fill(''));
    const placed = [];
    let ok = true;
    for (const w of candidate) {
      const res = placeWord(grid, w, rows, cols, difficulty);
      if (!res) {
        ok = false;
        break;
      }
      placed.push(res);
    }
    if (ok && placed.length === candidate.length) {
      finalGrid = grid;
      finalPlaced = placed;
      break;
    }
  }

  if (!finalGrid) {
    finalGrid = Array.from({ length: rows }, () => Array(cols).fill(''));
    finalPlaced = [];
    const sortedShort = [...shuffled].sort((a, b) => a.length - b.length);
    for (const w of sortedShort) {
      if (finalPlaced.length >= targetCount) break;
      const res = placeWord(finalGrid, w, rows, cols, difficulty);
      if (res) finalPlaced.push(res);
    }
  }

  try {
    const updatedUsed = [...usedHistory, ...finalPlaced.map((p) => p.word)];
    localStorage.setItem('sopa_used_words', JSON.stringify(updatedUsed));
  } catch {}

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (finalGrid[r][c] === '') {
        finalGrid[r][c] = ALPHABET.charAt(Math.floor(Math.random() * ALPHABET.length));
      }
    }
  }

  return { grid: finalGrid, placedWords: finalPlaced, rows, cols, difficulty };
}

export function getLineCells(start, end) {
  if (!start || !end) return null;
  const dRow = end.r - start.r;
  const dCol = end.c - start.c;
  if (dRow !== 0 && dCol !== 0 && Math.abs(dRow) !== Math.abs(dCol)) return null;
  const steps = Math.max(Math.abs(dRow), Math.abs(dCol));
  const stepR = dRow === 0 ? 0 : dRow / Math.abs(dRow);
  const stepC = dCol === 0 ? 0 : dCol / Math.abs(dCol);
  const cells = [];
  for (let i = 0; i <= steps; i++) {
    cells.push({ r: start.r + i * stepR, c: start.c + i * stepC });
  }
  return cells;
}

export function snapToValidAxis(start, target, rows, cols) {
  if (!start || !target) return start;
  const dr = target.r - start.r;
  const dc = target.c - start.c;
  if (dr === 0 && dc === 0) return start;

  const angle = Math.atan2(dr, dc);
  const octant = Math.round(angle / (Math.PI / 4));
  const dirAngle = octant * (Math.PI / 4);
  const stepR = Math.round(Math.sin(dirAngle));
  const stepC = Math.round(Math.cos(dirAngle));

  const dirLen = Math.hypot(stepR, stepC) || 1;
  const unitR = stepR / dirLen;
  const unitC = stepC / dirLen;

  const rawProj = dr * unitR + dc * unitC;
  let safeSteps = Math.max(0, Math.round(rawProj / dirLen));

  while (
    safeSteps > 0 &&
    (start.r + stepR * safeSteps < 0 ||
      start.r + stepR * safeSteps >= rows ||
      start.c + stepC * safeSteps < 0 ||
      start.c + stepC * safeSteps >= cols)
  ) {
    safeSteps--;
  }

  return { r: start.r + stepR * safeSteps, c: start.c + stepC * safeSteps };
}
