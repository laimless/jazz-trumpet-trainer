/**
 * Core Jazz Trumpet Music Theory Module
 *
 * Dual mental model:
 * - Chord symbols & harmonic progressions are in CONCERT PITCH (実音).
 * - Playable pads, solfege (ドレミ), fingerings, and B♭ staff are in WRITTEN B♭ TRUMPET PITCH.
 *   writtenPc = (concertPc + 2) % 12
 *   concertPc = (writtenPc + 10) % 12
 */

export const TRUMPET_NOTES = [
  {
    writtenPc: 0,
    concertPc: 10,
    solfege: 'ド',
    altSolfege: '',
    writtenLetter: 'C',
    concertName: 'B♭',
    fingering: '0',
    valves: [],
    midi: 58,
    isAccidental: false,
  },
  {
    writtenPc: 1,
    concertPc: 11,
    solfege: 'ド♯',
    altSolfege: 'レ♭',
    writtenLetter: 'C♯',
    concertName: 'B',
    fingering: '1-2-3',
    valves: [1, 2, 3],
    midi: 59,
    isAccidental: true,
  },
  {
    writtenPc: 2,
    concertPc: 0,
    solfege: 'レ',
    altSolfege: '',
    writtenLetter: 'D',
    concertName: 'C',
    fingering: '1-3',
    valves: [1, 3],
    midi: 60,
    isAccidental: false,
  },
  {
    writtenPc: 3,
    concertPc: 1,
    solfege: 'ミ♭',
    altSolfege: 'レ♯',
    writtenLetter: 'E♭',
    concertName: 'D♭',
    fingering: '2-3',
    valves: [2, 3],
    midi: 61,
    isAccidental: true,
  },
  {
    writtenPc: 4,
    concertPc: 2,
    solfege: 'ミ',
    altSolfege: '',
    writtenLetter: 'E',
    concertName: 'D',
    fingering: '1-2',
    valves: [1, 2],
    midi: 62,
    isAccidental: false,
  },
  {
    writtenPc: 5,
    concertPc: 3,
    solfege: 'ファ',
    altSolfege: '',
    writtenLetter: 'F',
    concertName: 'E♭',
    fingering: '1',
    valves: [1],
    midi: 63,
    isAccidental: false,
  },
  {
    writtenPc: 6,
    concertPc: 4,
    solfege: 'ファ♯',
    altSolfege: 'ソ♭',
    writtenLetter: 'F♯',
    concertName: 'E',
    fingering: '2',
    valves: [2],
    midi: 64,
    isAccidental: true,
  },
  {
    writtenPc: 7,
    concertPc: 5,
    solfege: 'ソ',
    altSolfege: '',
    writtenLetter: 'G',
    concertName: 'F',
    fingering: '0',
    valves: [],
    midi: 65,
    isAccidental: false,
  },
  {
    writtenPc: 8,
    concertPc: 6,
    solfege: 'ラ♭',
    altSolfege: 'ソ♯',
    writtenLetter: 'A♭',
    concertName: 'G♭',
    fingering: '2-3',
    valves: [2, 3],
    midi: 66,
    isAccidental: true,
  },
  {
    writtenPc: 9,
    concertPc: 7,
    solfege: 'ラ',
    altSolfege: '',
    writtenLetter: 'A',
    concertName: 'G',
    fingering: '1-2',
    valves: [1, 2],
    midi: 67,
    isAccidental: false,
  },
  {
    writtenPc: 10,
    concertPc: 8,
    solfege: 'シ♭',
    altSolfege: 'ラ♯',
    writtenLetter: 'B♭',
    concertName: 'A♭',
    fingering: '1',
    valves: [1],
    midi: 68,
    isAccidental: true,
  },
  {
    writtenPc: 11,
    concertPc: 9,
    solfege: 'シ',
    altSolfege: '',
    writtenLetter: 'B',
    concertName: 'A',
    fingering: '2',
    valves: [2],
    midi: 69,
    isAccidental: false,
  },
];

export const TRUMPET_NOTES_HIGH = [
  {
    writtenPc: 0,
    concertPc: 10,
    solfege: 'ド',
    altSolfege: '',
    writtenLetter: 'C',
    concertName: 'B♭',
    fingering: '0',
    valves: [],
    midi: 70,
    isAccidental: false,
  },
  {
    writtenPc: 1,
    concertPc: 11,
    solfege: 'ド♯',
    altSolfege: 'レ♭',
    writtenLetter: 'C♯',
    concertName: 'B',
    fingering: '1-2',
    valves: [1, 2],
    midi: 71,
    isAccidental: true,
  },
  {
    writtenPc: 2,
    concertPc: 0,
    solfege: 'レ',
    altSolfege: '',
    writtenLetter: 'D',
    concertName: 'C',
    fingering: '1',
    valves: [1],
    midi: 72,
    isAccidental: false,
  },
  {
    writtenPc: 3,
    concertPc: 1,
    solfege: 'ミ♭',
    altSolfege: 'レ♯',
    writtenLetter: 'E♭',
    concertName: 'D♭',
    fingering: '2',
    valves: [2],
    midi: 73,
    isAccidental: true,
  },
  {
    writtenPc: 4,
    concertPc: 2,
    solfege: 'ミ',
    altSolfege: '',
    writtenLetter: 'E',
    concertName: 'D',
    fingering: '0',
    valves: [],
    midi: 74,
    isAccidental: false,
  },
  {
    writtenPc: 5,
    concertPc: 3,
    solfege: 'ファ',
    altSolfege: '',
    writtenLetter: 'F',
    concertName: 'E♭',
    fingering: '1',
    valves: [1],
    midi: 75,
    isAccidental: false,
  },
  {
    writtenPc: 6,
    concertPc: 4,
    solfege: 'ファ♯',
    altSolfege: 'ソ♭',
    writtenLetter: 'F♯',
    concertName: 'E',
    fingering: '2',
    valves: [2],
    midi: 76,
    isAccidental: true,
  },
  {
    writtenPc: 7,
    concertPc: 5,
    solfege: 'ソ',
    altSolfege: '',
    writtenLetter: 'G',
    concertName: 'F',
    fingering: '0',
    valves: [],
    midi: 77,
    isAccidental: false,
  },
  {
    writtenPc: 8,
    concertPc: 6,
    solfege: 'ラ♭',
    altSolfege: 'ソ♯',
    writtenLetter: 'A♭',
    concertName: 'G♭',
    fingering: '2-3',
    valves: [2, 3],
    midi: 78,
    isAccidental: true,
  },
  {
    writtenPc: 9,
    concertPc: 7,
    solfege: 'ラ',
    altSolfege: '',
    writtenLetter: 'A',
    concertName: 'G',
    fingering: '1-2',
    valves: [1, 2],
    midi: 79,
    isAccidental: false,
  },
  {
    writtenPc: 10,
    concertPc: 8,
    solfege: 'シ♭',
    altSolfege: 'ラ♯',
    writtenLetter: 'B♭',
    concertName: 'A♭',
    fingering: '1',
    valves: [1],
    midi: 80,
    isAccidental: true,
  },
  {
    writtenPc: 11,
    concertPc: 9,
    solfege: 'シ',
    altSolfege: '',
    writtenLetter: 'B',
    concertName: 'A',
    fingering: '2',
    valves: [2],
    midi: 81,
    isAccidental: false,
  },
];

export function getTrumpetNotes(octaveOffset = 0) {
  return Number(octaveOffset) === 1 ? TRUMPET_NOTES_HIGH : TRUMPET_NOTES;
}

export function getTrumpetNote(writtenPc, octaveOffset = 0) {
  const norm = ((writtenPc % 12) + 12) % 12;
  return getTrumpetNotes(octaveOffset)[norm];
}

export const CONCERT_ROOT_NAMES = [
  'C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B',
];

export const CHORD_QUALITIES = {
  Maj7: {
    key: 'Maj7',
    suffix: 'Maj7',
    label: 'メジャーセブンス',
    vibe: '明るくおしゃれな響き',
    intervals: [0, 4, 7, 11],
    degrees: ['R', '3rd', '5th', '7th'],
    degreeShort: ['R', '3', '5', '7'],
  },
  m7: {
    key: 'm7',
    suffix: 'm7',
    label: 'マイナーセブンス',
    vibe: 'クールで落ち着いた響き',
    intervals: [0, 3, 7, 10],
    degrees: ['R', '♭3rd', '5th', '♭7th'],
    degreeShort: ['R', '♭3', '5', '♭7'],
  },
  7: {
    key: '7',
    suffix: '7',
    label: 'ドミナントセブンス',
    vibe: '次に進みたくなるブルージーな響き',
    intervals: [0, 4, 7, 10],
    degrees: ['R', '3rd', '5th', '♭7th'],
    degreeShort: ['R', '3', '5', '♭7'],
  },
  'm7♭5': {
    key: 'm7♭5',
    suffix: 'm7♭5',
    label: 'ハーフディミニッシュ',
    vibe: 'マイナーii-Vで光る切ない緊張感',
    intervals: [0, 3, 6, 10],
    degrees: ['R', '♭3rd', '♭5th', '♭7th'],
    degreeShort: ['R', '♭3', '♭5', '♭7'],
  },
};

export const KEY_PRESETS = {
  'ultra-basic': {
    id: 'ultra-basic',
    name: '超入門 B♭・F',
    description: '実音B♭とFのii-V-I（まずはこの6コードから）',
    explicitChords: [
      { concertRootPc: 0, quality: 'm7' },   // Cm7
      { concertRootPc: 5, quality: '7' },    // F7
      { concertRootPc: 10, quality: 'Maj7' }, // B♭Maj7
      { concertRootPc: 7, quality: 'm7' },   // Gm7
      { concertRootPc: 0, quality: '7' },    // C7
      { concertRootPc: 5, quality: 'Maj7' }, // FMaj7
    ],
  },
  'jazz-standard': {
    id: 'jazz-standard',
    name: 'ジャズ定番 B♭・F・E♭・C',
    description: 'ジャズセッションで頻出の7ルート × 選択中のコード種類',
    concertRoots: [10, 5, 3, 0, 7, 2, 9], // B♭, F, E♭, C, G, D, A
  },
  'all-12': {
    id: 'all-12',
    name: '全12キー',
    description: '全12音ルート × 選択中のコード種類',
    concertRoots: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  },
};

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_BASE_PC = [0, 2, 4, 5, 7, 9, 11];
const AVOID_SPELLINGS = new Set(['C♭', 'F♭', 'E♯', 'B♯']);

const DEFAULT_FLAT_SPELLINGS = [
  'C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B',
];

const DEFAULT_SHARP_SPELLINGS = [
  'C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B',
];

/**
 * Convert Concert pitch class (0=C .. 11=B) to Written B♭ Trumpet pitch class (0=C .. 11=B).
 * @param {number} concertPc
 * @returns {number}
 */
export function concertToWrittenPc(concertPc) {
  return ((concertPc % 12) + 12 + 2) % 12;
}

/**
 * Convert Written B♭ Trumpet pitch class (0=C .. 11=B) to Concert pitch class.
 * @param {number} writtenPc
 * @returns {number}
 */
export function writtenToConcertPc(writtenPc) {
  return ((writtenPc % 12) + 12 + 10) % 12;
}

/**
 * Choose clean root letter index & accidental preference for spelling chord tones.
 * Avoids awkward enharmonics like C♭/F♭/E♯/B♯ and double accidentals.
 */
function pickRootLetterConfig(rootPc, quality, preferSharpHint = false) {
  const isMinorFamily = quality === 'm7' || quality === 'm7♭5';
  switch (rootPc) {
    case 0: return { letterIdx: 0, sharpBias: false }; // C
    case 1:
      return isMinorFamily
        ? { letterIdx: 0, sharpBias: true }   // C♯m7, C♯m7♭5
        : { letterIdx: 1, sharpBias: false }; // D♭Maj7, D♭7
    case 2: return { letterIdx: 1, sharpBias: true };  // D
    case 3: return { letterIdx: 2, sharpBias: false }; // E♭
    case 4: return { letterIdx: 2, sharpBias: true };  // E
    case 5: return { letterIdx: 3, sharpBias: false }; // F
    case 6:
      if (quality === 'Maj7') return { letterIdx: 4, sharpBias: false }; // G♭Maj7
      return preferSharpHint
        ? { letterIdx: 3, sharpBias: true }   // F♯m7 / F♯7 / F♯m7♭5
        : { letterIdx: 3, sharpBias: true };
    case 7: return { letterIdx: 4, sharpBias: !isMinorFamily }; // G
    case 8:
      return isMinorFamily
        ? { letterIdx: 4, sharpBias: true }   // G♯m7, G♯m7♭5
        : { letterIdx: 5, sharpBias: false }; // A♭Maj7, A♭7
    case 9: return { letterIdx: 5, sharpBias: true };  // A
    case 10: return { letterIdx: 6, sharpBias: false }; // B♭
    case 11: return { letterIdx: 6, sharpBias: true };  // B
    default: return { letterIdx: 0, sharpBias: false };
  }
}

/**
 * Spell a pitch class cleanly given a target diatonic letter index, falling back to
 * standard single-accidental spellings when double accidentals or C♭/F♭/E♯/B♯ would occur.
 */
function spellPitchWithLetter(pc, targetLetterIdx, sharpBias) {
  const normPc = ((pc % 12) + 12) % 12;
  const basePc = LETTER_BASE_PC[targetLetterIdx];
  let diff = normPc - basePc;
  if (diff > 6) diff -= 12;
  if (diff < -6) diff += 12;

  if (diff >= -1 && diff <= 1) {
    const acc = diff === 1 ? '♯' : diff === -1 ? '♭' : '';
    const candidate = `${LETTERS[targetLetterIdx]}${acc}`;
    if (!AVOID_SPELLINGS.has(candidate)) {
      return candidate;
    }
  }
  return sharpBias ? DEFAULT_SHARP_SPELLINGS[normPc] : DEFAULT_FLAT_SPELLINGS[normPc];
}

const SOLFEGE_BY_LETTER = {
  C: 'ド',
  D: 'レ',
  E: 'ミ',
  F: 'ファ',
  G: 'ソ',
  A: 'ラ',
  B: 'シ',
};

function spellingToSolfege(spelling) {
  const letter = spelling[0];
  const acc = spelling.slice(1);
  return `${SOLFEGE_BY_LETTER[letter] || ''}${acc}`;
}

/**
 * Build full chord analysis object for a Concert Root + Quality.
 * @param {number} concertRootPc
 * @param {'Maj7'|'m7'|'7'|'m7♭5'} quality
 * @param {number} [octaveOffset]
 */
export function getChordInfo(concertRootPc, quality, octaveOffset = 0) {
  const normConcertRoot = ((concertRootPc % 12) + 12) % 12;
  const qInfo = CHORD_QUALITIES[quality];
  if (!qInfo) {
    throw new Error(`Unsupported chord quality: ${quality}`);
  }

  const normOctave = Number(octaveOffset) === 1 ? 1 : 0;
  const rootName = CONCERT_ROOT_NAMES[normConcertRoot];
  const symbol = `${rootName}${qInfo.suffix}`;
  const writtenRootPc = concertToWrittenPc(normConcertRoot);

  const writtenRootConfig = pickRootLetterConfig(writtenRootPc, quality, true);
  const concertRootConfig = pickRootLetterConfig(normConcertRoot, quality, false);

  const writtenRootMidi = getTrumpetNote(writtenRootPc, normOctave).midi;

  const tones = qInfo.intervals.map((interval, idx) => {
    const concertPc = (normConcertRoot + interval) % 12;
    const writtenPc = concertToWrittenPc(concertPc);
    const note = getTrumpetNote(writtenPc, normOctave);

    const writtenLetterIdx = (writtenRootConfig.letterIdx + idx * 2) % 7;
    const concertLetterIdx = (concertRootConfig.letterIdx + idx * 2) % 7;

    const writtenSpelling = spellPitchWithLetter(
      writtenPc,
      writtenLetterIdx,
      writtenRootConfig.sharpBias,
    );
    const concertSpelling = spellPitchWithLetter(
      concertPc,
      concertLetterIdx,
      concertRootConfig.sharpBias,
    );

    // Ascending midi from root for clean arpeggio playback
    const arpMidi = writtenRootMidi + interval;

    return {
      concertPc,
      writtenPc,
      interval,
      degree: qInfo.degrees[idx],
      degreeShort: qInfo.degreeShort[idx],
      isRoot: idx === 0,
      isGuideTone: idx === 1 || idx === 3,
      writtenSpelling,
      concertSpelling,
      solfege: spellingToSolfege(writtenSpelling),
      padSolfege: note.solfege,
      fingering: note.fingering,
      valves: note.valves,
      midi: note.midi,
      arpMidi,
    };
  });

  return {
    id: `${normConcertRoot}_${quality}`,
    symbol,
    concertRootName: rootName,
    concertRootPc: normConcertRoot,
    writtenRootPc,
    quality,
    qualityLabel: qInfo.label,
    qualityVibe: qInfo.vibe,
    octaveOffset: normOctave,
    tones,
  };
}

/**
 * Return list of chord descriptors `{ concertRootPc, quality, id, symbol, ... }`
 * for the selected key preset and quality filters.
 */
export function getChordPool(
  presetId = 'jazz-standard',
  enabledQualities = ['Maj7', 'm7', '7'],
  octaveOffset = 0,
) {
  const preset = KEY_PRESETS[presetId] || KEY_PRESETS['jazz-standard'];
  const qualitySet = new Set(
    Array.isArray(enabledQualities) && enabledQualities.length > 0
      ? enabledQualities
      : ['Maj7', 'm7', '7'],
  );

  if (preset.explicitChords) {
    const filtered = preset.explicitChords
      .filter((item) => qualitySet.has(item.quality))
      .map((item) => getChordInfo(item.concertRootPc, item.quality, octaveOffset));
    if (filtered.length > 0) return filtered;
    // If user unchecked all qualities matching explicitChords, fall back gracefully
    return preset.explicitChords.map((item) =>
      getChordInfo(item.concertRootPc, item.quality, octaveOffset),
    );
  }

  const orderedQualities = ['Maj7', 'm7', '7', 'm7♭5'].filter((q) => qualitySet.has(q));
  const pool = [];
  for (const rootPc of preset.concertRoots) {
    for (const q of orderedQualities) {
      pool.push(getChordInfo(rootPc, q, octaveOffset));
    }
  }
  return pool;
}

/**
 * Evaluate a tapped written B♭ trumpet pitch against a chord.
 */
export function evaluateNoteOnChord(writtenPc, chordInfo, octaveOffset = 0) {
  const normWritten = ((writtenPc % 12) + 12) % 12;
  const note = getTrumpetNote(normWritten, octaveOffset);
  const matchedTone = chordInfo.tones.find((t) => t.writtenPc === normWritten) || null;
  return {
    isChordTone: Boolean(matchedTone),
    isRoot: Boolean(matchedTone && matchedTone.isRoot),
    isGuideTone: Boolean(matchedTone && matchedTone.isGuideTone),
    tone: matchedTone,
    note,
  };
}

/**
 * Pick a random chord from pool, avoiding immediate repeat and gently prioritizing
 * chords with lower accuracy in user stats.
 */
export function getWeightedRandomChord(pool, stats = {}, lastChordId = null) {
  if (!pool || pool.length === 0) return null;
  if (pool.length === 1) return pool[0];

  const candidates = pool.filter((c) => c.id !== lastChordId);
  const effectivePool = candidates.length > 0 ? candidates : pool;

  const weights = effectivePool.map((chord) => {
    const entry = stats[chord.id];
    if (!entry || entry.attempts === 0) return 1.4; // gently surface unpracticed chords
    const acc = entry.correct / entry.attempts;
    // Lower accuracy -> higher weight (1.0 to 3.0)
    return 1 + (1 - acc) * 2;
  });

  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  let r = Math.random() * totalWeight;
  for (let i = 0; i < effectivePool.length; i++) {
    r -= weights[i];
    if (r <= 0) return effectivePool[i];
  }
  return effectivePool[effectivePool.length - 1];
}

function signedSemitoneDiff(fromPc, toPc) {
  let d = (((toPc - fromPc) % 12) + 12) % 12;
  if (d > 6) d -= 12;
  return d;
}

function describeVoiceMotion(delta) {
  if (delta === 0) {
    return { motionType: 'common', motionLabel: '共通キープ' };
  }
  if (delta === -1) {
    return { motionType: 'half-step', motionLabel: '半音下降' };
  }
  if (delta === 1) {
    return { motionType: 'half-step', motionLabel: '半音上昇' };
  }
  if (Math.abs(delta) === 2) {
    return { motionType: 'whole-step', motionLabel: '全音移動' };
  }
  return { motionType: 'leap', motionLabel: '跳躍' };
}

/**
 * Compute optimal jazz voice-leading connections between the 3rd/7th guide tones
 * of `currentChord` and `nextChord`.
 */
export function getGuideToneConnections(currentChord, nextChord) {
  if (!currentChord || !nextChord || !currentChord.tones || !nextChord.tones) {
    return { pairs: [], currentGuidePcs: [], nextTargetPcs: [] };
  }

  const cur3 = currentChord.tones[1];
  const cur7 = currentChord.tones[3];
  const nxt3 = nextChord.tones[1];
  const nxt7 = nextChord.tones[3];

  // Crossing pairing (7th -> 3rd, 3rd -> 7th) vs Parallel pairing (3rd -> 3rd, 7th -> 7th)
  const crossingPairs = [
    { fromTone: cur7, toTone: nxt3, delta: signedSemitoneDiff(cur7.writtenPc, nxt3.writtenPc) },
    { fromTone: cur3, toTone: nxt7, delta: signedSemitoneDiff(cur3.writtenPc, nxt7.writtenPc) },
  ];
  const parallelPairs = [
    { fromTone: cur3, toTone: nxt3, delta: signedSemitoneDiff(cur3.writtenPc, nxt3.writtenPc) },
    { fromTone: cur7, toTone: nxt7, delta: signedSemitoneDiff(cur7.writtenPc, nxt7.writtenPc) },
  ];

  const crossingCost = Math.abs(crossingPairs[0].delta) + Math.abs(crossingPairs[1].delta);
  const parallelCost = Math.abs(parallelPairs[0].delta) + Math.abs(parallelPairs[1].delta);

  // Break ties in favor of classic crossing voice leading (7th -> 3rd)
  const chosen = crossingCost <= parallelCost ? crossingPairs : parallelPairs;

  const pairs = chosen.map((p) => {
    const { motionType, motionLabel } = describeVoiceMotion(p.delta);
    return {
      fromTone: p.fromTone,
      toTone: p.toTone,
      semitoneDelta: p.delta,
      motionType,
      motionLabel,
    };
  });

  return {
    pairs,
    currentGuidePcs: [cur3.writtenPc, cur7.writtenPc],
    nextTargetPcs: [nxt3.writtenPc, nxt7.writtenPc],
  };
}

/**
 * Build a prioritized list of weak chords from user practice stats for intensive drill.
 * @param {Record<string, any>} stats
 * @param {Array<ReturnType<typeof getChordInfo>>} activePool
 * @param {{ maxCount?: number, accuracyThreshold?: number, includeAllPracticed?: boolean, octaveOffset?: number }} [options]
 */
export function getWeakChordPool(stats = {}, activePool = [], options = {}) {
  const {
    maxCount = 6,
    accuracyThreshold = 85,
    includeAllPracticed = true,
    octaveOffset = 0,
  } = options;

  const activeById = new Map((activePool || []).map((c) => [c.id, c]));
  const inPoolCandidates = [];
  const otherCandidates = [];

  for (const [chordId, entry] of Object.entries(stats || {})) {
    if (!entry || !entry.attempts || entry.attempts < 1) continue;
    const accuracy = (entry.correct / entry.attempts) * 100;
    const avgMs = entry.reactionCount > 0 ? entry.totalReactionMs / entry.reactionCount : 0;
    const isWeak = accuracy < accuracyThreshold || avgMs >= 2600 || entry.correct < entry.attempts;
    if (!isWeak) continue;

    let chordInfo = activeById.get(chordId);
    if (!chordInfo) {
      if (!includeAllPracticed) continue;
      const [rootStr, quality] = chordId.split('_');
      const rootPc = Number(rootStr);
      if (!Number.isFinite(rootPc) || !CHORD_QUALITIES[quality]) continue;
      chordInfo = getChordInfo(rootPc, quality, octaveOffset);
    }

    const item = {
      chordInfo,
      accuracy,
      avgMs,
      attempts: entry.attempts,
    };

    if (activeById.has(chordId)) {
      inPoolCandidates.push(item);
    } else {
      otherCandidates.push(item);
    }
  }

  const sortWeak = (a, b) => {
    if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
    if (b.avgMs !== a.avgMs) return b.avgMs - a.avgMs;
    return b.attempts - a.attempts;
  };

  inPoolCandidates.sort(sortWeak);
  otherCandidates.sort(sortWeak);

  const combined =
    inPoolCandidates.length >= 2 || !includeAllPracticed
      ? inPoolCandidates
      : [...inPoolCandidates, ...otherCandidates];

  return combined.slice(0, maxCount).map((item) => item.chordInfo);
}
