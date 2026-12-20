import React, { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';
import {
  sanitizeWord,
  GAME_LEVELS,
  VIVID_COLORS,
  SHARE_URL
} from './data/gameConfig';
import { sound } from './utils/soundEngine';
import {
  generatePuzzle,
  transposePuzzle,
  getLineCells
} from './utils/puzzleEngine';
import {
  initFirebase,
  saveScoreRecord,
  fetchScoreRecords,
  loadSaoProgress,
  saveSaoProgress,
  clearSaoProgress
} from './utils/firebaseService';

import { AmbientGlyphs, Toast, ConfirmModal } from './components/SharedUI';
import MenuScreen from './components/MenuScreen';
import ModeScreen from './components/ModeScreen';
import GameHud from './components/GameHud';
import SculptedWordBoard from './components/SculptedWordBoard';
import WordsDock from './components/WordsDock';
import ScoreboardScreen from './components/ScoreboardScreen';
import LevelCompleteScreen from './components/LevelCompleteScreen';
import GameOverScreen from './components/GameOverScreen';

const ACTIVE_SESSION_KEY = 'sopa_active_session';

function loadActiveSession() {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return null;

    const validScreens = ['game', 'levelComplete', 'gameOver'];
    if (!validScreens.includes(data.screen)) return null;

    const validModes = ['traditional', 'elimination', 'sao'];
    if (!validModes.includes(data.mode)) return null;

    if (
      !data.puzzle ||
      !Array.isArray(data.puzzle.grid) ||
      data.puzzle.grid.length === 0 ||
      !Array.isArray(data.puzzle.placedWords) ||
      data.puzzle.placedWords.length === 0
    ) {
      return null;
    }

    let safeScreen = data.screen;
    const allFound = data.puzzle.placedWords.every((pw) => pw.found);

    // Si el sistema cerró la app durante la animación de victoria (650ms), abrir en levelComplete
    if (safeScreen === 'game' && allFound) {
      safeScreen = 'levelComplete';
    }
    if (safeScreen === 'game' && data.mode === 'elimination' && (data.levelSeconds ?? 0) <= 0) {
      safeScreen = 'gameOver';
    }

    return {
      screen: safeScreen,
      mode: data.mode,
      levelIndex: Math.max(0, Number(data.levelIndex) || 0),
      puzzle: data.puzzle,
      hintsLeft: typeof data.hintsLeft === 'number' ? data.hintsLeft : 2,
      combo: typeof data.combo === 'number' ? data.combo : 0,
      statusBanner:
        typeof data.statusBanner === 'string' && data.statusBanner
          ? data.statusBanner
          : 'Encuentra las palabras',
      totalSeconds: Math.max(0, Number(data.totalSeconds) || 0),
      levelSeconds: Math.max(0, Number(data.levelSeconds) || 0),
      maxLevelSeconds: Math.max(0, Number(data.maxLevelSeconds) || 0),
      hasRevived: Boolean(data.hasRevived)
    };
  } catch {
    return null;
  }
}

function saveActiveSession(session) {
  try {
    if (!session) {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
      return;
    }
    localStorage.setItem(
      ACTIVE_SESSION_KEY,
      JSON.stringify({ ...session, savedAt: Date.now() })
    );
  } catch {}
}

function clearActiveSession() {
  try {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
  } catch {}
}

export default function App() {
  // Restauración instantánea (sin parpadear por el menú) si había una partida abierta
  const [initialSession] = useState(() => loadActiveSession());

  const [screen, setScreen] = useState(initialSession?.screen || 'menu');

  const [themeMode, setThemeMode] = useState(() => {
    try {
      return localStorage.getItem('sopa_theme_mode') || 'dark';
    } catch {
      return 'dark';
    }
  });
  const [muted, setMuted] = useState(sound.muted);

  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isAppVisible, setIsAppVisible] = useState(
    typeof document !== 'undefined' ? !document.hidden : true
  );
  const firebaseRef = useRef(null);
  const [customDict, setCustomDict] = useState(null);

  const deferredPromptRef = useRef(null);
  const [canInstall, setCanInstall] = useState(false);

  const [mode, setMode] = useState(initialSession?.mode || 'traditional');
  const [levelIndex, setLevelIndex] = useState(initialSession?.levelIndex || 0);
  const [saoSaved, setSaoSaved] = useState(() => loadSaoProgress());

  const [puzzle, setPuzzle] = useState(
    initialSession?.puzzle || {
      grid: [],
      placedWords: [],
      rows: 10,
      cols: 8,
      difficulty: 'facil'
    }
  );
  const [boardKey, setBoardKey] = useState(0);
  const [selectionStart, setSelectionStart] = useState(null);
  const [selectionEnd, setSelectionEnd] = useState(null);
  const [hintCells, setHintCells] = useState([]);
  const [hintsLeft, setHintsLeft] = useState(initialSession ? initialSession.hintsLeft : 2);
  const [hintCooldown, setHintCooldown] = useState(0);
  const [pulseWord, setPulseWord] = useState(null);
  const [shakeError, setShakeError] = useState(false);
  const [burstEvent, setBurstEvent] = useState(null);
  const [statusBanner, setStatusBanner] = useState(
    initialSession?.statusBanner || 'Encuentra las palabras'
  );
  const [combo, setCombo] = useState(initialSession?.combo || 0);

  const [totalSeconds, setTotalSeconds] = useState(initialSession?.totalSeconds || 0);
  const [levelSeconds, setLevelSeconds] = useState(initialSession?.levelSeconds || 0);
  const [maxLevelSeconds, setMaxLevelSeconds] = useState(initialSession?.maxLevelSeconds || 0);
  const [hasRevived, setHasRevived] = useState(initialSession?.hasRevived || false);

  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [scoreTab, setScoreTab] = useState('normal');
  const [scores, setScores] = useState([]);
  const [scoresLoading, setScoresLoading] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [savingScore, setSavingScore] = useState(false);

  const totalLevels = mode === 'sao' ? 100 : GAME_LEVELS.length;
  const isFinalLevel = levelIndex >= totalLevels - 1;

  // Refs sincronizadas para popstate, guardado en segundo plano y temporizadores
  const screenRef = useRef(screen);
  const modeRef = useRef(mode);
  const levelIndexRef = useRef(levelIndex);
  const puzzleRef = useRef(puzzle);
  const hintsLeftRef = useRef(hintsLeft);
  const comboRef = useRef(combo);
  const statusBannerRef = useRef(statusBanner);
  const totalSecondsRef = useRef(totalSeconds);
  const levelSecondsRef = useRef(levelSeconds);
  const maxLevelSecondsRef = useRef(maxLevelSeconds);
  const hasRevivedRef = useRef(hasRevived);
  const exitModalOpenRef = useRef(exitModalOpen);
  const isFinalLevelRef = useRef(isFinalLevel);

  const skipPopGuardRef = useRef(false);
  const skipPopTimerRef = useRef(null);
  const winTimeoutRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const restoredNoticeRef = useRef(Boolean(initialSession && initialSession.screen === 'game'));

  useEffect(() => { screenRef.current = screen; }, [screen]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { levelIndexRef.current = levelIndex; }, [levelIndex]);
  useEffect(() => { puzzleRef.current = puzzle; }, [puzzle]);
  useEffect(() => { hintsLeftRef.current = hintsLeft; }, [hintsLeft]);
  useEffect(() => { comboRef.current = combo; }, [combo]);
  useEffect(() => { statusBannerRef.current = statusBanner; }, [statusBanner]);
  useEffect(() => { totalSecondsRef.current = totalSeconds; }, [totalSeconds]);
  useEffect(() => { levelSecondsRef.current = levelSeconds; }, [levelSeconds]);
  useEffect(() => { maxLevelSecondsRef.current = maxLevelSeconds; }, [maxLevelSeconds]);
  useEffect(() => { hasRevivedRef.current = hasRevived; }, [hasRevived]);
  useEffect(() => { exitModalOpenRef.current = exitModalOpen; }, [exitModalOpen]);
  useEffect(() => { isFinalLevelRef.current = isFinalLevel; }, [isFinalLevel]);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToastMsg(''), 3000);
  }, []);

  const persistSnapshot = useCallback(() => {
    const s = screenRef.current;
    if (s === 'game' || s === 'levelComplete' || s === 'gameOver') {
      saveActiveSession({
        screen: s,
        mode: modeRef.current,
        levelIndex: levelIndexRef.current,
        puzzle: puzzleRef.current,
        hintsLeft: hintsLeftRef.current,
        combo: comboRef.current,
        statusBanner: statusBannerRef.current,
        totalSeconds: totalSecondsRef.current,
        levelSeconds: levelSecondsRef.current,
        maxLevelSeconds: maxLevelSecondsRef.current,
        hasRevived: hasRevivedRef.current
      });
    }
  }, []);

  // Rebobinar el historial hasta el menú (depth 0) sin activar el aviso de salida
  const rewindHistoryToMenu = useCallback(() => {
    const depth = window.history.state?.sopaDepth || 0;
    if (depth > 0) {
      skipPopGuardRef.current = true;
      if (skipPopTimerRef.current) clearTimeout(skipPopTimerRef.current);
      skipPopTimerRef.current = setTimeout(() => {
        skipPopGuardRef.current = false;
      }, 400);
      window.history.go(-depth);
    }
  }, []);

  const goBackToMenu = useCallback(() => {
    setScreen('menu');
    rewindHistoryToMenu();
  }, [rewindHistoryToMenu]);

  const activeDifficulty =
    screen === 'game' || screen === 'levelComplete' || screen === 'gameOver'
      ? puzzle.difficulty
      : 'facil';

  useEffect(() => {
    document.body.setAttribute('data-theme', themeMode);
    document.body.setAttribute('data-diff', activeDifficulty);
    try {
      localStorage.setItem('sopa_theme_mode', themeMode);
    } catch {}
  }, [themeMode, activeDifficulty]);

  // Guardar la partida activa continuamente mientras esté en curso
  useEffect(() => {
    if (screen === 'game' || screen === 'levelComplete' || screen === 'gameOver') {
      saveActiveSession({
        screen,
        mode,
        levelIndex,
        puzzle,
        hintsLeft,
        combo,
        statusBanner,
        totalSeconds,
        levelSeconds,
        maxLevelSeconds,
        hasRevived
      });
    }
  }, [
    screen,
    mode,
    levelIndex,
    puzzle,
    hintsLeft,
    combo,
    statusBanner,
    totalSeconds,
    levelSeconds,
    maxLevelSeconds,
    hasRevived
  ]);

  // Avisar brevemente si se retomó una partida tras recarga/cierre en segundo plano
  useEffect(() => {
    if (restoredNoticeRef.current) {
      restoredNoticeRef.current = false;
      showToast('Partida restaurada');
    }
  }, [showToast]);

  // Inicializar pila de historial (depth 0 = menú, depth 1 = subpantalla/partida)
  // y escuchar gestos o botones físicos de volver en el celular
  useEffect(() => {
    const existingDepth = window.history.state?.sopaDepth;
    if (typeof existingDepth !== 'number') {
      window.history.replaceState({ sopaScreen: 'menu', sopaDepth: 0 }, '');
      if (screenRef.current !== 'menu') {
        window.history.pushState({ sopaScreen: screenRef.current, sopaDepth: 1 }, '');
      }
    } else if (existingDepth === 0 && screenRef.current !== 'menu') {
      window.history.pushState({ sopaScreen: screenRef.current, sopaDepth: 1 }, '');
    }

    const handlePopState = () => {
      if (skipPopGuardRef.current) {
        skipPopGuardRef.current = false;
        if (skipPopTimerRef.current) {
          clearTimeout(skipPopTimerRef.current);
          skipPopTimerRef.current = null;
        }
        return;
      }

      const current = screenRef.current;

      if (current === 'mode' || current === 'scores') {
        setScreen('menu');
        return;
      }

      if (current === 'game') {
        window.history.pushState({ sopaScreen: 'game', sopaDepth: 1 }, '');
        setExitModalOpen((prev) => !prev);
        return;
      }

      if (current === 'levelComplete') {
        window.history.pushState({ sopaScreen: 'levelComplete', sopaDepth: 1 }, '');
        if (isFinalLevelRef.current) {
          showToast('Ingresá tu nombre y tocá Guardar para terminar');
        } else {
          setExitModalOpen((prev) => !prev);
        }
        return;
      }

      if (current === 'gameOver') {
        if (!hasRevivedRef.current) {
          window.history.pushState({ sopaScreen: 'gameOver', sopaDepth: 1 }, '');
          setExitModalOpen((prev) => !prev);
        } else {
          clearActiveSession();
          setScreen('menu');
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (skipPopTimerRef.current) clearTimeout(skipPopTimerRef.current);
    };
  }, [showToast]);

  // Firebase, diccionario, red, PWA y guardado al pasar a tareas/segundo plano
  useEffect(() => {
    initFirebase().then((fb) => {
      firebaseRef.current = fb;
    });

    fetch('./palabras.json')
      .then((res) => res.json())
      .then((data) => {
        if (data?.palabras) {
          setCustomDict({
            facil: Array.from(
              new Set((data.palabras.facil || []).map(sanitizeWord).filter((w) => w.length >= 3))
            ),
            medio: Array.from(
              new Set((data.palabras.medio || []).map(sanitizeWord).filter((w) => w.length >= 3))
            ),
            dificil: Array.from(
              new Set((data.palabras.dificil || []).map(sanitizeWord).filter((w) => w.length >= 3))
            )
          });
        }
      })
      .catch(() => {});

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      deferredPromptRef.current = e;
      setCanInstall(true);
    };
    const handleAppInstalled = () => {
      deferredPromptRef.current = null;
      setCanInstall(false);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    const persistOnLeave = () => {
      persistSnapshot();
      if (modeRef.current === 'sao' && screenRef.current === 'game') {
        saveSaoProgress(levelIndexRef.current, totalSecondsRef.current);
      }
    };
    const handleVis = () => {
      const visible = !document.hidden;
      setIsAppVisible(visible);
      if (!visible) persistOnLeave();
    };
    const handlePageShow = () => {
      setIsAppVisible(!document.hidden);
    };

    window.addEventListener('pagehide', persistOnLeave);
    window.addEventListener('beforeunload', persistOnLeave);
    document.addEventListener('freeze', persistOnLeave);
    document.addEventListener('visibilitychange', handleVis);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('pagehide', persistOnLeave);
      window.removeEventListener('beforeunload', persistOnLeave);
      document.removeEventListener('freeze', persistOnLeave);
      document.removeEventListener('visibilitychange', handleVis);
      window.removeEventListener('pageshow', handlePageShow);
      if (winTimeoutRef.current) clearTimeout(winTimeoutRef.current);
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, [persistSnapshot]);

  // Reorienta el tablero automáticamente al pasar de escritorio a vista móvil o rotar el teléfono
  useEffect(() => {
    if (screen !== 'game' || puzzle.grid.length === 0) return;

    let timer = null;
    const handleOrientationResize = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const wantsPortrait = w < 640 || (w < 1024 && h > w);
        const isGridPortrait = puzzle.rows > puzzle.cols;
        if (wantsPortrait === isGridPortrait) return;

        const anyFound = puzzle.placedWords.some((pw) => pw.found);
        if (anyFound) {
          setPuzzle((prev) => transposePuzzle(prev));
          setHintCells((prev) => prev.map((pt) => ({ r: pt.c, c: pt.r })));
        } else {
          const regenerated = generatePuzzle({
            mode,
            levelIndex,
            width: w,
            height: h,
            customDict
          });
          setPuzzle(regenerated);
          setHintCells([]);
        }
        setSelectionStart(null);
        setSelectionEnd(null);
        setBoardKey((k) => k + 1);
      }, 150);
    };

    window.addEventListener('resize', handleOrientationResize);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('resize', handleOrientationResize);
    };
  }, [screen, puzzle, mode, levelIndex, customDict]);

  useEffect(() => {
    if (hintCooldown <= 0) return;
    const t = setTimeout(() => setHintCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [hintCooldown]);

  // Temporizador principal: se pausa cuando el aviso de salida está abierto o la app está en tareas
  useEffect(() => {
    if (screen !== 'game' || exitModalOpen || !isAppVisible) return;

    const interval = setInterval(() => {
      setTotalSeconds((s) => s + 1);
      if (mode === 'elimination') {
        const next = levelSecondsRef.current - 1;
        if (next <= 0) {
          levelSecondsRef.current = 0;
          setLevelSeconds(0);
          sound.playGameOver();
          if ((window.history.state?.sopaDepth || 0) >= 1) {
            window.history.replaceState({ sopaScreen: 'gameOver', sopaDepth: 1 }, '');
          }
          setScreen('gameOver');
        } else {
          levelSecondsRef.current = next;
          setLevelSeconds(next);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [screen, mode, exitModalOpen, isAppVisible]);

  const startLevel = useCallback(
    (targetMode, targetIndex) => {
      if (winTimeoutRef.current) clearTimeout(winTimeoutRef.current);

      const generated = generatePuzzle({
        mode: targetMode,
        levelIndex: targetIndex,
        width: window.innerWidth,
        height: window.innerHeight,
        customDict
      });

      setPuzzle(generated);
      setBoardKey((k) => k + 1);
      setSelectionStart(null);
      setSelectionEnd(null);
      setHintCells([]);
      setHintsLeft(2);
      setHintCooldown(0);
      setCombo(0);
      setPulseWord(null);
      setBurstEvent(null);
      setExitModalOpen(false);
      setStatusBanner('Encuentra las palabras');

      if (targetMode === 'elimination') {
        const secs = generated.placedWords.length * 12;
        levelSecondsRef.current = secs;
        setLevelSeconds(secs);
        setMaxLevelSeconds(secs);
      }

      if ((window.history.state?.sopaDepth || 0) >= 1) {
        window.history.replaceState({ sopaScreen: 'game', sopaDepth: 1 }, '');
      } else {
        window.history.pushState({ sopaScreen: 'game', sopaDepth: 1 }, '');
      }
      setScreen('game');
    },
    [customDict]
  );

  const handleSelectMode = (selectedMode) => {
    sound.playTap(2);
    setMode(selectedMode);
    setHasRevived(false);
    setPlayerName('');

    if (selectedMode === 'sao') {
      const saved = loadSaoProgress();
      setSaoSaved(saved);
      setLevelIndex(saved.levelIndex);
      setTotalSeconds(saved.totalSeconds);
      if (saved.levelIndex === 0) {
        try { localStorage.removeItem('sopa_used_words'); } catch {}
      }
      startLevel('sao', saved.levelIndex);
    } else {
      try { localStorage.removeItem('sopa_used_words'); } catch {}
      setLevelIndex(0);
      setTotalSeconds(0);
      startLevel(selectedMode, 0);
    }
  };

  const handleGoMenu = () => {
    if (winTimeoutRef.current) clearTimeout(winTimeoutRef.current);
    if (mode === 'sao' && screen === 'game') {
      saveSaoProgress(levelIndex, totalSeconds);
      setSaoSaved({ levelIndex, totalSeconds });
    }
    clearActiveSession();
    setExitModalOpen(false);
    setSelectionStart(null);
    setSelectionEnd(null);
    setHintCells([]);
    setPulseWord(null);
    setBurstEvent(null);
    setScreen('menu');
    rewindHistoryToMenu();
  };

  const handleResetSao = () => {
    clearSaoProgress();
    setSaoSaved({ levelIndex: 0, totalSeconds: 0 });
    showToast('Progreso de Modo SAO reiniciado');
  };

  const handleNextLevel = () => {
    sound.playTap(3);
    const nextIdx = levelIndex + 1;
    setLevelIndex(nextIdx);
    if (mode === 'sao') {
      saveSaoProgress(nextIdx, totalSeconds);
      setSaoSaved({ levelIndex: nextIdx, totalSeconds });
    }
    startLevel(mode, nextIdx);
  };

  const handleRevive = () => {
    sound.playHint();
    const nextSec = levelSecondsRef.current + 30;
    levelSecondsRef.current = nextSec;
    setHasRevived(true);
    setLevelSeconds(nextSec);
    setMaxLevelSeconds((m) => Math.max(m, nextSec));
    if ((window.history.state?.sopaDepth || 0) >= 1) {
      window.history.replaceState({ sopaScreen: 'game', sopaDepth: 1 }, '');
    }
    setScreen('game');
  };

  const handleUseHint = () => {
    if (hintsLeft <= 0 || hintCooldown > 0) return;
    const unfound = puzzle.placedWords.find((w) => !w.found);
    if (!unfound) return;
    sound.playHint();
    setHintCells(unfound.coords.slice(0, Math.min(2, unfound.coords.length)));
    setHintsLeft((h) => h - 1);
    setHintCooldown(4);
    setStatusBanner(`Pista: empieza con "${unfound.word[0]}"`);
  };

  const handlePulseWord = (wordText) => {
    sound.playTap(1);
    setPulseWord(wordText);
    setTimeout(() => setPulseWord((prev) => (prev === wordText ? null : prev)), 950);
  };

  const handleStartCell = (cell) => {
    sound.playTap(0);
    setSelectionStart(cell);
    setSelectionEnd(cell);
  };

  const handleMoveCell = (cell) => {
    setSelectionEnd(cell);
  };

  const handleEndCell = (start, end) => {
    setSelectionStart(null);
    setSelectionEnd(null);

    if (!start || !end) return;
    if (start.r === end.r && start.c === end.c) return;

    const line = getLineCells(start, end);
    if (!line || line.length < 2) return;

    const formed = line.map((pt) => puzzle.grid[pt.r][pt.c]).join('');
    const reversed = formed.split('').reverse().join('');

    const matchIdx = puzzle.placedWords.findIndex(
      (pw) => !pw.found && (pw.word === formed || pw.word === reversed)
    );

    if (matchIdx === -1) {
      sound.playError();
      setCombo(0);
      setShakeError(true);
      setStatusBanner('Encuentra las palabras');
      setTimeout(() => setShakeError(false), 360);
      return;
    }

    const foundCountBefore = puzzle.placedWords.filter((pw) => pw.found).length;
    const color = VIVID_COLORS[foundCountBefore % VIVID_COLORS.length];
    const matched = puzzle.placedWords[matchIdx];
    const updated = puzzle.placedWords.map((pw, i) =>
      i === matchIdx ? { ...pw, found: true, color } : pw
    );

    const mid = matched.coords[Math.floor(matched.coords.length / 2)];
    setBurstEvent({ id: Date.now(), r: mid.r, c: mid.c, color });
    setTimeout(() => setBurstEvent(null), 600);

    setPuzzle((prev) => ({ ...prev, placedWords: updated }));
    setHintCells([]);
    setCombo((c) => c + 1);
    sound.playFound(combo);
    setStatusBanner(`¡${matched.word} encontrada!`);

    if (mode === 'elimination') {
      const nextSec = levelSecondsRef.current + 5;
      levelSecondsRef.current = nextSec;
      setLevelSeconds(nextSec);
      setMaxLevelSeconds((m) => Math.max(m, nextSec));
    }

    if (updated.every((pw) => pw.found)) {
      if (mode === 'sao') {
        const nextIdx = levelIndex + 1;
        if (nextIdx < 100) {
          saveSaoProgress(nextIdx, totalSecondsRef.current);
          setSaoSaved({ levelIndex: nextIdx, totalSeconds: totalSecondsRef.current });
        } else {
          saveSaoProgress(levelIndex, totalSecondsRef.current);
        }
      }
      winTimeoutRef.current = setTimeout(() => {
        sound.playLevelWin();
        if ((window.history.state?.sopaDepth || 0) >= 1) {
          window.history.replaceState({ sopaScreen: 'levelComplete', sopaDepth: 1 }, '');
        }
        setScreen('levelComplete');
      }, 650);
    }
  };

  const liveWord = (() => {
    if (!selectionStart) return '';
    const line = getLineCells(selectionStart, selectionEnd || selectionStart);
    if (!line) return '';
    return line.map((pt) => puzzle.grid[pt.r]?.[pt.c] || '').join('');
  })();

  const loadScores = useCallback(async (tab) => {
    setScoresLoading(true);
    const data = await fetchScoreRecords({ firebaseRef: firebaseRef.current, tab });
    setScores(data);
    setScoresLoading(false);
  }, []);

  const handleOpenScores = () => {
    sound.playTap(1);
    setScoreTab('normal');
    window.history.pushState({ sopaScreen: 'scores', sopaDepth: 1 }, '');
    setScreen('scores');
    loadScores('normal');
  };

  const handleSwitchScoreTab = (tab) => {
    sound.playTap(1);
    setScoreTab(tab);
    loadScores(tab);
  };

  const handleSaveScore = async () => {
    setSavingScore(true);
    const { savedToCloud } = await saveScoreRecord({
      firebaseRef: firebaseRef.current,
      mode,
      name: playerName,
      time: totalSeconds
    });
    setSavingScore(false);

    if (mode === 'sao') {
      setSaoSaved({ levelIndex: 0, totalSeconds: 0 });
    }
    clearActiveSession();
    showToast(savedToCloud ? '¡Récord guardado en el ranking!' : 'Récord guardado localmente');
    setPlayerName('');
    setScreen('menu');
    rewindHistoryToMenu();
  };

  const handleShare = async () => {
    const shareData = {
      title: 'Sopa de Letras - Desafío Mental',
      text: '¡Te desafío a superar mi tiempo en esta Sopa de Letras!',
      url: SHARE_URL
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        showToast('¡Enlace copiado al portapapeles!');
      }
    } catch {}
  };

  const handleInstall = async () => {
    const prompt = deferredPromptRef.current;
    if (!prompt) return;
    prompt.prompt();
    try {
      await prompt.userChoice;
    } catch {}
    deferredPromptRef.current = null;
    setCanInstall(false);
  };

  const toggleMute = () => {
    const next = !muted;
    sound.setMuted(next);
    setMuted(next);
    if (!next) sound.playTap(2);
  };

  const toggleTheme = () => {
    sound.playTap(1);
    setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const foundCount = puzzle.placedWords.filter((w) => w.found).length;
  const accentColor =
    puzzle.difficulty === 'dificil'
      ? '#8b5cf6'
      : puzzle.difficulty === 'medio'
        ? '#f97316'
        : '#10b981';

  const exitModalDescription =
    screen === 'gameOver'
      ? 'Todavía podés revivir (+30s) para seguir jugando. ¿Salir al menú igual?'
      : screen === 'levelComplete'
        ? mode === 'sao'
          ? `El Piso ${levelIndex + 1} ya quedó guardado. Cuando vuelvas vas a continuar en el Piso ${levelIndex + 2}/100.`
          : 'Si salís ahora, perderás el progreso acumulado de la partida actual.'
        : mode === 'sao'
          ? `Tu avance (Piso ${levelIndex + 1}/100) y el tiempo acumulado se guardarán automáticamente.`
          : 'Si salís ahora, perderás el progreso de la partida actual.';

  return (
    <div className="relative w-full min-h-[100dvh] overflow-x-hidden">
      <AmbientGlyphs active={screen !== 'game'} />

      {screen === 'menu' && (
        <MenuScreen
          saoSavedFloor={saoSaved.levelIndex}
          saoSavedTime={saoSaved.totalSeconds}
          muted={muted}
          themeMode={themeMode}
          isOnline={isOnline}
          canInstall={canInstall}
          onPlay={() => {
            sound.playTap(2);
            window.history.pushState({ sopaScreen: 'mode', sopaDepth: 1 }, '');
            setScreen('mode');
          }}
          onResumeSao={() => handleSelectMode('sao')}
          onOpenScores={handleOpenScores}
          onShare={handleShare}
          onToggleMute={toggleMute}
          onToggleTheme={toggleTheme}
          onInstall={handleInstall}
        />
      )}

      {screen === 'mode' && (
        <ModeScreen
          saoSavedFloor={saoSaved.levelIndex}
          saoSavedTime={saoSaved.totalSeconds}
          muted={muted}
          themeMode={themeMode}
          onSelectMode={handleSelectMode}
          onResetSao={handleResetSao}
          onBack={() => {
            sound.playTap(0);
            goBackToMenu();
          }}
          onToggleMute={toggleMute}
          onToggleTheme={toggleTheme}
        />
      )}

      {screen === 'scores' && (
        <ScoreboardScreen
          activeTab={scoreTab}
          scores={scores}
          loading={scoresLoading}
          isOnline={isOnline}
          onSwitchTab={handleSwitchScoreTab}
          onGoMenu={() => {
            sound.playTap(0);
            goBackToMenu();
          }}
        />
      )}

      {screen === 'game' && (
        <div className="relative z-10 w-full h-[100dvh] flex flex-col overflow-hidden">
          <GameHud
            mode={mode}
            levelNumber={levelIndex + 1}
            totalLevels={totalLevels}
            difficulty={puzzle.difficulty}
            totalSeconds={totalSeconds}
            levelSeconds={levelSeconds}
            maxLevelSeconds={maxLevelSeconds}
            foundCount={foundCount}
            totalWords={puzzle.placedWords.length}
            liveWord={liveWord}
            statusBanner={statusBanner}
            hintsLeft={hintsLeft}
            hintCooldown={hintCooldown}
            muted={muted}
            themeMode={themeMode}
            onToggleMute={toggleMute}
            onToggleTheme={toggleTheme}
            onUseHint={handleUseHint}
            onOpenExit={() => setExitModalOpen(true)}
          />

          <main className="flex-1 min-h-0 min-w-0 w-full max-w-[1480px] mx-auto flex flex-col lg:flex-row lg:items-stretch lg:gap-5 px-1 sm:px-3 lg:px-5 pb-1 lg:pb-4 overflow-hidden">
            <div className="flex-1 min-h-0 min-w-0 w-full lg:h-full flex items-center justify-center py-1 lg:py-0 overflow-hidden">
              <SculptedWordBoard
                grid={puzzle.grid}
                rows={puzzle.rows}
                cols={puzzle.cols}
                placedWords={puzzle.placedWords}
                selectionStart={selectionStart}
                selectionEnd={selectionEnd}
                hintCells={hintCells}
                pulseWord={pulseWord}
                shakeError={shakeError}
                accentColor={accentColor}
                burstEvent={burstEvent}
                boardKey={boardKey}
                onStartCell={handleStartCell}
                onMoveCell={handleMoveCell}
                onEndCell={handleEndCell}
              />
            </div>

            <WordsDock placedWords={puzzle.placedWords} onPulseWord={handlePulseWord} />
          </main>
        </div>
      )}

      {screen === 'levelComplete' && (
        <LevelCompleteScreen
          mode={mode}
          isFinalLevel={isFinalLevel}
          levelNumber={levelIndex + 1}
          totalSeconds={totalSeconds}
          playerName={playerName}
          saving={savingScore}
          onChangeName={setPlayerName}
          onNextLevel={handleNextLevel}
          onSaveScore={handleSaveScore}
        />
      )}

      {screen === 'gameOver' && (
        <GameOverScreen
          hasRevived={hasRevived}
          totalSeconds={totalSeconds}
          onRevive={handleRevive}
          onGoMenu={handleGoMenu}
        />
      )}

      {exitModalOpen && (
        <ConfirmModal
          title="¿Salir al Menú?"
          description={exitModalDescription}
          confirmLabel="Sí, salir"
          danger={mode !== 'sao' || screen === 'gameOver'}
          onCancel={() => setExitModalOpen(false)}
          onConfirm={handleGoMenu}
        />
      )}

      <Toast message={toastMsg} onClose={() => setToastMsg('')} />
    </div>
  );
}
