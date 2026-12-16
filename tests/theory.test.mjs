import test from 'node:test';
import assert from 'node:assert/strict';

import {
  TRUMPET_NOTES,
  TRUMPET_NOTES_HIGH,
  getTrumpetNotes,
  getTrumpetNote,
  CHORD_QUALITIES,
  KEY_PRESETS,
  concertToWrittenPc,
  writtenToConcertPc,
  getChordInfo,
  getChordPool,
  evaluateNoteOnChord,
  getWeightedRandomChord,
  getGuideToneConnections,
  getWeakChordPool,
} from '../src/js/theory.js';
import { PROGRESSIONS, getProgressionById } from '../src/js/progressions.js';
import { renderBbStaffSvg } from '../src/js/staff.js';
import {
  getWalkingBassMidi,
  getStyleSwingRatio,
  getCompingPattern,
} from '../src/js/audio.js';
import {
  getLocalDateKey,
  recordDailyProgress,
  recordCourseCompleted,
  getDailySummary,
} from '../src/js/storage.js';
import {
  getLicksForProgression,
  resolveLickForProgression,
  isCallBar,
  getResponseHintSummary,
} from '../src/js/licks.js';
import { buildDailyCourse, getBackingStyleMeta } from '../src/js/course.js';

test('concertToWrittenPc and writtenToConcertPc round-trip across all 12 pitch classes', () => {
  for (let pc = 0; pc < 12; pc++) {
    const written = concertToWrittenPc(pc);
    assert.equal(written, (pc + 2) % 12);
    assert.equal(writtenToConcertPc(written), pc);
  }
});

test('TRUMPET_NOTES defines exact C4..B4 B♭ trumpet fingerings and concert pitches', () => {
  assert.equal(TRUMPET_NOTES.length, 12);
  const expected = [
    { writtenPc: 0, concertPc: 10, solfege: 'ド', fingering: '0', midi: 58 },
    { writtenPc: 1, concertPc: 11, solfege: 'ド♯', fingering: '1-2-3', midi: 59 },
    { writtenPc: 2, concertPc: 0, solfege: 'レ', fingering: '1-3', midi: 60 },
    { writtenPc: 3, concertPc: 1, solfege: 'ミ♭', fingering: '2-3', midi: 61 },
    { writtenPc: 4, concertPc: 2, solfege: 'ミ', fingering: '1-2', midi: 62 },
    { writtenPc: 5, concertPc: 3, solfege: 'ファ', fingering: '1', midi: 63 },
    { writtenPc: 6, concertPc: 4, solfege: 'ファ♯', fingering: '2', midi: 64 },
    { writtenPc: 7, concertPc: 5, solfege: 'ソ', fingering: '0', midi: 65 },
    { writtenPc: 8, concertPc: 6, solfege: 'ラ♭', fingering: '2-3', midi: 66 },
    { writtenPc: 9, concertPc: 7, solfege: 'ラ', fingering: '1-2', midi: 67 },
    { writtenPc: 10, concertPc: 8, solfege: 'シ♭', fingering: '1', midi: 68 },
    { writtenPc: 11, concertPc: 9, solfege: 'シ', fingering: '2', midi: 69 },
  ];

  for (let i = 0; i < 12; i++) {
    const note = TRUMPET_NOTES[i];
    const exp = expected[i];
    assert.equal(note.writtenPc, exp.writtenPc);
    assert.equal(note.concertPc, exp.concertPc);
    assert.equal(note.solfege, exp.solfege);
    assert.equal(note.fingering, exp.fingering);
    assert.equal(note.midi, exp.midi);
  }
});

test('TRUMPET_NOTES_HIGH defines exact C5..B5 upper-register fingerings and MIDI 70..81', () => {
  assert.equal(TRUMPET_NOTES_HIGH.length, 12);
  const expectedHigh = [
    { writtenPc: 0, solfege: 'ド', fingering: '0', midi: 70 },
    { writtenPc: 1, solfege: 'ド♯', fingering: '1-2', midi: 71 },
    { writtenPc: 2, solfege: 'レ', fingering: '1', midi: 72 },
    { writtenPc: 3, solfege: 'ミ♭', fingering: '2', midi: 73 },
    { writtenPc: 4, solfege: 'ミ', fingering: '0', midi: 74 },
    { writtenPc: 5, solfege: 'ファ', fingering: '1', midi: 75 },
    { writtenPc: 6, solfege: 'ファ♯', fingering: '2', midi: 76 },
    { writtenPc: 7, solfege: 'ソ', fingering: '0', midi: 77 },
    { writtenPc: 8, solfege: 'ラ♭', fingering: '2-3', midi: 78 },
    { writtenPc: 9, solfege: 'ラ', fingering: '1-2', midi: 79 },
    { writtenPc: 10, solfege: 'シ♭', fingering: '1', midi: 80 },
    { writtenPc: 11, solfege: 'シ', fingering: '2', midi: 81 },
  ];

  assert.equal(getTrumpetNotes(1), TRUMPET_NOTES_HIGH);
  for (let i = 0; i < 12; i++) {
    const note = getTrumpetNote(i, 1);
    assert.equal(note.solfege, expectedHigh[i].solfege);
    assert.equal(note.fingering, expectedHigh[i].fingering);
    assert.equal(note.midi, expectedHigh[i].midi);
  }
});

test('Key B♭ and F and E♭ and C ii-V-I chord tones map accurately to B♭ trumpet solfege & fingerings', () => {
  const cm7 = getChordInfo(0, 'm7');
  assert.equal(cm7.symbol, 'Cm7');
  assert.deepEqual(
    cm7.tones.map((t) => [t.degree, t.solfege, t.fingering, t.concertSpelling]),
    [
      ['R', 'レ', '1-3', 'C'],
      ['♭3rd', 'ファ', '1', 'E♭'],
      ['5th', 'ラ', '1-2', 'G'],
      ['♭7th', 'ド', '0', 'B♭'],
    ],
  );

  const f7 = getChordInfo(5, '7');
  assert.equal(f7.symbol, 'F7');
  assert.deepEqual(
    f7.tones.map((t) => [t.degree, t.solfege, t.fingering, t.concertSpelling]),
    [
      ['R', 'ソ', '0', 'F'],
      ['3rd', 'シ', '2', 'A'],
      ['5th', 'レ', '1-3', 'C'],
      ['♭7th', 'ファ', '1', 'E♭'],
    ],
  );

  const bbMaj7 = getChordInfo(10, 'Maj7');
  assert.equal(bbMaj7.symbol, 'B♭Maj7');
  assert.deepEqual(
    bbMaj7.tones.map((t) => [t.degree, t.solfege, t.fingering, t.concertSpelling]),
    [
      ['R', 'ド', '0', 'B♭'],
      ['3rd', 'ミ', '1-2', 'D'],
      ['5th', 'ソ', '0', 'F'],
      ['7th', 'シ', '2', 'A'],
    ],
  );

  // Minor ii-V: Am7♭5 -> D7 -> Gm7
  const am7b5 = getChordInfo(9, 'm7♭5');
  assert.equal(am7b5.symbol, 'Am7♭5');
  assert.deepEqual(
    am7b5.tones.map((t) => [t.degree, t.solfege, t.concertSpelling]),
    [
      ['R', 'シ', 'A'],
      ['♭3rd', 'レ', 'C'],
      ['♭5th', 'ファ', 'E♭'],
      ['♭7th', 'ラ', 'G'],
    ],
  );
});

test('All 48 chords across 12 keys × 4 qualities have valid unique tones, clean spellings, and valid staff SVG in both octaves', () => {
  const qualities = Object.keys(CHORD_QUALITIES);
  assert.equal(qualities.length, 4);

  for (let root = 0; root < 12; root++) {
    for (const q of ['Maj7', 'm7', '7', 'm7♭5']) {
      for (const oct of [0, 1]) {
        const chord = getChordInfo(root, q, oct);
        assert.equal(chord.tones.length, 4);

        const writtenPcs = new Set(chord.tones.map((t) => t.writtenPc));
        const concertPcs = new Set(chord.tones.map((t) => t.concertPc));
        assert.equal(writtenPcs.size, 4, `${chord.symbol} should have 4 unique written PCs`);
        assert.equal(concertPcs.size, 4, `${chord.symbol} should have 4 unique concert PCs`);

        for (const tone of chord.tones) {
          assert.ok(tone.writtenSpelling && !tone.writtenSpelling.includes('undefined'));
          assert.ok(tone.concertSpelling && !tone.concertSpelling.includes('undefined'));
          assert.ok(
            !/(♯♯|♭♭|C♭|F♭|E♯|B♯)/.test(tone.writtenSpelling),
            `Awkward written spelling: ${tone.writtenSpelling} in ${chord.symbol}`,
          );
          assert.ok(
            !/(♯♯|♭♭|C♭|F♭|E♯|B♯)/.test(tone.concertSpelling),
            `Awkward concert spelling: ${tone.concertSpelling} in ${chord.symbol}`,
          );
          if (oct === 0) {
            assert.ok(tone.midi >= 58 && tone.midi <= 69);
          } else {
            assert.ok(tone.midi >= 70 && tone.midi <= 81);
          }
        }

        const svg = renderBbStaffSvg(chord.tones, { octaveOffset: oct, highlightGuideTones: true });
        assert.ok(svg.startsWith('<svg') && svg.includes('</svg>'));
      }
    }
  }
});

test('Written G♭/F♯ (wpc=8 is A♭/G♯) uses G♯ for m7/m7♭5 and A♭ for Maj7/7', () => {
  assert.equal(getChordInfo(6, 'Maj7').tones[0].writtenSpelling, 'A♭');
  assert.equal(getChordInfo(6, '7').tones[0].writtenSpelling, 'A♭');
  assert.equal(getChordInfo(6, 'm7').tones[0].writtenSpelling, 'G♯');
  assert.equal(getChordInfo(6, 'm7♭5').tones[0].writtenSpelling, 'G♯');
});

test('KEY_PRESETS counts and all 8 PROGRESSIONS (4/8/12 bars) resolve cleanly', () => {
  assert.equal(getChordPool('ultra-basic').length, 6);
  assert.equal(getChordPool('jazz-standard').length, 21);
  assert.equal(getChordPool('all-12').length, 36);
  assert.equal(getChordPool('all-12', ['Maj7', 'm7', '7', 'm7♭5']).length, 48);

  assert.equal(PROGRESSIONS.length, 8);
  const lengthMap = Object.fromEntries(PROGRESSIONS.map((p) => [p.id, p.bars.length]));
  assert.equal(lengthMap['autumn-leaves-8'], 8);
  assert.equal(lengthMap['f-blues-12'], 12);
  assert.equal(lengthMap['bb-blues-12'], 12);

  for (const prog of PROGRESSIONS) {
    assert.ok([4, 8, 12].includes(prog.bars.length));
    for (const bar of prog.bars) {
      const info = getChordInfo(bar.concertRootPc, bar.quality);
      assert.ok(info.symbol.length > 0);
    }
  }
  assert.equal(getProgressionById('autumn-leaves-8').id, 'autumn-leaves-8');
});

test('getGuideToneConnections computes smooth voice leading on ii-V-I and minor ii-V-i', () => {
  const cm7 = getChordInfo(0, 'm7');
  const f7 = getChordInfo(5, '7');
  const bbMaj7 = getChordInfo(10, 'Maj7');

  const cm7ToF7 = getGuideToneConnections(cm7, f7);
  assert.equal(cm7ToF7.pairs.length, 2);
  // ♭7(ド, wpc 0) -> 3(シ, wpc 11) = -1 semitone; ♭3(ファ, wpc 5) -> ♭7(ファ, wpc 5) = 0
  assert.deepEqual(
    cm7ToF7.pairs.map((p) => [p.fromTone.degreeShort, p.toTone.degreeShort, p.semitoneDelta, p.motionType]),
    [
      ['♭7', '3', -1, 'half-step'],
      ['♭3', '♭7', 0, 'common'],
    ],
  );

  const f7ToBb = getGuideToneConnections(f7, bbMaj7);
  assert.deepEqual(
    f7ToBb.pairs.map((p) => [p.fromTone.degreeShort, p.toTone.degreeShort, p.semitoneDelta, p.motionType]),
    [
      ['♭7', '3', -1, 'half-step'],
      ['3', '7', 0, 'common'],
    ],
  );

  const am7b5 = getChordInfo(9, 'm7♭5');
  const d7 = getChordInfo(2, '7');
  const gm7 = getChordInfo(7, 'm7');
  const amToD = getGuideToneConnections(am7b5, d7);
  assert.equal(amToD.pairs[0].semitoneDelta, -1); // G(ラ) -> F♯(ソ♯)
  const dToGm = getGuideToneConnections(d7, gm7);
  assert.equal(dToGm.pairs[0].semitoneDelta, -2); // C(レ) -> B♭(ド) whole-step
  assert.equal(dToGm.pairs[1].semitoneDelta, -1); // F♯(ソ♯) -> F(ソ) half-step
});

test('getWeakChordPool prioritizes lowest accuracy and slowest chords', () => {
  const activePool = getChordPool('ultra-basic');
  const stats = {
    '0_m7': { attempts: 10, correct: 10, totalReactionMs: 8000, reactionCount: 10 }, // 100%, 800ms -> strong
    '5_7': { attempts: 10, correct: 4, totalReactionMs: 12000, reactionCount: 4 }, // 40% -> weakest
    '10_Maj7': { attempts: 5, correct: 3, totalReactionMs: 6000, reactionCount: 3 }, // 60% -> 2nd weakest
    '7_m7': { attempts: 4, correct: 4, totalReactionMs: 12000, reactionCount: 4 }, // 100%, 3000ms -> slow
  };
  const weak = getWeakChordPool(stats, activePool);
  assert.deepEqual(
    weak.map((c) => c.id),
    ['5_7', '10_Maj7', '7_m7'],
  );
});

test('getWalkingBassMidi returns valid bass MIDI notes (38..55) with smooth approach on beat 4', () => {
  const prog = getProgressionById('autumn-leaves-8');
  for (let i = 0; i < prog.bars.length; i++) {
    const bar = prog.bars[i];
    const nextBar = prog.bars[(i + 1) % prog.bars.length];
    for (let beat = 0; beat < 4; beat++) {
      const midi = getWalkingBassMidi(bar, nextBar, beat);
      assert.ok(Number.isInteger(midi) && midi >= 38 && midi <= 55, `Out of range bass MIDI: ${midi}`);
      if (beat === 0) {
        assert.equal(midi % 12, bar.concertRootPc);
      }
      if (beat === 3 && nextBar.concertRootPc !== bar.concertRootPc) {
        const nextMidi = getWalkingBassMidi(nextBar, prog.bars[(i + 2) % prog.bars.length], 0);
        const pcDiff = Math.abs((midi % 12) - (nextMidi % 12));
        assert.ok(pcDiff === 1 || pcDiff === 11, 'Beat 4 should approach next root by half-step');
      }
    }
  }
});

test('evaluateNoteOnChord, getWeightedRandomChord, and daily progress helpers behave accurately', () => {
  const cm7 = getChordInfo(0, 'm7');
  const rootEval = evaluateNoteOnChord(2, cm7);
  assert.equal(rootEval.isChordTone, true);
  assert.equal(rootEval.isRoot, true);
  assert.equal(rootEval.tone.degree, 'R');

  const thirdEval = evaluateNoteOnChord(5, cm7);
  assert.equal(thirdEval.isChordTone, true);
  assert.equal(thirdEval.isRoot, false);
  assert.equal(thirdEval.isGuideTone, true);

  const outEval = evaluateNoteOnChord(6, cm7);
  assert.equal(outEval.isChordTone, false);

  const pool = getChordPool('ultra-basic');
  const picked = getWeightedRandomChord(pool, {}, cm7.id);
  assert.ok(picked && picked.id !== cm7.id);

  const today = new Date(2026, 11, 16);
  const yesterday = new Date(2026, 11, 15);
  let daily = { byDate: { [getLocalDateKey(yesterday)]: 10 } };
  daily = recordDailyProgress(daily, 15, today);
  let summary = getDailySummary(daily, 20, today);
  assert.equal(summary.todayCount, 15);
  assert.equal(summary.goalReached, false);
  assert.equal(summary.dayStreak, 2);

  daily = recordDailyProgress(daily, 5, today);
  summary = getDailySummary(daily, 20, today);
  assert.equal(summary.todayCount, 20);
  assert.equal(summary.goalReached, true);
  assert.equal(summary.progressPct, 100);
  assert.equal(summary.courseCompletedToday, false);

  daily = recordCourseCompleted(daily, today);
  summary = getDailySummary(daily, 20, today);
  assert.equal(summary.courseCompletedToday, true);
});

test('licks library resolves valid B♭ trumpet notes in range 58..81 and valid SVG for all 8 progressions', () => {
  for (const prog of PROGRESSIONS) {
    const licks = getLicksForProgression(prog.id);
    assert.ok(licks.length >= 2, `${prog.id} should have at least 2 licks`);

    for (const lickMeta of licks) {
      for (const oct of [0, 1]) {
        const resolved = resolveLickForProgression(prog, lickMeta.id, oct);
        assert.equal(resolved.notesByBar.length, prog.bars.length);
        for (let b = 0; b < resolved.notesByBar.length; b++) {
          const barNotes = resolved.notesByBar[b];
          assert.ok(barNotes.length > 0, `${prog.id} ${lickMeta.id} bar ${b} should have notes`);
          for (const note of barNotes) {
            assert.ok(note.midi >= 58 && note.midi <= 81, `MIDI out of range: ${note.midi}`);
            assert.ok(note.solfege && note.fingering !== undefined);
            const svg = renderBbStaffSvg([
              {
                writtenPc: note.writtenPc,
                writtenSpelling: note.writtenSpelling,
                octaveOffset: note.noteOctaveOffset,
                isActive: true,
                label: note.solfege,
              },
            ], { octaveOffset: note.noteOctaveOffset });
            assert.ok(svg.startsWith('<svg') && svg.includes('</svg>'));
          }
        }
      }
    }
  }

  // Trading 2s alternation: 0-1 Call, 2-3 Response, 4-5 Call, 6-7 Response
  assert.equal(isCallBar(0), true);
  assert.equal(isCallBar(1), true);
  assert.equal(isCallBar(2), false);
  assert.equal(isCallBar(3), false);
  assert.equal(isCallBar(4), true);

  const bbProg = getProgressionById('bb-251');
  const resolvedBb = resolveLickForProgression(bbProg);
  const hint = getResponseHintSummary(resolvedBb, 2, getChordInfo(10, 'Maj7'));
  assert.ok(hint.includes('B♭Maj7'));
});

test('audio backing style helpers return valid comping patterns, swing ratios, and bass variations', () => {
  assert.equal(getStyleSwingRatio('swing'), 0.66);
  assert.equal(getStyleSwingRatio('ballad'), 0.62);
  assert.equal(getStyleSwingRatio('bossa'), 0.5);
  assert.equal(getStyleSwingRatio('simple'), 0.5);

  for (const style of ['swing', 'bossa', 'ballad', 'simple']) {
    for (let bar = 0; bar < 4; bar++) {
      const hits = getCompingPattern(style, bar, 1, true);
      assert.ok(hits.length >= 1);
      for (const hit of hits) {
        assert.ok(hit.beatOffset >= 0 && hit.beatOffset < 4);
        assert.ok(hit.durBeats > 0 && hit.velocity > 0);
      }
    }
  }

  // Swing comping variation rotates across bars/loops; disabling locks to pattern 0
  const swingVar0 = getCompingPattern('swing', 0, 1, true);
  const swingVar1 = getCompingPattern('swing', 1, 1, true);
  assert.notDeepEqual(swingVar0, swingVar1);
  assert.deepEqual(
    getCompingPattern('swing', 1, 1, false),
    getCompingPattern('swing', 0, 1, false),
  );

  // Bass variation 1 stays in valid MIDI range 38..55
  const prog = getProgressionById('bb-251');
  for (let i = 0; i < prog.bars.length; i++) {
    for (let beat = 0; beat < 4; beat++) {
      const midi = getWalkingBassMidi(prog.bars[i], prog.bars[(i + 1) % prog.bars.length], beat, 1);
      assert.ok(midi >= 38 && midi <= 55);
    }
  }
});

test('buildDailyCourse creates 3 adaptive stages for fresh and advanced user stats', () => {
  const today = new Date(2026, 11, 16);
  const freshCourse = buildDailyCourse({}, { keyPreset: 'ultra-basic', qualities: ['Maj7', 'm7', '7'] }, today);
  assert.equal(freshCourse.stages.length, 3);
  assert.equal(freshCourse.stages[0].step, 2);
  assert.equal(freshCourse.stages[0].useWeakDrill, false);
  assert.equal(freshCourse.stages[1].step, 3);
  assert.equal(freshCourse.stages[1].step3Mode, 'any');
  assert.equal(freshCourse.stages[2].step, 4);
  assert.equal(freshCourse.stages[2].step4Mode, 'trading');
  assert.ok(['bb-251', 'f-251', 'rhythm-bb'].includes(freshCourse.stages[2].progressionId));

  // Advanced stats with high accuracy & >= 20 attempts unlocks 'all4' stage 2
  const advStats = {
    '0_m7': { attempts: 12, correct: 12, totalReactionMs: 9000, reactionCount: 12 },
    '5_7': { attempts: 12, correct: 11, totalReactionMs: 10000, reactionCount: 11 },
  };
  const advCourse = buildDailyCourse(advStats, { keyPreset: 'jazz-standard', qualities: ['Maj7', 'm7', '7'] }, today);
  assert.equal(advCourse.stages[1].step3Mode, 'all4');
  assert.equal(advCourse.stages[1].count, 3);
  assert.ok(getBackingStyleMeta(advCourse.stages[2].style).name.length > 0);
});
