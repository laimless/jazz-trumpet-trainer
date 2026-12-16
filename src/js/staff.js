/**
 * Compact B♭ Treble Staff SVG Renderer
 * Renders written B♭ trumpet pitches (C4..B5 across 2 registers) on a crisp 5-line treble staff.
 * Works identically in browser and Node tests (pure SVG string output).
 */

const DIATONIC_STEP_BY_LETTER = {
  C: 0,
  D: 1,
  E: 2,
  F: 3,
  G: 4,
  A: 5,
  B: 6,
};

const DEFAULT_WRITTEN_SPELLING = [
  'C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B',
];

/**
 * Staff geometry:
 * Top line (F5, step 10) = y 24
 * D5 (step 8) = y 32
 * B4 (step 6) = y 40
 * G4 (step 4) = y 48
 * Bottom line E4 (step 2) = y 56
 * C4 (step 0) = y 64 (1 ledger line below staff)
 * A5 (step 12) = y 16 (1 ledger line above staff)
 * B5 (step 13) = y 12 (ledger line at y 16)
 */
const STEP_SPACING = 4; // half-line step
const C4_Y = 64;
const A5_Y = 16;

function getStaffInfo(noteItem, defaultOctaveOffset = 0) {
  const spelling = noteItem.writtenSpelling || DEFAULT_WRITTEN_SPELLING[noteItem.writtenPc % 12];
  const letter = spelling[0];
  const acc = spelling.slice(1);
  const octaveOffset = Number(noteItem.octaveOffset ?? defaultOctaveOffset) === 1 ? 1 : 0;
  const step = (DIATONIC_STEP_BY_LETTER[letter] ?? 0) + octaveOffset * 7;
  const y = C4_Y - step * STEP_SPACING;
  return {
    writtenPc: noteItem.writtenPc,
    spelling,
    step,
    y,
    acc,
    needsLowerLedger: step === 0, // C4
    needsUpperLedger: step >= 12, // A5, B5
    isRoot: Boolean(noteItem.isRoot),
    isGuideTone: Boolean(noteItem.isGuideTone),
    isActive: Boolean(noteItem.isActive),
    label: noteItem.label || '',
  };
}

/**
 * Render an inline SVG showing a B♭ treble clef staff and the provided written notes.
 * @param {Array<{writtenPc: number, writtenSpelling?: string, octaveOffset?: number, isRoot?: boolean, isGuideTone?: boolean, isActive?: boolean, label?: string}>} notes
 * @param {{ emptyText?: string, octaveOffset?: number, highlightGuideTones?: boolean }} [options]
 * @returns {string}
 */
export function renderBbStaffSvg(notes = [], options = {}) {
  const width = 268;
  const height = 84;
  const lineStart = 12;
  const lineEnd = 256;
  const lineYs = [24, 32, 40, 48, 56];
  const octaveOffset = Number(options.octaveOffset) === 1 ? 1 : 0;
  const highlightGuideTones = Boolean(options.highlightGuideTones);

  const staffLines = lineYs
    .map(
      (y) =>
        `<line x1="${lineStart}" y1="${y}" x2="${lineEnd}" y2="${y}" stroke="rgba(226,232,240,0.34)" stroke-width="1.15" />`,
    )
    .join('');

  const octaveBadge = octaveOffset === 1 ? 'B♭譜面・高音' : 'B♭譜面';
  const clefMarkup = `
    <text x="15" y="55" font-size="38" font-family="serif" fill="rgba(241,245,249,0.82)">&#119070;</text>
    <text x="14" y="11" font-size="8.5" font-weight="700" font-family="system-ui, sans-serif" fill="rgba(148,163,184,0.88)">${octaveBadge}</text>
  `;

  if (!notes || notes.length === 0) {
    const emptyText = options.emptyText || '音を押すとB♭譜面が出ます';
    return `<svg class="bb-staff-svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%" role="img" aria-label="B♭トランペット五線譜">${staffLines}${clefMarkup}<text x="148" y="44" text-anchor="middle" font-size="11" font-family="system-ui, sans-serif" fill="rgba(148,163,184,0.72)">${emptyText}</text></svg>`;
  }

  const mapped = notes.map((n) => getStaffInfo(n, octaveOffset));
  const count = mapped.length;
  const areaStart = 66;
  const areaEnd = 238;
  const spacing = count === 1 ? 0 : (areaEnd - areaStart) / (count - 1);

  const noteElements = mapped
    .map((n, idx) => {
      const cx = count === 1 ? 148 : Math.round(areaStart + idx * spacing);
      let fill = '#34D399';
      if (n.isActive) {
        fill = '#38BDF8';
      } else if (n.isRoot) {
        fill = '#F5B942';
      } else if (highlightGuideTones && n.isGuideTone) {
        fill = '#38BDF8';
      }

      const stroke = n.isActive ? '#E0F2FE' : 'rgba(11,16,32,0.75)';
      const lowerLedger = n.needsLowerLedger
        ? `<line x1="${cx - 10}" y1="${C4_Y}" x2="${cx + 10}" y2="${C4_Y}" stroke="rgba(226,232,240,0.68)" stroke-width="1.3" />`
        : '';
      const upperLedger = n.needsUpperLedger
        ? `<line x1="${cx - 10}" y1="${A5_Y}" x2="${cx + 10}" y2="${A5_Y}" stroke="rgba(226,232,240,0.68)" stroke-width="1.3" />`
        : '';
      const accMarkup = n.acc
        ? `<text x="${cx - 12}" y="${n.y + 4}" text-anchor="middle" font-size="13" font-weight="700" font-family="system-ui, sans-serif" fill="${fill}">${n.acc}</text>`
        : '';
      const activeHalo = n.isActive
        ? `<circle cx="${cx}" cy="${n.y}" r="9.5" fill="rgba(56,189,248,0.24)" />`
        : highlightGuideTones && n.isGuideTone && !n.isRoot
          ? `<circle cx="${cx}" cy="${n.y}" r="8" fill="none" stroke="rgba(56,189,248,0.45)" stroke-width="1.1" />`
          : '';
      // Stem direction: B4 (step >= 6) goes down, lower notes go up
      const stemUp = n.step < 6;
      const stemX = stemUp ? cx + 5.2 : cx - 5.2;
      const stemY2 = stemUp ? n.y - 20 : n.y + 20;
      const stem = `<line x1="${stemX}" y1="${n.y}" x2="${stemX}" y2="${stemY2}" stroke="${fill}" stroke-width="1.5" stroke-linecap="round" />`;
      const noteHead = `<ellipse cx="${cx}" cy="${n.y}" rx="5.8" ry="4.2" transform="rotate(-18 ${cx} ${n.y})" fill="${fill}" stroke="${stroke}" stroke-width="1" />`;
      const label = n.label
        ? `<text x="${cx}" y="79" text-anchor="middle" font-size="9.5" font-weight="700" font-family="system-ui, sans-serif" fill="${fill}">${n.label}</text>`
        : '';

      return `${lowerLedger}${upperLedger}${activeHalo}${accMarkup}${stem}${noteHead}${label}`;
    })
    .join('');

  return `<svg class="bb-staff-svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%" role="img" aria-label="B♭トランペット五線譜">${staffLines}${clefMarkup}${noteElements}</svg>`;
}
