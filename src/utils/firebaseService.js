import { FIREBASE_CONFIG } from '../data/gameConfig';

export const SAO_LEVEL_KEY = 'sopa_sao_level';
export const SAO_TIME_KEY = 'sopa_sao_time';
export const LOCAL_SCORES_KEY = 'sopa_scores';
export const LOCAL_SAO_SCORES_KEY = 'sopa_sao_scores_local';

// Carga dinámica offline-first: si no hay red, el juego sigue funcionando sin bloquearse
export async function initFirebase() {
  try {
    const firebaseApp = await import(
      /* @vite-ignore */ 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js'
    );
    const firebaseAuth = await import(
      /* @vite-ignore */ 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js'
    );
    const firebaseFirestore = await import(
      /* @vite-ignore */ 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js'
    );

    const app = firebaseApp.initializeApp(FIREBASE_CONFIG);
    const auth = firebaseAuth.getAuth(app);
    const db = firebaseFirestore.getFirestore(app);
    const cred = await firebaseAuth.signInAnonymously(auth);

    return {
      db,
      user: cred.user,
      addDoc: firebaseFirestore.addDoc,
      collection: firebaseFirestore.collection,
      getDocs: firebaseFirestore.getDocs
    };
  } catch {
    return null;
  }
}

export async function saveScoreRecord({ firebaseRef, mode, name, time }) {
  const safeName = (String(name || '').trim() || 'Anónimo').slice(0, 14);
  const safeTime = Math.max(1, Math.floor(time || 1));
  const collectionName = mode === 'sao' ? 'sao_records' : 'scores';
  const localKey = mode === 'sao' ? LOCAL_SAO_SCORES_KEY : LOCAL_SCORES_KEY;

  let savedToCloud = false;

  if (firebaseRef?.db && firebaseRef?.user) {
    try {
      await firebaseRef.addDoc(firebaseRef.collection(firebaseRef.db, collectionName), {
        name: safeName,
        time: safeTime,
        date: new Date().toISOString(),
        uid: firebaseRef.user.uid,
        mode
      });
      savedToCloud = true;
    } catch (e) {
      console.warn('No se pudo guardar en Firebase, usando respaldo local:', e);
    }
  }

  if (!savedToCloud) {
    try {
      const localData = JSON.parse(localStorage.getItem(localKey) || '[]');
      localData.push({
        name: safeName,
        time: safeTime,
        date: new Date().toISOString(),
        source: 'local'
      });
      localStorage.setItem(localKey, JSON.stringify(localData));
    } catch (e) {
      console.error('Error guardando récord local:', e);
    }
  }

  if (mode === 'sao') {
    clearSaoProgress();
  }

  return { savedToCloud };
}

export async function fetchScoreRecords({ firebaseRef, tab }) {
  const collectionName = tab === 'sao' ? 'sao_records' : 'scores';
  const localKey = tab === 'sao' ? LOCAL_SAO_SCORES_KEY : LOCAL_SCORES_KEY;
  const limitNum = tab === 'sao' ? 5 : 3;

  let scores = [];

  if (firebaseRef?.db) {
    try {
      const snapshot = await firebaseRef.getDocs(
        firebaseRef.collection(firebaseRef.db, collectionName)
      );
      snapshot.forEach((doc) => scores.push(doc.data()));
    } catch (e) {
      console.warn('Error leyendo récords de Firebase:', e);
    }
  }

  try {
    const localData = JSON.parse(localStorage.getItem(localKey) || '[]');
    scores = [...scores, ...localData];
  } catch {}

  scores.sort((a, b) => a.time - b.time);
  return scores.slice(0, limitNum);
}

export function loadSaoProgress() {
  try {
    const rawLevel = parseInt(localStorage.getItem(SAO_LEVEL_KEY) || '0', 10);
    const rawTime = parseInt(localStorage.getItem(SAO_TIME_KEY) || '0', 10);
    const levelIndex = Number.isFinite(rawLevel) ? Math.min(Math.max(0, rawLevel), 99) : 0;
    const totalSeconds = Number.isFinite(rawTime) ? Math.max(0, rawTime) : 0;
    return { levelIndex, totalSeconds };
  } catch {
    return { levelIndex: 0, totalSeconds: 0 };
  }
}

export function saveSaoProgress(levelIndex, totalSeconds) {
  try {
    localStorage.setItem(SAO_LEVEL_KEY, String(Math.min(Math.max(0, levelIndex), 99)));
    localStorage.setItem(SAO_TIME_KEY, String(Math.max(0, Math.floor(totalSeconds || 0))));
  } catch {}
}

export function clearSaoProgress() {
  try {
    localStorage.removeItem(SAO_LEVEL_KEY);
    localStorage.removeItem(SAO_TIME_KEY);
  } catch {}
}
