/**
 * Daily 3-Minute Recommended Course Generator & Backing Style Metadata
 */

import { getChordInfo, getChordPool, getWeakChordPool } from './theory.js';
import { PROGRESSIONS, getProgressionById } from './progressions.js';
import { getLocalDateKey, getStatsSummary } from './storage.js';
import { getLicksForProgression } from './licks.js';

export const STYLE_META = {
  swing: { id: 'swing', icon: '🎷', shortLabel: 'スイング', name: 'ジャズ・スイング' },
  bossa: { id: 'bossa', icon: '🌴', shortLabel: 'ボサノバ', name: 'ボサノバ' },
  ballad: { id: 'ballad', icon: '🌙', shortLabel: 'バラード', name: 'スロー・バラード' },
  simple: { id: 'simple', icon: '🥁', shortLabel: 'シンプル', name: 'シンプル伴奏' },
};

export const STYLE_ORDER = ['swing', 'bossa', 'ballad', 'simple'];

export function getBackingStyleMeta(styleId) {
  return STYLE_META[styleId] || STYLE_META.swing;
}

function getDateSeed(date = new Date()) {
  const key = getLocalDateKey(date);
  return Number(key.replace(/-/g, '')) || 20260101;
}

/**
 * Deterministically build a personalized 3-stage (~3 minute) practice course
 * from the user's stats, active key preset, and local calendar date.
 */
export function buildDailyCourse(stats = {}, settings = {}, date = new Date()) {
  const keyPreset = settings.keyPreset || 'jazz-standard';
  const qualities =
    Array.isArray(settings.qualities) && settings.qualities.length > 0
      ? settings.qualities
      : ['Maj7', 'm7', '7'];
  const octaveOffset = Number(settings.octaveOffset) === 1 ? 1 : 0;

  const basePool = getChordPool(keyPreset, qualities, octaveOffset);
  const weakPool = getWeakChordPool(stats, basePool, { octaveOffset });
  const summary = getStatsSummary(stats, getChordInfo);

  // Stage 1: Root reflex warmup (5 questions)
  const useWeakDrill = weakPool.length >= 2;
  const stage1 = {
    id: 'stage-1',
    step: 2,
    title: '① ルート音反射ウォームアップ',
    subtitle: useWeakDrill
      ? `苦手コード（${weakPool.slice(0, 3).map((c) => c.symbol).join('・')}等）を中心に5問`
      : '実音コードを見てすぐルート音を押す（5問）',
    count: 5,
    useWeakDrill,
    estimatedLabel: '約45秒',
  };

  // Stage 2: Adaptive chord-tone quiz
  let step3Mode = 'any';
  let stage2Count = 5;
  let modeLabel = 'どれか1音';
  if (summary.totalAttempts >= 20 && summary.overallAccuracy >= 90) {
    step3Mode = 'all4';
    stage2Count = 3;
    modeLabel = '4音ぜんぶ';
  } else if (summary.totalAttempts >= 10 && summary.overallAccuracy >= 70) {
    step3Mode = 'non-root';
    stage2Count = 5;
    modeLabel = 'ルート以外 (3・5・7)';
  }

  const stage2 = {
    id: 'stage-2',
    step: 3,
    title: '② コードトーン実践クイズ',
    subtitle: `現在の習熟度に合わせた「${modeLabel}」モードで${stage2Count}問`,
    count: stage2Count,
    step3Mode,
    useWeakDrill,
    estimatedLabel: '約60秒',
  };

  // Stage 3: 2-Bar Call & Response (Trading 2s)
  const seed = getDateSeed(date);
  const progIds =
    keyPreset === 'ultra-basic'
      ? ['bb-251', 'f-251', 'rhythm-bb']
      : PROGRESSIONS.map((p) => p.id);
  const chosenProgId = progIds[seed % progIds.length];
  const prog = getProgressionById(chosenProgId);

  const stylePool = ['swing', 'swing', 'bossa', 'ballad'];
  const chosenStyle = stylePool[seed % stylePool.length];
  const styleMeta = getBackingStyleMeta(chosenStyle);
  const lickList = getLicksForProgression(prog.id);
  const chosenLick = lickList[seed % lickList.length] || lickList[0];

  const baseBpm = prog.defaultBpm || 68;
  const courseBpm = chosenStyle === 'ballad' ? Math.min(60, baseBpm) : baseBpm;
  const targetLoops = prog.bars.length >= 12 ? 1 : 2;

  const stage3 = {
    id: 'stage-3',
    step: 4,
    step4Mode: 'trading',
    progressionId: prog.id,
    progressionName: prog.shortName,
    style: chosenStyle,
    styleName: styleMeta.name,
    lickId: chosenLick ? chosenLick.id : null,
    lickName: chosenLick ? chosenLick.name : '',
    bpm: courseBpm,
    targetLoops,
    title: '③ 2小節コール＆レスポンス',
    subtitle: `${prog.shortName}（${styleMeta.shortLabel} BPM${courseBpm}）でお手本と${targetLoops}周掛け合い`,
    estimatedLabel: '約75秒',
  };

  return {
    dateKey: getLocalDateKey(date),
    totalMinutesLabel: '約3分',
    stages: [stage1, stage2, stage3],
  };
}
