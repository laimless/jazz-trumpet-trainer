/**
 * Persistent LocalStorage Settings, Practice Statistics & Daily Goal Tracking
 */

const SETTINGS_STORAGE_KEY = 'jazz_tp_trainer_settings_v1';
const STATS_STORAGE_KEY = 'jazz_tp_trainer_stats_v1';
const DAILY_STORAGE_KEY = 'jazz_tp_trainer_daily_v1';

export const DEFAULT_SETTINGS = {
  muted: false,
  backingEnabled: true,
  keyPreset: 'jazz-standard',
  qualities: ['Maj7', 'm7', '7'],
  padLayout: 'keyboard', // 'keyboard' | 'grid'
  octaveOffset: 0, // 0 (C4..B4) | 1 (C5..B5)
  showConcertHint: false,
  showStaff: true,
  quizLength: 10, // 10 | 20 | 0 (endless)
  dailyGoal: 20, // 10 | 20 | 30 | 50
  step4Bpm: 68,
  step4Guide: true,
  step4GuideTones: true,
  step4CountIn: true,
  step4Swing: true,
  step4Style: 'swing', // 'swing' | 'bossa' | 'ballad' | 'simple'
  step4Mode: 'jam', // 'jam' | 'lick' | 'trading'
  step4CompVariation: true,
  backingPiano: true,
  backingBass: true,
  backingDrums: true,
  step4LickByProg: {},
  step4ProgressionId: 'bb-251',
};

const VALID_STEP4_STYLES = new Set(['swing', 'bossa', 'ballad', 'simple']);
const VALID_STEP4_MODES = new Set(['jam', 'lick', 'trading']);

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch (_) {
    // Ignore storage access errors
  }
  return null;
}

export function loadSettings() {
  const storage = getStorage();
  if (!storage) return { ...DEFAULT_SETTINGS };
  try {
    const raw = storage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    const migratedStyle = VALID_STEP4_STYLES.has(parsed.step4Style)
      ? parsed.step4Style
      : parsed.step4Swing === false
        ? 'simple'
        : DEFAULT_SETTINGS.step4Style;
    const validMode = VALID_STEP4_MODES.has(parsed.step4Mode)
      ? parsed.step4Mode
      : DEFAULT_SETTINGS.step4Mode;
    const lickMap =
      parsed.step4LickByProg &&
      typeof parsed.step4LickByProg === 'object' &&
      !Array.isArray(parsed.step4LickByProg)
        ? { ...parsed.step4LickByProg }
        : {};

    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      step4Style: migratedStyle,
      step4Swing: migratedStyle === 'swing',
      step4Mode: validMode,
      step4LickByProg: lickMap,
      octaveOffset: Number(parsed.octaveOffset) === 1 ? 1 : 0,
      qualities:
        Array.isArray(parsed.qualities) && parsed.qualities.length > 0
          ? parsed.qualities
          : [...DEFAULT_SETTINGS.qualities],
    };
  } catch (_) {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (_) {
    // Ignore storage quota / privacy mode errors
  }
}

export function loadStats() {
  const storage = getStorage();
  if (!storage) return {};
  try {
    const raw = storage.getItem(STATS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

export function recordAttempt(stats, chordId, isCorrect, reactionMs = null) {
  const next = { ...stats };
  const prev = next[chordId] || {
    attempts: 0,
    correct: 0,
    totalReactionMs: 0,
    reactionCount: 0,
    lastPracticedAt: 0,
  };

  const updated = {
    attempts: prev.attempts + 1,
    correct: prev.correct + (isCorrect ? 1 : 0),
    totalReactionMs:
      prev.totalReactionMs + (isCorrect && typeof reactionMs === 'number' ? reactionMs : 0),
    reactionCount:
      prev.reactionCount + (isCorrect && typeof reactionMs === 'number' ? 1 : 0),
    lastPracticedAt: Date.now(),
  };
  next[chordId] = updated;

  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(STATS_STORAGE_KEY, JSON.stringify(next));
    } catch (_) {
      // Ignore storage errors
    }
  }
  return next;
}

export function resetStats() {
  const storage = getStorage();
  if (storage) {
    try {
      storage.removeItem(STATS_STORAGE_KEY);
    } catch (_) {
      // Ignore
    }
  }
  return {};
}

export function getStatsSummary(stats, chordLookupFn) {
  const entries = Object.entries(stats || {})
    .filter(([, v]) => v && v.attempts > 0)
    .map(([chordId, v]) => {
      const [rootStr, quality] = chordId.split('_');
      const info = chordLookupFn(Number(rootStr), quality);
      const accuracy = v.attempts > 0 ? Math.round((v.correct / v.attempts) * 100) : 0;
      const avgMs = v.reactionCount > 0 ? Math.round(v.totalReactionMs / v.reactionCount) : null;
      return {
        chordId,
        symbol: info ? info.symbol : chordId,
        attempts: v.attempts,
        correct: v.correct,
        accuracy,
        avgMs,
      };
    });

  const totalAttempts = entries.reduce((sum, e) => sum + e.attempts, 0);
  const totalCorrect = entries.reduce((sum, e) => sum + e.correct, 0);
  const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  const weakChords = [...entries]
    .sort((a, b) => {
      if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
      return b.attempts - a.attempts;
    })
    .slice(0, 6);

  return {
    totalAttempts,
    totalCorrect,
    overallAccuracy,
    practicedCount: entries.length,
    weakChords,
  };
}

export function getLocalDateKey(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function loadDailyProgress() {
  const storage = getStorage();
  if (!storage) return { byDate: {}, courseCompletedByDate: {} };
  try {
    const raw = storage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return { byDate: {}, courseCompletedByDate: {} };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.byDate && typeof parsed.byDate === 'object') {
      const courseMap =
        parsed.courseCompletedByDate && typeof parsed.courseCompletedByDate === 'object'
          ? { ...parsed.courseCompletedByDate }
          : {};
      return { byDate: { ...parsed.byDate }, courseCompletedByDate: courseMap };
    }
  } catch (_) {
    // Ignore parse errors
  }
  return { byDate: {}, courseCompletedByDate: {} };
}

function pruneAndSaveDaily(nextByDate, nextCourseMap, date = new Date()) {
  const cutoff = new Date(date);
  cutoff.setDate(cutoff.getDate() - 90);
  const cutoffKey = getLocalDateKey(cutoff);
  for (const k of Object.keys(nextByDate)) {
    if (k < cutoffKey) {
      delete nextByDate[k];
    }
  }
  for (const k of Object.keys(nextCourseMap)) {
    if (k < cutoffKey) {
      delete nextCourseMap[k];
    }
  }

  const updated = { byDate: nextByDate, courseCompletedByDate: nextCourseMap };
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(DAILY_STORAGE_KEY, JSON.stringify(updated));
    } catch (_) {
      // Ignore storage errors
    }
  }
  return updated;
}

export function recordDailyProgress(dailyData, points = 1, date = new Date()) {
  const key = getLocalDateKey(date);
  const prevByDate = (dailyData && dailyData.byDate) || {};
  const prevCourseMap = (dailyData && dailyData.courseCompletedByDate) || {};
  const nextByDate = {
    ...prevByDate,
    [key]: (Number(prevByDate[key]) || 0) + Math.max(0, Number(points) || 0),
  };
  return pruneAndSaveDaily(nextByDate, { ...prevCourseMap }, date);
}

export function recordCourseCompleted(dailyData, date = new Date()) {
  const key = getLocalDateKey(date);
  const prevByDate = (dailyData && dailyData.byDate) || {};
  const prevCourseMap = (dailyData && dailyData.courseCompletedByDate) || {};
  const nextCourseMap = {
    ...prevCourseMap,
    [key]: true,
  };
  return pruneAndSaveDaily({ ...prevByDate }, nextCourseMap, date);
}

export function getDailySummary(dailyData, dailyGoal = 20, date = new Date()) {
  const goal = Math.max(1, Number(dailyGoal) || 20);
  const byDate = (dailyData && dailyData.byDate) || {};
  const courseMap = (dailyData && dailyData.courseCompletedByDate) || {};
  const todayKey = getLocalDateKey(date);
  const todayCount = Number(byDate[todayKey]) || 0;
  const progressPct = Math.min(100, Math.round((todayCount / goal) * 100));
  const goalReached = todayCount >= goal;
  const courseCompletedToday = Boolean(courseMap[todayKey]);

  // Count consecutive days with >= 1 practice point (starting today, or yesterday if today is 0)
  let dayStreak = 0;
  const cursor = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (todayCount === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while ((Number(byDate[getLocalDateKey(cursor)]) || 0) > 0) {
    dayStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    todayCount,
    dailyGoal: goal,
    progressPct,
    goalReached,
    dayStreak,
    courseCompletedToday,
  };
}
