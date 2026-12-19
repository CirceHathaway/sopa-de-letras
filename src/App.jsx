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

export default function App() {
  const [screen, setScreen] = useState('menu');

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
  const firebaseRef = useRef(null);
  const [customDict, setCustomDict] = useState(null);

  const deferredPromptRef = useRef(null);
  const [canInstall, setCanInstall] = useState(false);

  const [mode, setMode] = useState('traditional');
  const [levelIndex, setLevelIndex] = useState(0);
  const [saoSaved, setSaoSaved] = useState(() => loadSaoProgress());

  const [puzzle, setPuzzle] = useState({
    grid: [],
    placedWords: [],
    rows: 10,
    cols: 8,
    difficulty: 'facil'
  });
  const [boardKey, setBoardKey] = useState(0);
  const [selectionStart, setSelectionStart] = useState(null);
  const [selectionEnd, setSelectionEnd] = useState(null);
  const [hintCells, setHintCells] = useState([]);
  const [hintsLeft, setHintsLeft] = useState(2);
  const [hintCooldown, setHintCooldown] = useState(0);
  const [pulseWord, setPulseWord] = useState(null);
  const [shakeError, setShakeError] = useState(false);
  const [burstEvent, setBurstEvent] = useState(null);
  const [statusBanner, setStatusBanner] = useState('Encuentra las palabras');
  const [combo, setCombo] = useState(0);

  const [totalSeconds, setTotalSeconds] = useState(0);
  const [levelSeconds, setLevelSeconds] = useState(0);
  const [maxLevelSeconds, setMaxLevelSeconds] = useState(0);
  const [hasRevived, setHasRevived] = useState(false);

  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [scoreTab, setScoreTab] = useState('normal');
  const [scores, setScores] = useState([]);
  const [scoresLoading, setScoresLoading] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [savingScore, setSavingScore] = useState(false);

  const screenRef = useRef(screen);
  const modeRef = useRef(mode);
  const levelIndexRef = useRef(levelIndex);
  const totalSecondsRef = useRef(totalSeconds);
  const winTimeoutRef = useRef(null);
  const toastTimeoutRef = useRef(null);

  useEffect(() => { screenRef.current = screen; }, [screen]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { levelIndexRef.current = levelIndex; }, [levelIndex]);
  useEffect(() => { totalSecondsRef.current = totalSeconds; }, [totalSeconds]);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToastMsg(''), 3000);
  }, []);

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

    const persistSaoOnLeave = () => {
      if (
        modeRef.current === 'sao' &&
        (screenRef.current === 'game' || screenRef.current === 'levelComplete')
      ) {
        saveSaoProgress(levelIndexRef.current, totalSecondsRef.current);
      }
    };
    const handleVis = () => {
      if (document.hidden) persistSaoOnLeave();
    };
    window.addEventListener('pagehide', persistSaoOnLeave);
    window.addEventListener('beforeunload', persistSaoOnLeave);
    document.addEventListener('visibilitychange', handleVis);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('pagehide', persistSaoOnLeave);
      window.removeEventListener('beforeunload', persistSaoOnLeave);
      document.removeEventListener('visibilitychange', handleVis);
      if (winTimeoutRef.current) clearTimeout(winTimeoutRef.current);
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, []);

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

  useEffect(() => {
    if (screen !== 'game' || exitModalOpen) return;

    const interval = setInterval(() => {
      setTotalSeconds((s) => s + 1);
      if (mode === 'elimination') {
        setLevelSeconds((prev) => {
          if (prev <= 1) {
            sound.playGameOver();
            setScreen('gameOver');
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [screen, mode, exitModalOpen]);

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
      setStatusBanner('Encuentra las palabras');

      if (targetMode === 'elimination') {
        const secs = generated.placedWords.length * 12;
        setLevelSeconds(secs);
        setMaxLevelSeconds(secs);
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
    setExitModalOpen(false);
    setSelectionStart(null);
    setSelectionEnd(null);
    setScreen('menu');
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
    setHasRevived(true);
    setLevelSeconds((s) => s + 30);
    setMaxLevelSeconds((m) => Math.max(m, 30));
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
      const nextSec = levelSeconds + 5;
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
    showToast(savedToCloud ? '¡Récord guardado en el ranking!' : 'Récord guardado localmente');
    setPlayerName('');
    setScreen('menu');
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

  const totalLevels = mode === 'sao' ? 100 : GAME_LEVELS.length;
  const isFinalLevel = levelIndex >= totalLevels - 1;
  const foundCount = puzzle.placedWords.filter((w) => w.found).length;
  const accentColor =
    puzzle.difficulty === 'dificil'
      ? '#8b5cf6'
      : puzzle.difficulty === 'medio'
        ? '#f97316'
        : '#10b981';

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
            setScreen('menu');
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
            setScreen('menu');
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
          description={
            mode === 'sao'
              ? `Tu avance (Piso ${levelIndex + 1}/100) y el tiempo acumulado se guardarán automáticamente.`
              : 'Perderás el progreso de la partida actual.'
          }
          confirmLabel="Sí, salir"
          danger={mode !== 'sao'}
          onCancel={() => setExitModalOpen(false)}
          onConfirm={handleGoMenu}
        />
      )}

      <Toast message={toastMsg} onClose={() => setToastMsg('')} />
    </div>
  );
}
