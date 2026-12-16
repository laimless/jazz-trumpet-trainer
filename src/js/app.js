/**
 * Main UI Controller for Jazz Trumpet Beginner Improv Trainer (Multi-file PWA)
 */

import {
  getTrumpetNotes,
  getTrumpetNote,
  KEY_PRESETS,
  getChordInfo,
  getChordPool,
  evaluateNoteOnChord,
  getWeightedRandomChord,
  getGuideToneConnections,
  getWeakChordPool,
} from './theory.js';
import { PROGRESSIONS, getProgressionById } from './progressions.js';
import { renderBbStaffSvg } from './staff.js';
import { JazzAudioEngine } from './audio.js';
import {
  loadSettings,
  saveSettings,
  loadStats,
  recordAttempt,
  resetStats,
  getStatsSummary,
  loadDailyProgress,
  recordDailyProgress,
  recordCourseCompleted,
  getDailySummary,
} from './storage.js';
import {
  getLicksForProgression,
  getLickById,
  resolveLickForProgression,
  isCallBar,
  getResponseHintSummary,
} from './licks.js';
import {
  STYLE_ORDER,
  getBackingStyleMeta,
  buildDailyCourse,
} from './course.js';

const KB_ACCIDENTALS = [
  { wpc: 1, slotClass: 'kb-acc-slot-1' },
  { wpc: 3, slotClass: 'kb-acc-slot-3' },
  { wpc: 6, slotClass: 'kb-acc-slot-6' },
  { wpc: 8, slotClass: 'kb-acc-slot-8' },
  { wpc: 10, slotClass: 'kb-acc-slot-10' },
];
const KB_NATURALS = [0, 2, 4, 5, 7, 9, 11];

// Keyboard mapping (C..B) for convenient desktop testing
const DESKTOP_KEY_TO_WPC = {
  a: 0,
  w: 1,
  s: 2,
  e: 3,
  d: 4,
  f: 5,
  t: 6,
  g: 7,
  y: 8,
  h: 9,
  u: 10,
  j: 11,
};

const audioEngine = new JazzAudioEngine();

const appState = {
  step: 1,
  settings: loadSettings(),
  stats: loadStats(),
  daily: loadDailyProgress(),
  deferredInstallPrompt: null,

  // Active chord for Steps 1-3
  currentChord: null,
  activeValves: [],
  activeSolfege: '',
  activeFingering: '',
  activeNoteForStaff: null,

  // Weak-chord intensive drill state
  weakDrillActive: false,
  customDrillIds: null, // array of chordIds when drilling missed session chords
  sessionMissedIds: new Set(),

  // Step 1
  step1IsArpPlaying: false,

  // Step 2 & Step 3 quiz state
  quiz: {
    active: false,
    answeredCount: 0,
    correctFirstTryCount: 0,
    streak: 0,
    bestStreak: 0,
    reactionTimes: [],
    questionStartAt: 0,
    hadMistakeOnCurrent: false,
    hintUsed: false,
    step3Mode: 'any', // 'any' | 'non-root' | 'all4'
    foundDegrees: new Set(),
    advancing: false,
  },

  // Step 4 loop state
  step4: {
    playing: false,
    phase: 'play', // 'count-in' | 'play'
    countInBeat: 0,
    barIndex: 0,
    beatIndex: 0,
    loopCount: 1,
    tapsTotal: 0,
    tapsHit: 0,
    loopTaps: 0,
    activeLickNote: null,
    responseTaps: 0,
    responseTurnsCompleted: 0,
  },

  // Daily 3-minute course state
  course: {
    active: false,
    plan: null,
    stageIndex: 0,
    completedStages: 0,
    savedState: null,
  },

  feedback: {
    text: '光っている音（ゴールド＝ルート、緑＝ハマる音）を押して響きを聴いてみよう',
    tone: 'neutral', // 'neutral' | 'root' | 'success' | 'gold' | 'miss' | 'info'
  },

  pendingAdvanceTimer: null,
  flashTimers: new Map(),
};

const dom = {
  modeSubbar: null,
  chordCard: null,
  feedbackBanner: null,
  padSection: null,
  btnMute: null,
  muteIcon: null,
  muteLabel: null,
  btnDailyGoal: null,
  dailyGoalText: null,
  btnDailyCourse: null,
  coursePillText: null,
  courseBanner: null,
};

function clearPendingTimers() {
  if (appState.pendingAdvanceTimer !== null) {
    window.clearTimeout(appState.pendingAdvanceTimer);
    appState.pendingAdvanceTimer = null;
  }
  appState.quiz.advancing = false;
}

function getBasePool() {
  return getChordPool(
    appState.settings.keyPreset,
    appState.settings.qualities,
    appState.settings.octaveOffset,
  );
}

function getWeakPoolForSettings() {
  const basePool = getBasePool();
  return getWeakChordPool(appState.stats, basePool, {
    octaveOffset: appState.settings.octaveOffset,
  });
}

function getActivePool() {
  const basePool = getBasePool();
  if (Array.isArray(appState.customDrillIds) && appState.customDrillIds.length > 0) {
    const custom = appState.customDrillIds
      .map((id) => {
        const [rStr, q] = id.split('_');
        return getChordInfo(Number(rStr), q, appState.settings.octaveOffset);
      })
      .filter(Boolean);
    if (custom.length > 0) return custom;
  }
  if (appState.weakDrillActive) {
    const weakPool = getWeakPoolForSettings();
    if (weakPool.length > 0) return weakPool;
  }
  return basePool;
}

function setFeedback(text, tone = 'neutral') {
  appState.feedback = { text, tone };
  if (!dom.feedbackBanner) return;
  dom.feedbackBanner.textContent = text;
  dom.feedbackBanner.className = 'feedback-banner';
  if (tone && tone !== 'neutral') {
    dom.feedbackBanner.classList.add(`is-${tone}`);
  }
}

function updateDailyGoalPill() {
  const summary = getDailySummary(appState.daily, appState.settings.dailyGoal);
  if (dom.btnDailyGoal && dom.dailyGoalText) {
    dom.btnDailyGoal.classList.toggle('is-complete', summary.goalReached);
    dom.dailyGoalText.textContent = summary.goalReached
      ? `${summary.todayCount}/${summary.dailyGoal} 達成!`
      : `${summary.todayCount}/${summary.dailyGoal}`;
  }
  if (dom.btnDailyCourse && dom.coursePillText) {
    dom.btnDailyCourse.classList.toggle('is-done', summary.courseCompletedToday);
    dom.coursePillText.textContent = summary.courseCompletedToday ? '✓ 3分' : '3分';
  }
}

function addDailyPracticePoints(points = 1) {
  const before = getDailySummary(appState.daily, appState.settings.dailyGoal);
  appState.daily = recordDailyProgress(appState.daily, points);
  const after = getDailySummary(appState.daily, appState.settings.dailyGoal);
  updateDailyGoalPill();
  if (!before.goalReached && after.goalReached) {
    audioEngine.playFeedbackTone('complete');
    setFeedback(`🎉 今日の目標 ${after.dailyGoal} 回を達成！（連続 ${after.dayStreak} 日目）`, 'gold');
  }
}

function updateValveDisplay(valves = [], solfege = '', fingering = '') {
  appState.activeValves = valves;
  appState.activeSolfege = solfege;
  appState.activeFingering = fingering;

  const dots = document.querySelectorAll('.valve-dot');
  dots.forEach((el) => {
    const vNum = Number(el.dataset.valve);
    el.classList.toggle('pressed', valves.includes(vNum));
  });
  const cap = document.getElementById('valve-caption');
  if (cap) {
    cap.textContent = solfege ? `${solfege} (${fingering})` : '運指待機中';
  }
}

function updateStaffBox(notes, emptyText) {
  const box = document.getElementById('staff-box');
  if (!box) return;
  box.innerHTML = renderBbStaffSvg(notes, {
    emptyText,
    octaveOffset: appState.settings.octaveOffset,
    highlightGuideTones: appState.step === 4 && appState.settings.step4GuideTones,
  });
}

function syncAudioSettings() {
  audioEngine.setMuted(appState.settings.muted);
  audioEngine.setBackingEnabled(appState.settings.backingEnabled);
  audioEngine.setBackingParts({
    piano: appState.settings.backingPiano,
    bass: appState.settings.backingBass,
    drums: appState.settings.backingDrums,
  });
  audioEngine.setLoopStyle(appState.settings.step4Style);
  audioEngine.setLoopCompVariation(appState.settings.step4CompVariation);

  if (dom.btnMute && dom.muteIcon && dom.muteLabel) {
    dom.btnMute.classList.toggle('is-muted', appState.settings.muted);
    dom.muteIcon.textContent = appState.settings.muted ? '🔇' : '🔊';
    dom.muteLabel.textContent = appState.settings.muted ? '無音' : '音ON';
  }
}

function getEffectiveQuizLength() {
  if (appState.course.active && appState.course.plan) {
    const stage = appState.course.plan.stages[appState.course.stageIndex];
    if (stage && typeof stage.count === 'number') return stage.count;
  }
  return appState.settings.quizLength;
}

function getSelectedLickIdForProg(progId) {
  const map = appState.settings.step4LickByProg || {};
  const list = getLicksForProgression(progId);
  const chosen = map[progId];
  if (chosen && list.some((l) => l.id === chosen)) return chosen;
  return list[0] ? list[0].id : null;
}

function getStep4ResolvedLick(prog) {
  const lickId = getSelectedLickIdForProg(prog.id);
  return resolveLickForProgression(prog, lickId, appState.settings.octaveOffset);
}

function getActiveBackingPartCount() {
  return ['backingPiano', 'backingBass', 'backingDrums'].filter((k) => appState.settings[k]).length;
}

function getCurrentStepChord() {
  if (appState.step === 4) {
    const prog = getProgressionById(appState.settings.step4ProgressionId);
    const bar = prog.bars[appState.step4.barIndex] || prog.bars[0];
    return getChordInfo(bar.concertRootPc, bar.quality, appState.settings.octaveOffset);
  }
  if (!appState.currentChord) return null;
  if (appState.currentChord.octaveOffset !== appState.settings.octaveOffset) {
    appState.currentChord = getChordInfo(
      appState.currentChord.concertRootPc,
      appState.currentChord.quality,
      appState.settings.octaveOffset,
    );
  }
  return appState.currentChord;
}

function pickNextChordForStep(playChordSound = false) {
  clearPendingTimers();
  const pool = getActivePool();
  const prevId = appState.currentChord ? appState.currentChord.id : null;
  const next = getWeightedRandomChord(pool, appState.stats, prevId);
  appState.currentChord = next;
  appState.activeNoteForStaff = null;
  updateValveDisplay([], '', '');

  if (appState.step === 2 || appState.step === 3) {
    appState.quiz.questionStartAt = performance.now();
    appState.quiz.hadMistakeOnCurrent = false;
    appState.quiz.hintUsed = false;
    appState.quiz.foundDegrees = new Set();
  }

  if (playChordSound && next) {
    audioEngine.playChord(next.concertRootPc, next.quality, 1.3);
  }
}

function startQuizSession(stepNum) {
  clearPendingTimers();
  appState.quiz.active = true;
  appState.quiz.answeredCount = 0;
  appState.quiz.correctFirstTryCount = 0;
  appState.quiz.streak = 0;
  appState.quiz.bestStreak = 0;
  appState.quiz.reactionTimes = [];
  appState.quiz.hadMistakeOnCurrent = false;
  appState.quiz.hintUsed = false;
  appState.quiz.foundDegrees = new Set();
  appState.quiz.advancing = false;
  appState.sessionMissedIds = new Set();

  pickNextChordForStep(true);
  if (stepNum === 2) {
    setFeedback(
      appState.weakDrillActive
        ? '🔥 弱点特訓中！この実音コードの「ルート音」を押そう'
        : 'この実音コードの「ルート音」をトランペットのドレミで押そう！',
      'info',
    );
  } else {
    updateStep3PromptFeedback();
  }
}

function updateStep3PromptFeedback() {
  const mode = appState.quiz.step3Mode;
  const prefix = appState.weakDrillActive ? '🔥 弱点特訓：' : '';
  if (mode === 'any') {
    setFeedback(`${prefix}コードトーン4音のうち、どれか1つハマる音を押してみよう！`, 'info');
  } else if (mode === 'non-root') {
    setFeedback(`${prefix}ルート以外のハマる音（3rd・5th・7th）を押してみよう！`, 'info');
  } else {
    setFeedback(`${prefix}このコードの4音（R・3・5・7）をぜんぶ見つけよう！`, 'info');
  }
}

function switchStep(newStep, forceRestart = false, fromCourse = false) {
  const stepNum = Number(newStep);
  if (stepNum === appState.step && !forceRestart) return;

  if (!fromCourse && appState.course.active) {
    appState.course.active = false;
    restorePreCourseState();
  }

  // Cleanly stop active playback from other steps
  audioEngine.stopArpeggio();
  appState.step1IsArpPlaying = false;
  if (appState.step4.playing) {
    stopStep4Loop();
  }
  clearPendingTimers();

  appState.step = stepNum;

  document.querySelectorAll('.step-tab').forEach((btn) => {
    const active = Number(btn.dataset.step) === stepNum;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  if (stepNum === 1) {
    appState.customDrillIds = null;
    if (!appState.currentChord) {
      pickNextChordForStep(false);
    }
    appState.activeNoteForStaff = null;
    updateValveDisplay([], '', '');
    setFeedback('光っている音（ゴールド＝ルート、緑＝ハマる音）をタップして響きを体感しよう', 'neutral');
  } else if (stepNum === 2 || stepNum === 3) {
    startQuizSession(stepNum);
  } else if (stepNum === 4) {
    appState.customDrillIds = null;
    appState.step4.phase = 'play';
    appState.step4.countInBeat = 0;
    appState.step4.barIndex = 0;
    appState.step4.beatIndex = 0;
    appState.step4.loopCount = 1;
    appState.step4.tapsTotal = 0;
    appState.step4.tapsHit = 0;
    appState.step4.loopTaps = 0;
    appState.step4.activeLickNote = null;
    appState.step4.responseTaps = 0;
    appState.step4.responseTurnsCompleted = 0;
    appState.activeNoteForStaff = null;
    updateValveDisplay([], '', '');
    const mode = appState.settings.step4Mode;
    if (mode === 'lick') {
      setFeedback('「再生」を押すと、お手本フレーズをB♭運指＆譜面付きで聴けます', 'info');
    } else if (mode === 'trading') {
      setFeedback('「再生」で2小節ごとにお手本と掛け合い（コール＆レスポンス）ができます', 'info');
    } else {
      setFeedback('「再生」を押して、カウントインのあとコードに合う音を鳴らしてみよう', 'info');
    }
  }

  renderAll();
}

function stopStep4Loop() {
  audioEngine.stopLoop();
  appState.step4.playing = false;
  appState.step4.phase = 'play';
  appState.step4.countInBeat = 0;
  appState.step4.beatIndex = 0;
  appState.step4.activeLickNote = null;
}

function startStep4Loop() {
  const prog = getProgressionById(appState.settings.step4ProgressionId);
  const lickPlan = getStep4ResolvedLick(prog);
  const lickMode = appState.settings.step4Mode;

  appState.step4.playing = true;
  appState.step4.phase = appState.settings.step4CountIn ? 'count-in' : 'play';
  appState.step4.countInBeat = 0;
  appState.step4.barIndex = 0;
  appState.step4.beatIndex = 0;
  appState.step4.loopCount = 1;
  appState.step4.tapsTotal = 0;
  appState.step4.tapsHit = 0;
  appState.step4.loopTaps = 0;
  appState.step4.activeLickNote = null;
  appState.step4.responseTaps = 0;
  appState.step4.responseTurnsCompleted = 0;

  audioEngine.startLoop({
    progression: prog,
    bpm: appState.settings.step4Bpm,
    countIn: appState.settings.step4CountIn,
    style: appState.settings.step4Style,
    compVariation: appState.settings.step4CompVariation,
    backingParts: {
      piano: appState.settings.backingPiano,
      bass: appState.settings.backingBass,
      drums: appState.settings.backingDrums,
    },
    lickPlan,
    lickMode,
    onTick: ({ phase, countInBeat, barIndex, beatIndex, loopCount }) => {
      const prevPhase = appState.step4.phase;
      const prevBar = appState.step4.barIndex;
      const prevLoop = appState.step4.loopCount;

      if (loopCount > prevLoop) {
        if (appState.step4.loopTaps > 0 || appState.settings.step4Mode === 'lick') {
          appState.step4.loopTaps = 0;
          addDailyPracticePoints(2);
        }
        if (appState.course.active && appState.course.plan) {
          const stage = appState.course.plan.stages[appState.course.stageIndex];
          if (stage && stage.step === 4 && loopCount > stage.targetLoops) {
            completeDailyCourse();
            return;
          }
        }
      }

      appState.step4.phase = phase;
      appState.step4.countInBeat = countInBeat;
      appState.step4.barIndex = barIndex;
      appState.step4.beatIndex = beatIndex;
      appState.step4.loopCount = loopCount;

      if (phase === 'count-in') {
        const firstChord = getChordInfo(
          prog.bars[0].concertRootPc,
          prog.bars[0].quality,
          appState.settings.octaveOffset,
        );
        setFeedback(`カウントイン：${countInBeat + 1} / 4（次 ${firstChord.symbol} からスタート！）`, 'info');
        renderChordCard();
        updateStep4BeatDots();
        return;
      }

      const barChanged = prevPhase === 'count-in' || prevBar !== barIndex;
      if (barChanged) {
        appState.step4.activeLickNote = null;
        if (appState.settings.step4Mode === 'trading') {
          if (prevPhase === 'play' && !isCallBar(prevBar) && isCallBar(barIndex) && appState.step4.responseTaps > 0) {
            appState.step4.responseTurnsCompleted += 1;
            appState.step4.responseTaps = 0;
          }
          if (isCallBar(barIndex)) {
            setFeedback(`👂 お手本ターン（${barIndex + 1}小節目）よく聴いてマネしよう`, 'info');
          } else {
            const curChord = getCurrentStepChord();
            const currentLick = getStep4ResolvedLick(prog);
            setFeedback(`🎺 あなたの番！ ${getResponseHintSummary(currentLick, barIndex, curChord)}`, 'success');
          }
        } else if (prevPhase === 'count-in') {
          if (appState.settings.step4Mode === 'lick') {
            setFeedback(`🎺 お手本「${lickPlan.name}」再生中！運指と譜面を追いかけよう`, 'info');
          } else {
            setFeedback('スタート！コードに合う音（ゴールド＝ルート、青＝3・7度）を吹いてみよう', 'info');
          }
        }
      }

      const anticipationChanged =
        appState.settings.step4GuideTones && (beatIndex === 2 || beatIndex === 0);

      if (barChanged || (barIndex === 0 && beatIndex === 0)) {
        renderStep4LiveState();
        if (appState.course.active) renderCourseBanner();
      } else if (anticipationChanged) {
        renderTrumpetPad();
        updateStep4BeatDots();
      } else {
        updateStep4BeatDots();
      }
    },
    onLickNote: (note) => {
      if (appState.step !== 4 || !appState.step4.playing) return;
      const beatMs = 60000 / Math.max(45, appState.settings.step4Bpm);
      const flashMs = Math.max(180, Math.min(480, Math.round((note.durBeats || 0.8) * beatMs)));

      appState.step4.activeLickNote = {
        writtenPc: note.writtenPc,
        writtenSpelling: note.writtenSpelling,
        octaveOffset: note.noteOctaveOffset,
        isRoot: false,
        isGuideTone: false,
        isActive: true,
        label: note.solfege,
      };

      updateValveDisplay(note.valves, note.solfege, note.fingering);
      flashPad(note.writtenPc, 'flash-lick', flashMs);
      setFeedback(
        `🎺 お手本：${note.solfege} (${note.fingering})${note.tag ? ` [${note.tag}]` : ''}`,
        'info',
      );
      if (appState.settings.showStaff) {
        updateStaffBox([appState.step4.activeLickNote]);
      }
    },
  });

  renderAll();
}

function updateStep4BeatDots() {
  const dots = document.querySelectorAll('.beat-dot');
  const activeIdx =
    appState.step4.phase === 'count-in' ? appState.step4.countInBeat : appState.step4.beatIndex;
  dots.forEach((dot, idx) => {
    dot.classList.toggle('on', idx === activeIdx && appState.step4.playing);
    dot.classList.toggle('countin', appState.step4.phase === 'count-in');
  });
  const loopLbl = document.getElementById('step4-loop-meta');
  if (loopLbl) {
    loopLbl.textContent =
      appState.step4.phase === 'count-in'
        ? `カウントイン ${appState.step4.countInBeat + 1}/4`
        : `${appState.step4.loopCount}周目・${appState.step4.barIndex + 1}小節目`;
  }
}

function renderStep4LiveState() {
  renderChordCard();
  renderTrumpetPad();
  updateStep4BeatDots();
}

function flashPad(writtenPc, className, durationMs = 280) {
  const pad = document.querySelector(`.note-pad[data-wpc="${writtenPc}"]`);
  if (!pad) return;
  const prev = appState.flashTimers.get(writtenPc);
  if (prev) window.clearTimeout(prev);

  pad.classList.remove('flash-correct', 'flash-wrong', 'flash-lick');
  pad.classList.add(className);
  const tid = window.setTimeout(() => {
    pad.classList.remove(className);
    appState.flashTimers.delete(writtenPc);
  }, durationMs);
  appState.flashTimers.set(writtenPc, tid);
}

function renderModeSubbar() {
  if (!dom.modeSubbar) return;

  if (appState.step === 1) {
    const weakPool = getWeakPoolForSettings();
    const pool = getActivePool();
    const arpLabel = appState.step1IsArpPlaying ? '⏹ 停止' : '🎵 4音アルペジオ';
    const arpClass = appState.step1IsArpPlaying
      ? 'btn btn-danger btn-grow'
      : 'btn btn-emerald btn-grow';
    const weakChip =
      weakPool.length > 0
        ? `<button id="btn-step1-weak" class="chord-chip is-weak-chip ${appState.weakDrillActive ? 'active' : ''}" type="button">🔥 苦手のみ(${weakPool.length})</button>`
        : '';

    const chips = pool
      .slice(0, 12)
      .map(
        (c) =>
          `<button class="chord-chip ${appState.currentChord && c.id === appState.currentChord.id ? 'active' : ''}" data-pick-chord="${c.id}" type="button">${c.symbol}</button>`,
      )
      .join('');

    dom.modeSubbar.innerHTML = `
      <div class="subbar-row">
        <button id="btn-play-chord" class="btn btn-grow" type="button">🎹 コード聴く</button>
        <button id="btn-play-arp" class="${arpClass}" type="button">${arpLabel}</button>
        <button id="btn-next-explore" class="btn btn-primary" type="button">次へ →</button>
      </div>
      <div class="chord-chips-row">${weakChip}${chips}</div>
    `;

    document.getElementById('btn-step1-weak')?.addEventListener('click', () => {
      appState.weakDrillActive = !appState.weakDrillActive;
      pickNextChordForStep(true);
      setFeedback(
        appState.weakDrillActive
          ? '🔥 苦手コードだけを表示しています'
          : '通常キー範囲に戻しました',
        'info',
      );
      renderAll();
    });

    document.getElementById('btn-play-chord')?.addEventListener('click', () => {
      audioEngine.unlock();
      if (appState.currentChord) {
        audioEngine.playChord(appState.currentChord.concertRootPc, appState.currentChord.quality, 1.5);
      }
    });

    document.getElementById('btn-play-arp')?.addEventListener('click', () => {
      audioEngine.unlock();
      if (appState.step1IsArpPlaying) {
        audioEngine.stopArpeggio();
        appState.step1IsArpPlaying = false;
        renderModeSubbar();
        return;
      }
      const chord = getCurrentStepChord();
      if (!chord) return;
      appState.step1IsArpPlaying = true;
      renderModeSubbar();
      audioEngine.playArpeggio(
        chord,
        (tone) => {
          updateValveDisplay(tone.valves, tone.solfege, tone.fingering);
          flashPad(tone.writtenPc, 'flash-correct', 360);
          setFeedback(
            `${tone.degree}：${tone.solfege}（運指 ${tone.fingering}） [実音 ${tone.concertSpelling}]`,
            tone.isRoot ? 'gold' : 'success',
          );
          if (appState.settings.showStaff) {
            updateStaffBox(
              chord.tones.map((t) => ({
                writtenPc: t.writtenPc,
                writtenSpelling: t.writtenSpelling,
                isRoot: t.isRoot,
                isGuideTone: t.isGuideTone,
                isActive: t.writtenPc === tone.writtenPc,
                label: t.degreeShort,
              })),
            );
          }
        },
        () => {
          appState.step1IsArpPlaying = false;
          renderModeSubbar();
        },
      );
    });

    document.getElementById('btn-next-explore')?.addEventListener('click', () => {
      audioEngine.unlock();
      audioEngine.stopArpeggio();
      appState.step1IsArpPlaying = false;
      pickNextChordForStep(true);
      setFeedback('光っている音（ゴールド＝ルート、緑＝ハマる音）をタップしてみよう', 'neutral');
      renderAll();
    });

    dom.modeSubbar.querySelectorAll('[data-pick-chord]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioEngine.unlock();
        audioEngine.stopArpeggio();
        appState.step1IsArpPlaying = false;
        const [rStr, q] = btn.dataset.pickChord.split('_');
        appState.currentChord = getChordInfo(Number(rStr), q, appState.settings.octaveOffset);
        appState.activeNoteForStaff = null;
        updateValveDisplay([], '', '');
        audioEngine.playChord(appState.currentChord.concertRootPc, appState.currentChord.quality, 1.4);
        renderAll();
      });
    });
    return;
  }

  if (appState.step === 2 || appState.step === 3) {
    const qLen = getEffectiveQuizLength();
    const isEndless = qLen === 0;
    const pct = isEndless
      ? Math.min(100, (appState.quiz.answeredCount % 10) * 10)
      : Math.min(100, Math.round((appState.quiz.answeredCount / qLen) * 100));
    const countLabel = isEndless
      ? `${appState.quiz.answeredCount}問目`
      : `${Math.min(appState.quiz.answeredCount + 1, qLen)} / ${qLen}問`;

    const weakPool = getWeakPoolForSettings();
    const isCustomDrill =
      Array.isArray(appState.customDrillIds) && appState.customDrillIds.length > 0;
    const weakBtnLabel = isCustomDrill
      ? `🔥 復習中(${appState.customDrillIds.length})`
      : `🔥 弱点特訓(${weakPool.length})`;
    const weakBtnClass =
      appState.weakDrillActive || isCustomDrill ? 'btn btn-sm btn-weak active' : 'btn btn-sm btn-weak';

    const step3Pills =
      appState.step === 3
        ? `
        <div class="pill-group" role="group" aria-label="Step 3難易度">
          <button class="pill-btn ${appState.quiz.step3Mode === 'any' ? 'active' : ''}" data-s3="any" type="button">どれか1音</button>
          <button class="pill-btn ${appState.quiz.step3Mode === 'non-root' ? 'active' : ''}" data-s3="non-root" type="button">ルート以外</button>
          <button class="pill-btn ${appState.quiz.step3Mode === 'all4' ? 'active' : ''}" data-s3="all4" type="button">4音ぜんぶ</button>
        </div>`
        : '';

    dom.modeSubbar.innerHTML = `
      ${step3Pills}
      <div class="progress-wrap">
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="progress-meta">${countLabel} ・ 連続${appState.quiz.streak}</div>
      </div>
      <div class="subbar-row">
        <button id="btn-quiz-replay" class="btn btn-sm" type="button">🎹 聴く</button>
        <button id="btn-quiz-hint" class="btn btn-sm btn-emerald" type="button">💡 ヒント</button>
        <button id="btn-weak-drill" class="${weakBtnClass}" type="button">${weakBtnLabel}</button>
        <button id="btn-quiz-stop" class="btn btn-sm btn-danger" type="button">⏹ 中断</button>
      </div>
    `;

    dom.modeSubbar.querySelectorAll('[data-s3]').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.quiz.step3Mode = btn.dataset.s3;
        startQuizSession(3);
        renderAll();
      });
    });

    document.getElementById('btn-quiz-replay')?.addEventListener('click', () => {
      audioEngine.unlock();
      if (appState.currentChord) {
        audioEngine.playChord(appState.currentChord.concertRootPc, appState.currentChord.quality, 1.3);
      }
    });

    document.getElementById('btn-quiz-hint')?.addEventListener('click', () => {
      appState.quiz.hintUsed = true;
      renderTrumpetPad();
      if (appState.step === 2) {
        setFeedback(
          `ヒント：光っているゴールドの音がルート音（${appState.currentChord.tones[0].solfege}）です`,
          'gold',
        );
      } else {
        setFeedback('ヒント：光っている音がこのコードでハマる音です！', 'info');
      }
    });

    document.getElementById('btn-weak-drill')?.addEventListener('click', () => {
      if (appState.customDrillIds) {
        appState.customDrillIds = null;
        appState.weakDrillActive = false;
        startQuizSession(appState.step);
        renderAll();
        return;
      }
      if (!appState.weakDrillActive) {
        if (weakPool.length < 2) {
          setFeedback(
            '苦手コードが2つ以上たまると「弱点特訓」がONにできます！まずは通常モードで練習しよう',
            'info',
          );
          return;
        }
        appState.weakDrillActive = true;
      } else {
        appState.weakDrillActive = false;
      }
      startQuizSession(appState.step);
      renderAll();
    });

    document.getElementById('btn-quiz-stop')?.addEventListener('click', () => {
      clearPendingTimers();
      openSummaryModal(true);
    });
    return;
  }

  // Step 4 controls
  const prog = getProgressionById(appState.settings.step4ProgressionId);
  const progOptions = PROGRESSIONS.map(
    (p) =>
      `<option value="${p.id}" ${p.id === appState.settings.step4ProgressionId ? 'selected' : ''}>${p.name}</option>`,
  ).join('');

  const licks = getLicksForProgression(prog.id);
  const selectedLickId = getSelectedLickIdForProg(prog.id);
  const lickOptions = licks
    .map(
      (l) =>
        `<option value="${l.id}" ${l.id === selectedLickId ? 'selected' : ''}>${l.name}</option>`,
    )
    .join('');

  const mode = appState.settings.step4Mode;
  const playLabel = appState.step4.playing ? '⏹ 停止' : '▶ 再生';
  const playClass = appState.step4.playing ? 'btn btn-danger' : 'btn btn-primary';
  const styleMeta = getBackingStyleMeta(appState.settings.step4Style);
  const activeParts = getActiveBackingPartCount();
  const mixerLabel = activeParts < 3 ? `🎛 伴奏(${activeParts}/3)` : '🎛 伴奏';
  const mixerClass = activeParts < 3 ? 'btn btn-xs btn-weak' : 'btn btn-xs btn-sky';
  const guideClass = appState.settings.step4Guide ? 'btn btn-xs btn-emerald' : 'btn btn-xs';
  const gtClass = appState.settings.step4GuideTones ? 'btn btn-xs btn-sky' : 'btn btn-xs';

  const lickSelectHtml =
    mode !== 'jam'
      ? `<select id="lick-select" class="lick-select" aria-label="お手本リックを選択">${lickOptions}</select>`
      : '';

  dom.modeSubbar.innerHTML = `
    <div class="pill-group" role="group" aria-label="Step 4練習モード">
      <button class="pill-btn ${mode === 'jam' ? 'active' : ''}" data-s4-mode="jam" type="button">自由ジャム</button>
      <button class="pill-btn ${mode === 'lick' ? 'active' : ''}" data-s4-mode="lick" type="button">🎺 お手本リック</button>
      <button class="pill-btn ${mode === 'trading' ? 'active' : ''}" data-s4-mode="trading" type="button">🎤 2小節交換</button>
    </div>
    <div class="subbar-row">
      <select id="prog-select" class="prog-select" aria-label="コード進行を選択">${progOptions}</select>
      <button id="btn-step4-toggle" class="${playClass}" type="button">${playLabel}</button>
    </div>
    <div class="step4-tempo-lick-row">
      <div class="tempo-row">
        <span>テンポ <strong id="bpm-val">${appState.settings.step4Bpm}</strong></span>
        <input id="tempo-slider" class="tempo-slider" type="range" min="50" max="130" step="2" value="${appState.settings.step4Bpm}" />
      </div>
      ${lickSelectHtml}
    </div>
    <div class="step4-toggles-row">
      <button id="btn-step4-style" class="btn btn-xs btn-primary" type="button">${styleMeta.icon} ${styleMeta.shortLabel}</button>
      <button id="btn-step4-mixer" class="${mixerClass}" type="button">${mixerLabel}</button>
      <button id="btn-step4-guide" class="${guideClass}" type="button">ガイド${appState.settings.step4Guide ? 'ON' : 'OFF'}</button>
      <button id="btn-step4-gt" class="${gtClass}" type="button">3・7連結${appState.settings.step4GuideTones ? 'ON' : 'OFF'}</button>
    </div>
  `;

  dom.modeSubbar.querySelectorAll('[data-s4-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.s4Mode;
      appState.settings.step4Mode = nextMode;
      saveSettings(appState.settings);
      const currentProg = getProgressionById(appState.settings.step4ProgressionId);
      const nextLickPlan = getStep4ResolvedLick(currentProg);
      audioEngine.setLoopLickConfig({ lickPlan: nextLickPlan, lickMode: nextMode });
      if (nextMode === 'jam') {
        appState.step4.activeLickNote = null;
        setFeedback('自由ジャムモード：コードトーンと3・7連結を意識して吹いてみよう', 'info');
      } else if (nextMode === 'lick') {
        setFeedback(`お手本「${nextLickPlan.name}」：${nextLickPlan.tip}`, 'info');
      } else {
        setFeedback('2小節コール＆レスポンス：お手本2小節 → あなたの番2小節！', 'info');
      }
      renderAll();
    });
  });

  document.getElementById('prog-select')?.addEventListener('change', (e) => {
    const wasPlaying = appState.step4.playing;
    if (wasPlaying) stopStep4Loop();
    appState.settings.step4ProgressionId = e.target.value;
    saveSettings(appState.settings);
    appState.step4.barIndex = 0;
    appState.step4.beatIndex = 0;
    appState.step4.activeLickNote = null;
    if (wasPlaying) {
      startStep4Loop();
    } else {
      renderAll();
    }
  });

  document.getElementById('lick-select')?.addEventListener('change', (e) => {
    const progId = appState.settings.step4ProgressionId;
    appState.settings.step4LickByProg = {
      ...(appState.settings.step4LickByProg || {}),
      [progId]: e.target.value,
    };
    saveSettings(appState.settings);
    const currentProg = getProgressionById(progId);
    const nextLickPlan = getStep4ResolvedLick(currentProg);
    audioEngine.setLoopLickConfig({
      lickPlan: nextLickPlan,
      lickMode: appState.settings.step4Mode,
    });
    setFeedback(`お手本「${nextLickPlan.name}」：${nextLickPlan.tip}`, 'info');
    renderChordCard();
  });

  document.getElementById('btn-step4-toggle')?.addEventListener('click', () => {
    audioEngine.unlock();
    if (appState.step4.playing) {
      stopStep4Loop();
      setFeedback('停止しました。もう1度「再生」でループ練習できます', 'neutral');
      renderAll();
    } else {
      startStep4Loop();
    }
  });

  document.getElementById('tempo-slider')?.addEventListener('input', (e) => {
    const bpm = Number(e.target.value);
    appState.settings.step4Bpm = bpm;
    saveSettings(appState.settings);
    audioEngine.setLoopBpm(bpm);
    const lbl = document.getElementById('bpm-val');
    if (lbl) lbl.textContent = String(bpm);
  });

  document.getElementById('btn-step4-style')?.addEventListener('click', () => {
    const idx = STYLE_ORDER.indexOf(appState.settings.step4Style);
    const nextStyle = STYLE_ORDER[(idx + 1) % STYLE_ORDER.length];
    appState.settings.step4Style = nextStyle;
    appState.settings.step4Swing = nextStyle === 'swing';
    saveSettings(appState.settings);
    audioEngine.setLoopStyle(nextStyle);
    const meta = getBackingStyleMeta(nextStyle);
    setFeedback(`伴奏スタイルを「${meta.name}」に切り替えました`, 'info');
    renderModeSubbar();
  });

  document.getElementById('btn-step4-mixer')?.addEventListener('click', () => {
    renderBackingModal();
    openModal('modal-backing');
  });

  document.getElementById('btn-step4-guide')?.addEventListener('click', () => {
    appState.settings.step4Guide = !appState.settings.step4Guide;
    saveSettings(appState.settings);
    renderModeSubbar();
    renderChordCard();
    renderTrumpetPad();
  });

  document.getElementById('btn-step4-gt')?.addEventListener('click', () => {
    appState.settings.step4GuideTones = !appState.settings.step4GuideTones;
    saveSettings(appState.settings);
    renderModeSubbar();
    renderChordCard();
    renderTrumpetPad();
  });
}

function renderValveWidgetHtml() {
  const v = appState.activeValves || [];
  const cap = appState.activeSolfege
    ? `${appState.activeSolfege} (${appState.activeFingering})`
    : '運指待機中';
  return `
    <div class="valve-widget" aria-label="トランペットピストン運指">
      <div class="valve-circles">
        <div class="valve-dot ${v.includes(1) ? 'pressed' : ''}" data-valve="1">1</div>
        <div class="valve-dot ${v.includes(2) ? 'pressed' : ''}" data-valve="2">2</div>
        <div class="valve-dot ${v.includes(3) ? 'pressed' : ''}" data-valve="3">3</div>
      </div>
      <div id="valve-caption" class="valve-caption">${cap}</div>
    </div>
  `;
}

function formatGuideToneStripHtml(currentChord, nextChord) {
  if (!appState.settings.step4GuideTones || !currentChord || !nextChord) return '';
  const conn = getGuideToneConnections(currentChord, nextChord);
  if (!conn.pairs || conn.pairs.length === 0) return '';

  const textParts = conn.pairs.map((p) => {
    const arrow = p.semitoneDelta === 0 ? '→' : p.semitoneDelta < 0 ? '↘' : '↗';
    const noteTag =
      p.motionType === 'common'
        ? 'キープ'
        : p.motionType === 'half-step'
          ? '半音'
          : p.motionLabel;
    return `${p.fromTone.degreeShort}${p.fromTone.padSolfege}${arrow}${p.toTone.degreeShort}${p.toTone.padSolfege}(${noteTag})`;
  });

  return `<div class="guide-tone-strip" title="ガイドトーン連結">次 ${nextChord.symbol} へ: ${textParts.join(' ／ ')}</div>`;
}

function renderChordCard() {
  if (!dom.chordCard) return;

  if (appState.step === 4) {
    const prog = getProgressionById(appState.settings.step4ProgressionId);
    const totalBars = prog.bars.length;
    const pageStart = Math.floor(appState.step4.barIndex / 4) * 4;
    const visibleBars = prog.bars.slice(pageStart, pageStart + 4);
    const nextGlobalIdx = (appState.step4.barIndex + 1) % totalBars;

    const step4Mode = appState.settings.step4Mode;
    const isTrading = step4Mode === 'trading';
    const currentIsCall = isCallBar(appState.step4.barIndex);

    const barsHtml = visibleBars
      .map((bar, localIdx) => {
        const idx = pageStart + localIdx;
        const info = getChordInfo(bar.concertRootPc, bar.quality, appState.settings.octaveOffset);
        const isActive = idx === appState.step4.barIndex;
        const isNext = idx === nextGlobalIdx && !isActive;
        const barCallClass = isTrading ? (isCallBar(idx) ? 'is-call' : 'is-response') : '';
        const turnTag = isTrading
          ? `<div class="bar-turn-tag">${isCallBar(idx) ? 'お手本' : 'あなた'}</div>`
          : '';
        return `
          <div class="timeline-bar ${isActive ? 'active' : ''} ${isNext ? 'next' : ''} ${barCallClass}">
            <div class="bar-num">${idx + 1}小節目</div>
            <div class="bar-chord">${info.symbol}</div>
            ${turnTag}
          </div>
        `;
      })
      .join('');

    let phraseHtml = '';
    if (totalBars > 4) {
      const pageCount = Math.ceil(totalBars / 4);
      const currentPage = Math.floor(appState.step4.barIndex / 4);
      const pills = Array.from({ length: pageCount }, (_, pIdx) => {
        const s = pIdx * 4 + 1;
        const e = Math.min(totalBars, (pIdx + 1) * 4);
        return `<span class="phrase-pill ${pIdx === currentPage ? 'active' : ''}">${s}–${e}</span>`;
      }).join('');
      phraseHtml = `<div class="phrase-pills" aria-label="コーラス位置">${pills}</div>`;
    }

    const currentChord = getCurrentStepChord();
    const nextBar = prog.bars[nextGlobalIdx];
    const nextChord = getChordInfo(
      nextBar.concertRootPc,
      nextBar.quality,
      appState.settings.octaveOffset,
    );

    const isCountIn = appState.step4.playing && appState.step4.phase === 'count-in';
    const activeBeat = isCountIn ? appState.step4.countInBeat : appState.step4.beatIndex;
    const beatsHtml = [0, 1, 2, 3]
      .map(
        (b) =>
          `<div class="beat-dot ${b === 0 ? 'beat-1' : ''} ${
            b === activeBeat && appState.step4.playing ? 'on' : ''
          } ${isCountIn ? 'countin' : ''}"></div>`,
      )
      .join('');

    const countInBadgeHtml = isCountIn
      ? `<span class="countin-badge">COUNT IN ${appState.step4.countInBeat + 1}/4</span>`
      : '';

    const hitText =
      appState.step4.tapsTotal > 0
        ? `命中 ${appState.step4.tapsHit}/${appState.step4.tapsTotal}`
        : currentChord.qualityLabel;

    const staffNotes = appState.step4.activeLickNote
      ? [appState.step4.activeLickNote]
      : appState.activeNoteForStaff
        ? [appState.activeNoteForStaff]
        : appState.settings.step4Guide
          ? currentChord.tones.map((t) => ({
              writtenPc: t.writtenPc,
              writtenSpelling: t.writtenSpelling,
              isRoot: t.isRoot,
              isGuideTone: t.isGuideTone,
              label: t.degreeShort,
            }))
          : [];

    const staffHtml = appState.settings.showStaff
      ? `<div id="staff-box" class="staff-box">${renderBbStaffSvg(staffNotes, {
          emptyText: '再生中：押した音がB♭譜面に出ます',
          octaveOffset: appState.settings.octaveOffset,
          highlightGuideTones: appState.settings.step4GuideTones,
        })}</div>`
      : '';

    const loopMetaText = isCountIn
      ? `カウントイン ${appState.step4.countInBeat + 1}/4`
      : `${appState.step4.loopCount}周目・${appState.step4.barIndex + 1}小節目`;

    const modeBadgeHtml = isTrading
      ? `<span class="turn-badge ${currentIsCall ? 'is-call' : 'is-response'}">${
          currentIsCall ? '👂 お手本' : '🎺 あなたの番'
        }</span>`
      : step4Mode === 'lick'
        ? '<span class="turn-badge is-call">🎺 お手本再生</span>'
        : '<span class="concert-badge">実音進行</span>';

    const resolvedLick = step4Mode !== 'jam' ? getStep4ResolvedLick(prog) : null;
    let stripHtml = formatGuideToneStripHtml(currentChord, nextChord);
    if (isTrading && !currentIsCall && resolvedLick) {
      stripHtml = `<div class="guide-tone-strip">${getResponseHintSummary(
        resolvedLick,
        appState.step4.barIndex,
        currentChord,
      )}</div>`;
    } else if (step4Mode === 'lick' && resolvedLick && !stripHtml) {
      stripHtml = `<div class="guide-tone-strip">💡 ${resolvedLick.tip}</div>`;
    }

    dom.chordCard.innerHTML = `
      <div class="chord-card-head">
        ${modeBadgeHtml}
        ${phraseHtml}
        <span id="step4-loop-meta" class="quality-label">${loopMetaText}</span>
        <span class="quality-label">${hitText}</span>
      </div>
      <div class="timeline-bars">${barsHtml}</div>
      ${stripHtml}
      <div class="beat-row">
        <div class="beat-left">
          <div class="beat-dots" aria-label="拍カウント">${beatsHtml}</div>
          ${countInBadgeHtml}
        </div>
        ${renderValveWidgetHtml()}
      </div>
      ${staffHtml}
    `;
    return;
  }

  const chord = getCurrentStepChord();
  if (!chord) return;

  let subPrompt = chord.qualityVibe;
  if (appState.step === 2) {
    subPrompt = `実音 ${chord.concertRootName} の「ルート音」はどれ？`;
  } else if (appState.step === 3) {
    if (appState.quiz.step3Mode === 'any') subPrompt = 'コードトーン4音のうちどれでもOK';
    else if (appState.quiz.step3Mode === 'non-root') subPrompt = 'ルート以外の3音（3・5・7）から選ぼう';
    else subPrompt = `4音ぜんぶ見つけよう（${appState.quiz.foundDegrees.size} / 4）`;
  }

  const all4SlotsHtml =
    appState.step === 3 && appState.quiz.step3Mode === 'all4'
      ? `<div class="tone-slots">${chord.tones
          .map((t) => {
            const found = appState.quiz.foundDegrees.has(t.degree);
            return `<div class="tone-slot ${found ? 'found' : ''} ${t.isRoot ? 'is-root' : ''}">${
              found ? `${t.degreeShort}: ${t.solfege}` : `${t.degreeShort}: ?`
            }</div>`;
          })
          .join('')}</div>`
      : '';

  let staffNotes = [];
  if (appState.step === 1) {
    staffNotes = chord.tones.map((t) => ({
      writtenPc: t.writtenPc,
      writtenSpelling: t.writtenSpelling,
      isRoot: t.isRoot,
      isGuideTone: t.isGuideTone,
      isActive: appState.activeNoteForStaff && appState.activeNoteForStaff.writtenPc === t.writtenPc,
      label: t.degreeShort,
    }));
  } else if (appState.activeNoteForStaff) {
    staffNotes = [appState.activeNoteForStaff];
  } else if (appState.quiz.hintUsed) {
    staffNotes =
      appState.step === 2
        ? [
            {
              writtenPc: chord.tones[0].writtenPc,
              writtenSpelling: chord.tones[0].writtenSpelling,
              isRoot: true,
              label: 'R',
            },
          ]
        : chord.tones.map((t) => ({
            writtenPc: t.writtenPc,
            writtenSpelling: t.writtenSpelling,
            isRoot: t.isRoot,
            isGuideTone: t.isGuideTone,
            label: t.degreeShort,
          }));
  }

  const staffHtml = appState.settings.showStaff
    ? `<div id="staff-box" class="staff-box">${renderBbStaffSvg(staffNotes, {
        emptyText: 'ボタンを押すとB♭譜面で確認できます',
        octaveOffset: appState.settings.octaveOffset,
      })}</div>`
    : '';

  const isWeakBadge =
    appState.weakDrillActive ||
    (Array.isArray(appState.customDrillIds) && appState.customDrillIds.length > 0);

  dom.chordCard.innerHTML = `
    <div class="chord-card-head">
      <span class="concert-badge ${isWeakBadge ? 'is-weak' : ''}">${
        isWeakBadge ? '🔥 弱点特訓' : '実音コード'
      }</span>
      <span class="quality-label">${chord.qualityLabel}</span>
    </div>
    <div class="chord-main-row">
      <div class="chord-symbol-wrap">
        <div class="chord-symbol">${chord.symbol}</div>
        <div class="chord-prompt-sub">${subPrompt}</div>
      </div>
      ${renderValveWidgetHtml()}
    </div>
    ${all4SlotsHtml}
    ${staffHtml}
  `;
}

function getNextGuideTargetsForStep4() {
  if (
    appState.step !== 4 ||
    !appState.step4.playing ||
    appState.step4.phase !== 'play' ||
    !appState.settings.step4GuideTones ||
    appState.step4.beatIndex < 2
  ) {
    return new Set();
  }
  const prog = getProgressionById(appState.settings.step4ProgressionId);
  const nextIdx = (appState.step4.barIndex + 1) % prog.bars.length;
  const nextBar = prog.bars[nextIdx];
  const nextChord = getChordInfo(
    nextBar.concertRootPc,
    nextBar.quality,
    appState.settings.octaveOffset,
  );
  return new Set([nextChord.tones[1].writtenPc, nextChord.tones[3].writtenPc]);
}

function getPadVisualState(writtenPc, chord, nextGuideTargets) {
  if (!chord) return { guideClass: '', degreeBadge: '', isFound: false, isNextTarget: false };
  const tone = chord.tones.find((t) => t.writtenPc === writtenPc);

  const showAllGuides =
    appState.step === 1 ||
    (appState.step === 4 && appState.settings.step4Guide) ||
    (appState.step === 3 && appState.quiz.hintUsed);

  const showRootHintOnly = appState.step === 2 && appState.quiz.hintUsed;
  const highlightGtInStep4 = appState.step === 4 && appState.settings.step4GuideTones;

  let guideClass = '';
  let degreeBadge = '';
  let isFound = false;

  if (tone) {
    if (showAllGuides) {
      if (tone.isRoot) {
        guideClass = 'guide-root';
      } else if (highlightGtInStep4 && tone.isGuideTone) {
        guideClass = 'guide-gt';
      } else {
        guideClass = 'guide-tone';
      }
      degreeBadge = tone.degreeShort;
    } else if (showRootHintOnly && tone.isRoot) {
      guideClass = 'guide-root';
      degreeBadge = 'R';
    } else if (
      appState.step === 3 &&
      appState.quiz.step3Mode === 'all4' &&
      appState.quiz.foundDegrees.has(tone.degree)
    ) {
      guideClass = tone.isRoot ? 'guide-root' : 'guide-tone';
      degreeBadge = tone.degreeShort;
      isFound = true;
    }
  }

  return {
    guideClass,
    degreeBadge,
    isFound,
    isNextTarget: nextGuideTargets.has(writtenPc),
  };
}

function buildPadButtonHtml(writtenPc, chord, nextGuideTargets, extraClass = '') {
  const note = getTrumpetNote(writtenPc, appState.settings.octaveOffset);
  const { guideClass, degreeBadge, isFound, isNextTarget } = getPadVisualState(
    writtenPc,
    chord,
    nextGuideTargets,
  );
  const accClass = note.isAccidental ? 'is-accidental' : '';
  const foundClass = isFound ? 'is-found' : '';
  const nextClass = isNextTarget ? 'next-gt-target' : '';
  const badgeHtml = degreeBadge ? `<span class="pad-degree">${degreeBadge}</span>` : '';
  const nextTagHtml = isNextTarget ? `<span class="pad-next-tag">次</span>` : '';
  const concertHtml = appState.settings.showConcertHint
    ? `<span class="pad-concert">実${note.concertName}</span>`
    : '';

  return `
    <button class="note-pad ${accClass} ${guideClass} ${foundClass} ${nextClass} ${extraClass}" data-wpc="${writtenPc}" type="button" aria-label="${note.solfege} 運指${note.fingering}">
      ${nextTagHtml}
      ${badgeHtml}
      <span class="pad-solfege">${note.solfege}</span>
      <span class="pad-fingering">${note.fingering}</span>
      ${concertHtml}
    </button>
  `;
}

function renderTrumpetPad() {
  if (!dom.padSection) return;
  const chord = getCurrentStepChord();
  const nextGuideTargets = getNextGuideTargetsForStep4();
  const isHigh = appState.settings.octaveOffset === 1;
  const notes = getTrumpetNotes(appState.settings.octaveOffset);

  const showGtLegend = appState.step === 4 && appState.settings.step4GuideTones;
  const legendHtml = `
    <div class="pad-legend" aria-hidden="true">
      <span class="legend-dot"><i class="legend-swatch root"></i>R</span>
      ${showGtLegend ? '<span class="legend-dot"><i class="legend-swatch gt"></i>3・7</span>' : ''}
      <span class="legend-dot"><i class="legend-swatch tone"></i>${showGtLegend ? '5' : '構成音'}</span>
    </div>
  `;

  const padHeaderHtml = `
    <div class="pad-header-bar">
      <button id="btn-octave-toggle" class="octave-toggle-btn ${isHigh ? 'is-high' : ''}" type="button" aria-label="音域オクターブを切り替え">
        🎺 ${isHigh ? '高音 C5〜B5' : '中音 C4〜B4'} ⇅
      </button>
      ${legendHtml}
    </div>
  `;

  if (appState.settings.padLayout === 'grid') {
    const buttons = notes
      .map((n) => buildPadButtonHtml(n.writtenPc, chord, nextGuideTargets))
      .join('');
    dom.padSection.innerHTML = `${padHeaderHtml}<div class="pad-grid">${buttons}</div>`;
  } else {
    const accButtons = KB_ACCIDENTALS.map((item) =>
      buildPadButtonHtml(item.wpc, chord, nextGuideTargets, item.slotClass),
    ).join('');
    const natButtons = KB_NATURALS.map((wpc) =>
      buildPadButtonHtml(wpc, chord, nextGuideTargets),
    ).join('');
    dom.padSection.innerHTML = `
      ${padHeaderHtml}
      <div class="pad-keyboard">
        <div class="kb-row-accidentals">${accButtons}</div>
        <div class="kb-row-naturals">${natButtons}</div>
      </div>
    `;
  }

  document.getElementById('btn-octave-toggle')?.addEventListener('click', () => {
    audioEngine.unlock();
    appState.settings.octaveOffset = appState.settings.octaveOffset === 1 ? 0 : 1;
    saveSettings(appState.settings);
    appState.activeNoteForStaff = null;
    updateValveDisplay([], '', '');
    renderChordCard();
    renderTrumpetPad();
    setFeedback(
      appState.settings.octaveOffset === 1
        ? '高音オクターブ（C5〜B5・レ=1, ミ=0）に切り替えました'
        : '中音オクターブ（C4〜B4・レ=1-3, ミ=1-2）に切り替えました',
      'info',
    );
  });
}

function advanceQuizQuestion() {
  const qLen = getEffectiveQuizLength();
  if (qLen > 0 && appState.quiz.answeredCount >= qLen) {
    audioEngine.playFeedbackTone('complete');
    if (appState.course.active && appState.course.plan) {
      appState.course.completedStages += 1;
      const nextIdx = appState.course.stageIndex + 1;
      if (nextIdx < appState.course.plan.stages.length) {
        startCourseStage(nextIdx);
      } else {
        completeDailyCourse();
      }
      return;
    }
    openSummaryModal(false);
    return;
  }
  pickNextChordForStep(true);
  if (appState.step === 2) {
    setFeedback(
      appState.weakDrillActive
        ? '🔥 次の弱点コード！ルート音をタップしよう'
        : '次の実音コード！ルート音をタップしよう',
      'info',
    );
  } else {
    updateStep3PromptFeedback();
  }
  renderAll();
}

function handlePadTap(writtenPc) {
  audioEngine.unlock();
  const note = getTrumpetNote(writtenPc, appState.settings.octaveOffset);
  if (!note) return;

  if (appState.step1IsArpPlaying) {
    audioEngine.stopArpeggio();
    appState.step1IsArpPlaying = false;
    renderModeSubbar();
  }

  const chord = getCurrentStepChord();
  if (!chord) return;

  const evalResult = evaluateNoteOnChord(writtenPc, chord, appState.settings.octaveOffset);
  audioEngine.playTrumpetNote(note.midi, 0.58);
  updateValveDisplay(note.valves, note.solfege, note.fingering);

  const staffSpelling = evalResult.tone ? evalResult.tone.writtenSpelling : note.writtenLetter;
  appState.activeNoteForStaff = {
    writtenPc,
    writtenSpelling: staffSpelling,
    octaveOffset: appState.settings.octaveOffset,
    isRoot: evalResult.isRoot,
    isGuideTone: evalResult.isGuideTone,
    isActive: true,
    label: evalResult.tone ? evalResult.tone.degreeShort : note.solfege,
  };

  // Step 1: Explore freely
  if (appState.step === 1) {
    if (evalResult.isChordTone) {
      flashPad(writtenPc, 'flash-correct', 320);
      const t = evalResult.tone;
      setFeedback(
        `◎ ${t.degree}：${note.solfege} (${note.fingering}) [実音 ${t.concertSpelling}] ― ${chord.symbol}にハマる音！`,
        t.isRoot ? 'gold' : 'success',
      );
    } else {
      flashPad(writtenPc, 'flash-wrong', 240);
      setFeedback(
        `△ ${note.solfege} (${note.fingering}) [実音 ${note.concertName}] は ${chord.symbol} のコード外（緊張感が出る音）`,
        'miss',
      );
    }
    if (appState.settings.showStaff) {
      updateStaffBox(
        chord.tones.map((t) => ({
          writtenPc: t.writtenPc,
          writtenSpelling: t.writtenSpelling,
          isRoot: t.isRoot,
          isGuideTone: t.isGuideTone,
          isActive: t.writtenPc === writtenPc,
          label: t.degreeShort,
        })),
      );
    }
    return;
  }

  // Step 4: Live progression jamming
  if (appState.step === 4) {
    appState.step4.activeLickNote = null;
    appState.step4.tapsTotal += 1;
    appState.step4.loopTaps += 1;
    if (appState.settings.step4Mode === 'trading' && !isCallBar(appState.step4.barIndex)) {
      appState.step4.responseTaps += 1;
    }
    if (evalResult.isChordTone) {
      appState.step4.tapsHit += 1;
      flashPad(writtenPc, 'flash-correct', 300);
      const gtTag = evalResult.isGuideTone ? ' ★ガイドトーン' : '';
      setFeedback(
        `◎ ハマった！ ${evalResult.tone.degree}：${note.solfege} (${note.fingering}) [実音 ${evalResult.tone.concertSpelling}]${gtTag}`,
        evalResult.isRoot ? 'gold' : 'success',
      );
    } else {
      flashPad(writtenPc, 'flash-wrong', 240);
      setFeedback(
        `△ ${note.solfege} [実音 ${note.concertName}] は ${chord.symbol} の外（ガイド音も試してみよう）`,
        'miss',
      );
    }
    if (appState.settings.showStaff) {
      updateStaffBox([appState.activeNoteForStaff]);
    }
    return;
  }

  // Step 2 & Step 3 quiz logic
  if (appState.quiz.advancing) return;

  if (appState.step === 2) {
    if (evalResult.isRoot) {
      const reactionMs = Math.round(performance.now() - appState.quiz.questionStartAt);
      const firstTry = !appState.quiz.hadMistakeOnCurrent;
      appState.quiz.answeredCount += 1;
      if (firstTry) {
        appState.quiz.correctFirstTryCount += 1;
        appState.quiz.streak += 1;
        appState.quiz.bestStreak = Math.max(appState.quiz.bestStreak, appState.quiz.streak);
        appState.quiz.reactionTimes.push(reactionMs);
      } else {
        appState.quiz.streak = 0;
        appState.sessionMissedIds.add(chord.id);
      }
      appState.stats = recordAttempt(
        appState.stats,
        chord.id,
        firstTry,
        firstTry ? reactionMs : null,
      );
      addDailyPracticePoints(1);

      flashPad(writtenPc, 'flash-correct', 520);
      setFeedback(
        `◎ 正解！ ${chord.symbol} のルート ＝ ${note.solfege} (${note.fingering})`,
        'gold',
      );
      if (appState.settings.showStaff) {
        updateStaffBox([appState.activeNoteForStaff]);
      }

      appState.quiz.advancing = true;
      appState.pendingAdvanceTimer = window.setTimeout(advanceQuizQuestion, 680);
      if (appState.course.active) renderCourseBanner();
    } else {
      appState.quiz.hadMistakeOnCurrent = true;
      appState.quiz.streak = 0;
      appState.quiz.hintUsed = true;
      appState.sessionMissedIds.add(chord.id);
      audioEngine.playFeedbackTone('miss');
      flashPad(writtenPc, 'flash-wrong', 320);
      const rootTone = chord.tones[0];
      setFeedback(
        `✕ それは ${note.solfege}（実音 ${note.concertName}）。正解はゴールドの ${rootTone.solfege} (${rootTone.fingering}) を押そう`,
        'miss',
      );
      if (appState.settings.showStaff) {
        updateStaffBox([appState.activeNoteForStaff]);
      }
      renderTrumpetPad();
    }
    return;
  }

  // Step 3: Safe chord-tone quiz
  if (appState.step === 3) {
    const mode = appState.quiz.step3Mode;
    let isValidHit = evalResult.isChordTone;
    let rejectReason = '';

    if (mode === 'non-root' && evalResult.isRoot) {
      isValidHit = false;
      rejectReason = `それはルート（R）の ${note.solfege}！今回はルート以外の 3rd / 5th / 7th を押そう`;
    }

    if (isValidHit) {
      const t = evalResult.tone;
      if (mode === 'all4') {
        const alreadyFound = appState.quiz.foundDegrees.has(t.degree);
        appState.quiz.foundDegrees.add(t.degree);
        flashPad(writtenPc, 'flash-correct', 450);

        if (appState.quiz.foundDegrees.size < 4) {
          setFeedback(
            alreadyFound
              ? `もう見つけた音です（${t.degree}：${note.solfege}）。残り ${4 - appState.quiz.foundDegrees.size} 音！`
              : `◎ ${t.degree} 発見！ ${note.solfege} (${note.fingering}) ― 残り ${4 - appState.quiz.foundDegrees.size} 音`,
            'success',
          );
          renderChordCard();
          renderTrumpetPad();
          return;
        }
      }

      const reactionMs = Math.round(performance.now() - appState.quiz.questionStartAt);
      const firstTry = !appState.quiz.hadMistakeOnCurrent;
      appState.quiz.answeredCount += 1;
      if (firstTry) {
        appState.quiz.correctFirstTryCount += 1;
        appState.quiz.streak += 1;
        appState.quiz.bestStreak = Math.max(appState.quiz.bestStreak, appState.quiz.streak);
        appState.quiz.reactionTimes.push(reactionMs);
      } else {
        appState.quiz.streak = 0;
        appState.sessionMissedIds.add(chord.id);
      }
      appState.stats = recordAttempt(
        appState.stats,
        chord.id,
        firstTry,
        firstTry ? reactionMs : null,
      );
      addDailyPracticePoints(1);

      flashPad(writtenPc, 'flash-correct', 580);
      if (mode === 'all4') {
        setFeedback(`🎉 ${chord.symbol} の4音コンプリート！`, 'gold');
        renderChordCard();
        renderTrumpetPad();
      } else {
        setFeedback(
          `◎ ハマった！ ${note.solfege} (${note.fingering}) ＝ ${t.degree} [実音 ${t.concertSpelling}]`,
          t.isRoot ? 'gold' : 'success',
        );
        if (appState.settings.showStaff) {
          updateStaffBox([appState.activeNoteForStaff]);
        }
      }

      appState.quiz.advancing = true;
      appState.pendingAdvanceTimer = window.setTimeout(advanceQuizQuestion, 850);
      if (appState.course.active) renderCourseBanner();
    } else {
      appState.quiz.hadMistakeOnCurrent = true;
      appState.quiz.streak = 0;
      appState.sessionMissedIds.add(chord.id);
      audioEngine.playFeedbackTone('miss');
      flashPad(writtenPc, 'flash-wrong', 320);
      setFeedback(
        rejectReason || `△ ${note.solfege}（実音 ${note.concertName}）は ${chord.symbol} のコード外。もう一度！`,
        'miss',
      );
      if (appState.settings.showStaff) {
        updateStaffBox([appState.activeNoteForStaff]);
      }
    }
  }
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('hidden');
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('hidden');
}

function renderSettingsModal() {
  document.querySelectorAll('#modal-settings [data-setting]').forEach((btn) => {
    const key = btn.dataset.setting;
    const rawVal = btn.dataset.value;
    const current = String(appState.settings[key]);
    btn.classList.toggle('selected', current === rawVal);
  });

  document.querySelectorAll('#modal-settings [data-quality]').forEach((btn) => {
    const q = btn.dataset.quality;
    btn.classList.toggle('selected', appState.settings.qualities.includes(q));
  });

  const chkStaff = document.getElementById('chk-show-staff');
  const chkConcert = document.getElementById('chk-show-concert');
  const chkBacking = document.getElementById('chk-backing');
  const chkCountIn = document.getElementById('chk-step4-countin');
  const chkGuideTones = document.getElementById('chk-step4-guidetones');
  const chkVariation = document.getElementById('chk-step4-variation');
  const chkPiano = document.getElementById('chk-backing-piano');
  const chkBass = document.getElementById('chk-backing-bass');
  const chkDrums = document.getElementById('chk-backing-drums');
  if (chkStaff) chkStaff.checked = appState.settings.showStaff;
  if (chkConcert) chkConcert.checked = appState.settings.showConcertHint;
  if (chkBacking) chkBacking.checked = appState.settings.backingEnabled;
  if (chkCountIn) chkCountIn.checked = appState.settings.step4CountIn;
  if (chkGuideTones) chkGuideTones.checked = appState.settings.step4GuideTones;
  if (chkVariation) chkVariation.checked = appState.settings.step4CompVariation;
  if (chkPiano) chkPiano.checked = appState.settings.backingPiano;
  if (chkBass) chkBass.checked = appState.settings.backingBass;
  if (chkDrums) chkDrums.checked = appState.settings.backingDrums;

  const installBtn = document.getElementById('btn-pwa-install');
  if (installBtn) {
    installBtn.classList.toggle('hidden', !appState.deferredInstallPrompt);
  }
}

function renderBackingModal() {
  document.querySelectorAll('#mix-style-grid [data-mix-style]').forEach((btn) => {
    btn.classList.toggle('selected', btn.dataset.mixStyle === appState.settings.step4Style);
  });
  const chkPiano = document.getElementById('chk-mix-piano');
  const chkBass = document.getElementById('chk-mix-bass');
  const chkDrums = document.getElementById('chk-mix-drums');
  const chkVariation = document.getElementById('chk-mix-variation');
  const chkCountIn = document.getElementById('chk-mix-countin');
  if (chkPiano) chkPiano.checked = appState.settings.backingPiano;
  if (chkBass) chkBass.checked = appState.settings.backingBass;
  if (chkDrums) chkDrums.checked = appState.settings.backingDrums;
  if (chkVariation) chkVariation.checked = appState.settings.step4CompVariation;
  if (chkCountIn) chkCountIn.checked = appState.settings.step4CountIn;
}

function renderCourseBanner() {
  if (!dom.courseBanner) return;
  if (!appState.course.active || !appState.course.plan) {
    dom.courseBanner.classList.add('hidden');
    dom.courseBanner.innerHTML = '';
    return;
  }

  const plan = appState.course.plan;
  const idx = appState.course.stageIndex;
  const stage = plan.stages[idx];
  if (!stage) return;

  let progressLabel = '';
  let stageFraction = 0;
  if (stage.step === 2 || stage.step === 3) {
    const target = stage.count || 5;
    const done = Math.min(target, appState.quiz.answeredCount);
    progressLabel = `${done}/${target}問`;
    stageFraction = done / target;
  } else {
    const targetLoops = stage.targetLoops || 2;
    const completedLoops = Math.min(targetLoops, Math.max(0, appState.step4.loopCount - 1));
    progressLabel = `${Math.min(targetLoops, appState.step4.loopCount)}/${targetLoops}周`;
    stageFraction = completedLoops / targetLoops;
  }

  const overallPct = Math.min(
    100,
    Math.round(((idx + stageFraction) / plan.stages.length) * 100),
  );

  const skipBtnHtml =
    idx + 1 < plan.stages.length
      ? '<button id="btn-course-skip" class="btn btn-xs btn-sky" type="button">次へ</button>'
      : '';

  dom.courseBanner.classList.remove('hidden');
  dom.courseBanner.innerHTML = `
    <div class="course-banner-info">
      <div class="course-banner-text">⚡ (${idx + 1}/3) ${stage.title} ・ ${progressLabel}</div>
      <div class="course-banner-track"><div class="course-banner-fill" style="width:${overallPct}%"></div></div>
    </div>
    <div class="course-banner-actions">
      ${skipBtnHtml}
      <button id="btn-course-stop" class="btn btn-xs btn-danger" type="button">⏹ 終了</button>
    </div>
  `;

  document.getElementById('btn-course-skip')?.addEventListener('click', () => {
    audioEngine.unlock();
    clearPendingTimers();
    if (appState.step4.playing) stopStep4Loop();
    const nextIdx = appState.course.stageIndex + 1;
    if (nextIdx < plan.stages.length) {
      startCourseStage(nextIdx);
    } else {
      completeDailyCourse();
    }
  });

  document.getElementById('btn-course-stop')?.addEventListener('click', stopDailyCourse);
}

function openCourseModal() {
  const plan = buildDailyCourse(appState.stats, appState.settings);
  appState.course.plan = plan;
  const dailySummary = getDailySummary(appState.daily, appState.settings.dailyGoal);
  const el = document.getElementById('course-preview-content');
  if (el) {
    const statusBanner = dailySummary.courseCompletedToday
      ? '<div class="feedback-banner is-success" style="margin-bottom:8px;">🎉 本日の3分コースは達成済み！（もう1周もできます）</div>'
      : '<div class="quality-label" style="margin-bottom:8px;">今の苦手・習熟度に合わせて3ステージを自動編成しました。</div>';

    const stagesHtml = plan.stages
      .map(
        (s) => `
        <div class="course-stage-card">
          <div class="course-stage-head">
            <span>${s.title}</span>
            <span class="course-stage-time">${s.estimatedLabel}</span>
          </div>
          <div class="course-stage-sub">${s.subtitle}</div>
        </div>
      `,
      )
      .join('');

    el.innerHTML = `${statusBanner}<div class="course-stages-list">${stagesHtml}</div>`;
  }
  openModal('modal-course');
}

function restorePreCourseState() {
  const saved = appState.course.savedState;
  appState.course.savedState = null;
  if (!saved) return;
  appState.settings.quizLength = saved.quizLength;
  appState.weakDrillActive = saved.weakDrillActive;
  appState.customDrillIds = saved.customDrillIds;
  appState.quiz.step3Mode = saved.step3Mode;
  appState.settings.step4Mode = saved.step4Mode;
  appState.settings.step4ProgressionId = saved.step4ProgressionId;
  appState.settings.step4Style = saved.step4Style;
  appState.settings.step4Swing = saved.step4Style === 'swing';
  appState.settings.step4Bpm = saved.step4Bpm;
  saveSettings(appState.settings);
  syncAudioSettings();
}

function startCourseStage(stageIdx) {
  const plan = appState.course.plan;
  if (!plan || !plan.stages[stageIdx]) return;
  appState.course.stageIndex = stageIdx;
  const stage = plan.stages[stageIdx];

  if (stage.step === 2 || stage.step === 3) {
    const weakPool = getWeakPoolForSettings();
    appState.weakDrillActive = Boolean(stage.useWeakDrill && weakPool.length >= 2);
    appState.customDrillIds = null;
    if (stage.step === 3 && stage.step3Mode) {
      appState.quiz.step3Mode = stage.step3Mode;
    }
    switchStep(stage.step, true, true);
    return;
  }

  if (stage.step === 4) {
    appState.settings.step4Mode = stage.step4Mode || 'trading';
    appState.settings.step4ProgressionId = stage.progressionId;
    appState.settings.step4Style = stage.style;
    appState.settings.step4Swing = stage.style === 'swing';
    appState.settings.step4Bpm = stage.bpm;
    if (stage.lickId) {
      appState.settings.step4LickByProg = {
        ...(appState.settings.step4LickByProg || {}),
        [stage.progressionId]: stage.lickId,
      };
    }
    saveSettings(appState.settings);
    syncAudioSettings();
    switchStep(4, true, true);
    startStep4Loop();
  }
}

function startDailyCourse() {
  closeModal('modal-course');
  audioEngine.unlock();
  const plan = appState.course.plan || buildDailyCourse(appState.stats, appState.settings);
  appState.course.plan = plan;
  appState.course.active = true;
  appState.course.stageIndex = 0;
  appState.course.completedStages = 0;
  appState.course.savedState = {
    quizLength: appState.settings.quizLength,
    weakDrillActive: appState.weakDrillActive,
    customDrillIds: appState.customDrillIds,
    step3Mode: appState.quiz.step3Mode,
    step4Mode: appState.settings.step4Mode,
    step4ProgressionId: appState.settings.step4ProgressionId,
    step4Style: appState.settings.step4Style,
    step4Bpm: appState.settings.step4Bpm,
  };
  startCourseStage(0);
}

function stopDailyCourse() {
  clearPendingTimers();
  if (appState.step4.playing) {
    stopStep4Loop();
  }
  appState.course.active = false;
  restorePreCourseState();
  setFeedback('3分コースを中断しました。自分のペースで続けよう！', 'neutral');
  renderAll();
}

function completeDailyCourse() {
  clearPendingTimers();
  if (appState.step4.playing) {
    stopStep4Loop();
  }
  const completedStages = appState.course.completedStages + 1;
  appState.course.active = false;
  appState.daily = recordCourseCompleted(appState.daily);
  addDailyPracticePoints(5);
  audioEngine.playFeedbackTone('complete');
  restorePreCourseState();
  renderAll();

  const summary = getDailySummary(appState.daily, appState.settings.dailyGoal);
  const titleEl = document.getElementById('summary-title');
  const bodyEl = document.getElementById('summary-content');
  if (titleEl) titleEl.textContent = '⚡ 今日の3分コース完了！';
  if (bodyEl) {
    bodyEl.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-val">${completedStages}/3</div>
          <div class="stat-lbl">完了ステージ</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">+5pt</div>
          <div class="stat-lbl">ボーナス加算</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">${summary.dayStreak}日</div>
          <div class="stat-lbl">連続練習</div>
        </div>
      </div>
      <div class="quality-label" style="margin-top:10px;text-align:center;">
        今日の目標進捗：${summary.todayCount} / ${summary.dailyGoal}
      </div>
    `;
  }
  openModal('modal-summary');
}

function openStatsModal() {
  const summary = getStatsSummary(appState.stats, getChordInfo);
  const dailySummary = getDailySummary(appState.daily, appState.settings.dailyGoal);
  const el = document.getElementById('stats-content');
  if (el) {
    const weakHtml =
      summary.weakChords.length > 0
        ? summary.weakChords
            .map(
              (item) => `
            <div class="weak-item">
              <div>
                <strong>${item.symbol}</strong>
                <span class="quality-label">（${item.correct}/${item.attempts} ・ 正答率 ${item.accuracy}%${
                  item.avgMs ? ` ・ ${(item.avgMs / 1000).toFixed(1)}秒` : ''
                }）</span>
              </div>
              <button class="btn btn-sm" data-explore-weak="${item.chordId}" type="button">探検へ</button>
            </div>
          `,
            )
            .join('')
        : '<div class="quality-label">まだクイズ記録がありません。Step 2・3を少し遊ぶと苦手コードが表示されます。</div>';

    const weakDrillActionsHtml =
      summary.weakChords.length > 0
        ? `
          <div class="weak-actions-row">
            <button id="btn-stats-weak-step2" class="btn btn-sm btn-weak btn-grow" type="button">🔥 苦手ルート特訓 (Step 2)</button>
            <button id="btn-stats-weak-step3" class="btn btn-sm btn-weak btn-grow" type="button">🔥 苦手コードトーン特訓 (Step 3)</button>
          </div>
        `
        : '';

    el.innerHTML = `
      <div class="daily-summary-card">
        <div class="daily-summary-head">
          <span>🎯 今日の練習目標：${dailySummary.todayCount} / ${dailySummary.dailyGoal}</span>
          <span>🔥 連続 ${dailySummary.dayStreak} 日</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${dailySummary.progressPct}%"></div>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-val">${summary.totalAttempts}</div>
          <div class="stat-lbl">総回答数</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">${summary.overallAccuracy}%</div>
          <div class="stat-lbl">一発正答率</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">${summary.practicedCount}</div>
          <div class="stat-lbl">練習コード数</div>
        </div>
      </div>

      <div class="setting-group">
        <div class="setting-label">重点復習おすすめ（苦手順）</div>
        <div class="weak-list">${weakHtml}</div>
        ${weakDrillActionsHtml}
      </div>
    `;

    el.querySelectorAll('[data-explore-weak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [rStr, q] = btn.dataset.exploreWeak.split('_');
        closeModal('modal-stats');
        switchStep(1);
        appState.currentChord = getChordInfo(Number(rStr), q, appState.settings.octaveOffset);
        audioEngine.playChord(
          appState.currentChord.concertRootPc,
          appState.currentChord.quality,
          1.3,
        );
        renderAll();
      });
    });

    document.getElementById('btn-stats-weak-step2')?.addEventListener('click', () => {
      closeModal('modal-stats');
      appState.customDrillIds = null;
      appState.weakDrillActive = true;
      switchStep(2, true);
    });

    document.getElementById('btn-stats-weak-step3')?.addEventListener('click', () => {
      closeModal('modal-stats');
      appState.customDrillIds = null;
      appState.weakDrillActive = true;
      switchStep(3, true);
    });
  }
  openModal('modal-stats');
}

function openSummaryModal(stoppedEarly) {
  const titleEl = document.getElementById('summary-title');
  const bodyEl = document.getElementById('summary-content');
  const answered = appState.quiz.answeredCount;
  const correct = appState.quiz.correctFirstTryCount;
  const acc = answered > 0 ? Math.round((correct / answered) * 100) : 0;
  const avgSec =
    appState.quiz.reactionTimes.length > 0
      ? (
          appState.quiz.reactionTimes.reduce((s, v) => s + v, 0) /
          appState.quiz.reactionTimes.length /
          1000
        ).toFixed(1)
      : '—';

  const missedIds = Array.from(appState.sessionMissedIds);
  const missedSymbols = missedIds.map((id) => {
    const [rStr, q] = id.split('_');
    return getChordInfo(Number(rStr), q, appState.settings.octaveOffset).symbol;
  });

  const missedHtml =
    missedIds.length > 0
      ? `
        <div class="setting-group" style="margin-top:10px;">
          <div class="setting-label" style="text-align:center;">今回ミスしたコード</div>
          <div class="missed-chips">${missedSymbols
            .map((s) => `<span class="concert-badge is-weak">${s}</span>`)
            .join('')}</div>
          <button id="btn-summary-drill-missed" class="btn btn-weak" style="margin-top:6px;" type="button">🔥 間違えたコードだけ復習 (${missedIds.length})</button>
        </div>
      `
      : '';

  if (titleEl) {
    titleEl.textContent = stoppedEarly ? '⏹ セッションを中断しました' : '🎉 セッション完了！';
  }
  if (bodyEl) {
    bodyEl.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-val">${correct}/${answered}</div>
          <div class="stat-lbl">一発正解</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">${acc}%</div>
          <div class="stat-lbl">正答率</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">${avgSec}秒</div>
          <div class="stat-lbl">平均反応</div>
        </div>
      </div>
      <div class="quality-label" style="margin-top:10px;text-align:center;">
        最高連続正解：${appState.quiz.bestStreak}問
      </div>
      ${missedHtml}
    `;

    document.getElementById('btn-summary-drill-missed')?.addEventListener('click', () => {
      closeModal('modal-summary');
      appState.customDrillIds = missedIds;
      appState.weakDrillActive = false;
      startQuizSession(appState.step === 3 ? 3 : 2);
      renderAll();
    });
  }
  openModal('modal-summary');
}

function renderAll() {
  updateDailyGoalPill();
  renderCourseBanner();
  renderModeSubbar();
  renderChordCard();
  renderTrumpetPad();
  setFeedback(appState.feedback.text, appState.feedback.tone);
}

function registerPwaSupport() {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    appState.deferredInstallPrompt = e;
    const installBtn = document.getElementById('btn-pwa-install');
    if (installBtn) installBtn.classList.remove('hidden');
  });

  window.addEventListener('appinstalled', () => {
    appState.deferredInstallPrompt = null;
    const installBtn = document.getElementById('btn-pwa-install');
    if (installBtn) installBtn.classList.add('hidden');
  });

  if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Service worker registration is optional in unsupported contexts
    });
  }
}

function bindEvents() {
  // Tab switching
  document.querySelectorAll('.step-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      audioEngine.unlock();
      switchStep(Number(tab.dataset.step));
    });
  });

  // Zero-latency pointerdown on trumpet pads
  dom.padSection.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('.note-pad');
    if (!btn) return;
    e.preventDefault();
    btn.classList.add('is-pressed');
    window.setTimeout(() => btn.classList.remove('is-pressed'), 120);
    handlePadTap(Number(btn.dataset.wpc));
  });

  // Mute toggle
  dom.btnMute.addEventListener('click', () => {
    appState.settings.muted = !appState.settings.muted;
    saveSettings(appState.settings);
    syncAudioSettings();
    if (!appState.settings.muted) {
      audioEngine.unlock();
    } else {
      audioEngine.stopArpeggio();
      appState.step1IsArpPlaying = false;
      renderModeSubbar();
    }
  });

  // Daily 3-minute course, Daily goal pill, Stats & Settings buttons
  dom.btnDailyCourse?.addEventListener('click', openCourseModal);
  document.getElementById('btn-start-course')?.addEventListener('click', startDailyCourse);
  dom.btnDailyGoal?.addEventListener('click', openStatsModal);
  document.getElementById('btn-stats')?.addEventListener('click', openStatsModal);
  document.getElementById('btn-settings')?.addEventListener('click', () => {
    renderSettingsModal();
    openModal('modal-settings');
  });

  // PWA install trigger
  document.getElementById('btn-pwa-install')?.addEventListener('click', async () => {
    const promptEvt = appState.deferredInstallPrompt;
    if (!promptEvt) return;
    promptEvt.prompt();
    try {
      await promptEvt.userChoice;
    } catch (_) {
      // Ignore prompt dismissal errors
    }
    appState.deferredInstallPrompt = null;
    renderSettingsModal();
  });

  // Close modal buttons & backdrop click
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('hidden');
    });
  });

  // Settings chips
  document.querySelectorAll('#modal-settings [data-setting]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.setting;
      const numericKeys = new Set(['quizLength', 'octaveOffset', 'dailyGoal']);
      const val = numericKeys.has(key) ? Number(btn.dataset.value) : btn.dataset.value;
      appState.settings[key] = val;
      if (key === 'step4Style') {
        appState.settings.step4Swing = val === 'swing';
      }
      saveSettings(appState.settings);
      syncAudioSettings();
      renderSettingsModal();
      renderBackingModal();
      if (key === 'keyPreset' && appState.step !== 4) {
        pickNextChordForStep(false);
      }
      renderAll();
    });
  });

  document.querySelectorAll('#modal-settings [data-quality]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = btn.dataset.quality;
      const list = new Set(appState.settings.qualities);
      if (list.has(q)) {
        if (list.size <= 1) return; // Keep at least 1 quality
        list.delete(q);
      } else {
        list.add(q);
      }
      appState.settings.qualities = ['Maj7', 'm7', '7', 'm7♭5'].filter((item) => list.has(item));
      saveSettings(appState.settings);
      renderSettingsModal();
      if (appState.step !== 4) {
        pickNextChordForStep(false);
      }
      renderAll();
    });
  });

  document.getElementById('chk-show-staff')?.addEventListener('change', (e) => {
    appState.settings.showStaff = e.target.checked;
    saveSettings(appState.settings);
    renderChordCard();
  });
  document.getElementById('chk-show-concert')?.addEventListener('change', (e) => {
    appState.settings.showConcertHint = e.target.checked;
    saveSettings(appState.settings);
    renderTrumpetPad();
  });
  document.getElementById('chk-backing')?.addEventListener('change', (e) => {
    appState.settings.backingEnabled = e.target.checked;
    saveSettings(appState.settings);
    syncAudioSettings();
  });
  document.getElementById('chk-step4-countin')?.addEventListener('change', (e) => {
    appState.settings.step4CountIn = e.target.checked;
    saveSettings(appState.settings);
    renderBackingModal();
    if (appState.step === 4) renderModeSubbar();
  });
  document.getElementById('chk-step4-guidetones')?.addEventListener('change', (e) => {
    appState.settings.step4GuideTones = e.target.checked;
    saveSettings(appState.settings);
    if (appState.step === 4) {
      renderModeSubbar();
      renderChordCard();
      renderTrumpetPad();
    }
  });
  document.getElementById('chk-step4-variation')?.addEventListener('change', (e) => {
    appState.settings.step4CompVariation = e.target.checked;
    saveSettings(appState.settings);
    syncAudioSettings();
    renderBackingModal();
  });

  const bindPartCheckbox = (elId, settingKey) => {
    document.getElementById(elId)?.addEventListener('change', (e) => {
      appState.settings[settingKey] = e.target.checked;
      saveSettings(appState.settings);
      syncAudioSettings();
      renderSettingsModal();
      renderBackingModal();
      if (appState.step === 4) renderModeSubbar();
    });
  };
  bindPartCheckbox('chk-backing-piano', 'backingPiano');
  bindPartCheckbox('chk-backing-bass', 'backingBass');
  bindPartCheckbox('chk-backing-drums', 'backingDrums');
  bindPartCheckbox('chk-mix-piano', 'backingPiano');
  bindPartCheckbox('chk-mix-bass', 'backingBass');
  bindPartCheckbox('chk-mix-drums', 'backingDrums');

  document.getElementById('chk-mix-variation')?.addEventListener('change', (e) => {
    appState.settings.step4CompVariation = e.target.checked;
    saveSettings(appState.settings);
    syncAudioSettings();
    renderSettingsModal();
  });
  document.getElementById('chk-mix-countin')?.addEventListener('change', (e) => {
    appState.settings.step4CountIn = e.target.checked;
    saveSettings(appState.settings);
    renderSettingsModal();
    if (appState.step === 4) renderModeSubbar();
  });
  document.querySelectorAll('#mix-style-grid [data-mix-style]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const style = btn.dataset.mixStyle;
      appState.settings.step4Style = style;
      appState.settings.step4Swing = style === 'swing';
      saveSettings(appState.settings);
      syncAudioSettings();
      renderBackingModal();
      renderSettingsModal();
      if (appState.step === 4) renderModeSubbar();
    });
  });

  document.getElementById('btn-reset-stats')?.addEventListener('click', () => {
    appState.stats = resetStats();
    appState.weakDrillActive = false;
    appState.customDrillIds = null;
    openStatsModal();
    renderAll();
  });

  document.getElementById('btn-summary-retry')?.addEventListener('click', () => {
    closeModal('modal-summary');
    startQuizSession(appState.step === 3 ? 3 : 2);
    renderAll();
  });

  document.getElementById('btn-summary-explore')?.addEventListener('click', () => {
    closeModal('modal-summary');
    switchStep(1);
  });

  // Desktop keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const key = e.key.toLowerCase();
    if (key in DESKTOP_KEY_TO_WPC) {
      e.preventDefault();
      handlePadTap(DESKTOP_KEY_TO_WPC[key]);
    } else if (e.code === 'Space') {
      e.preventDefault();
      audioEngine.unlock();
      if (appState.step === 4) {
        if (appState.step4.playing) {
          stopStep4Loop();
          renderAll();
        } else {
          startStep4Loop();
        }
      } else if (appState.currentChord) {
        audioEngine.playChord(appState.currentChord.concertRootPc, appState.currentChord.quality, 1.3);
      }
    }
  });
}

function initApp() {
  dom.modeSubbar = document.getElementById('mode-subbar');
  dom.chordCard = document.getElementById('chord-card');
  dom.feedbackBanner = document.getElementById('feedback-banner');
  dom.padSection = document.getElementById('pad-section');
  dom.btnMute = document.getElementById('btn-mute');
  dom.muteIcon = document.getElementById('mute-icon');
  dom.muteLabel = document.getElementById('mute-label');
  dom.btnDailyGoal = document.getElementById('btn-daily-goal');
  dom.dailyGoalText = document.getElementById('daily-goal-text');
  dom.btnDailyCourse = document.getElementById('btn-daily-course');
  dom.coursePillText = document.getElementById('course-pill-text');
  dom.courseBanner = document.getElementById('course-banner');

  syncAudioSettings();
  registerPwaSupport();

  const pool = getActivePool();
  appState.currentChord = pool.find((c) => c.id === '0_m7') || pool[0];
  bindEvents();
  renderAll();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
}
