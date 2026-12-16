/**
 * Step 4: Jazz Chord Progressions (Concert Pitch)
 */

export const PROGRESSIONS = [
  {
    id: 'bb-251',
    name: 'B♭メジャー ii-V-I',
    shortName: 'B♭ ii-V-I',
    description: 'トランペットで一番吹きやすい定番進行（ド・レ・ファ中心）',
    defaultBpm: 68,
    bars: [
      { concertRootPc: 0, quality: 'm7', beats: 4 },    // Cm7
      { concertRootPc: 5, quality: '7', beats: 4 },     // F7
      { concertRootPc: 10, quality: 'Maj7', beats: 4 }, // B♭Maj7
      { concertRootPc: 10, quality: 'Maj7', beats: 4 }, // B♭Maj7
    ],
  },
  {
    id: 'f-251',
    name: 'Fメジャー ii-V-I',
    shortName: 'F ii-V-I',
    description: 'セッション頻出のFキー定番進行（Gm7 → C7 → FMaj7）',
    defaultBpm: 68,
    bars: [
      { concertRootPc: 7, quality: 'm7', beats: 4 },    // Gm7
      { concertRootPc: 0, quality: '7', beats: 4 },     // C7
      { concertRootPc: 5, quality: 'Maj7', beats: 4 },  // FMaj7
      { concertRootPc: 5, quality: 'Maj7', beats: 4 },  // FMaj7
    ],
  },
  {
    id: 'eb-251',
    name: 'E♭メジャー ii-V-I',
    shortName: 'E♭ ii-V-I',
    description: 'ジャズスタンダードで多いE♭キーのii-V-I',
    defaultBpm: 66,
    bars: [
      { concertRootPc: 5, quality: 'm7', beats: 4 },    // Fm7
      { concertRootPc: 10, quality: '7', beats: 4 },    // B♭7
      { concertRootPc: 3, quality: 'Maj7', beats: 4 },  // E♭Maj7
      { concertRootPc: 3, quality: 'Maj7', beats: 4 },  // E♭Maj7
    ],
  },
  {
    id: 'c-251',
    name: 'Cメジャー ii-V-I',
    shortName: 'C ii-V-I',
    description: '実音C（トランペットD）キーの定番ii-V-I（Dm7 → G7 → CMaj7）',
    defaultBpm: 68,
    bars: [
      { concertRootPc: 2, quality: 'm7', beats: 4 },    // Dm7
      { concertRootPc: 7, quality: '7', beats: 4 },     // G7
      { concertRootPc: 0, quality: 'Maj7', beats: 4 },  // CMaj7
      { concertRootPc: 0, quality: 'Maj7', beats: 4 },  // CMaj7
    ],
  },
  {
    id: 'autumn-leaves-8',
    name: '枯葉 Aセクション (8小節)',
    shortName: '枯葉 8小節',
    description: 'メジャーii-V-Iからマイナーii-V-i（Am7♭5 → D7 → Gm7）へ繋がる王道8小節',
    defaultBpm: 72,
    bars: [
      { concertRootPc: 0, quality: 'm7', beats: 4 },     // Cm7
      { concertRootPc: 5, quality: '7', beats: 4 },      // F7
      { concertRootPc: 10, quality: 'Maj7', beats: 4 },  // B♭Maj7
      { concertRootPc: 3, quality: 'Maj7', beats: 4 },   // E♭Maj7
      { concertRootPc: 9, quality: 'm7♭5', beats: 4 },   // Am7♭5
      { concertRootPc: 2, quality: '7', beats: 4 },      // D7
      { concertRootPc: 7, quality: 'm7', beats: 4 },     // Gm7
      { concertRootPc: 7, quality: 'm7', beats: 4 },     // Gm7
    ],
  },
  {
    id: 'rhythm-bb',
    name: 'B♭ 循環 (I–VI–ii–V)',
    shortName: 'B♭ 循環',
    description: 'スイング感を楽しむ王道4小節ターンアラウンド',
    defaultBpm: 76,
    bars: [
      { concertRootPc: 10, quality: 'Maj7', beats: 4 }, // B♭Maj7
      { concertRootPc: 7, quality: '7', beats: 4 },     // G7
      { concertRootPc: 0, quality: 'm7', beats: 4 },    // Cm7
      { concertRootPc: 5, quality: '7', beats: 4 },     // F7
    ],
  },
  {
    id: 'f-blues-12',
    name: 'F ジャズブルース (12小節)',
    shortName: 'Fブルース 12小節',
    description: 'セッション定番Fブルース12小節（VI7〜ii-Vターンアラウンド入り）',
    defaultBpm: 76,
    bars: [
      { concertRootPc: 5, quality: '7', beats: 4 },   // F7
      { concertRootPc: 10, quality: '7', beats: 4 },  // B♭7
      { concertRootPc: 5, quality: '7', beats: 4 },   // F7
      { concertRootPc: 5, quality: '7', beats: 4 },   // F7
      { concertRootPc: 10, quality: '7', beats: 4 },  // B♭7
      { concertRootPc: 10, quality: '7', beats: 4 },  // B♭7
      { concertRootPc: 5, quality: '7', beats: 4 },   // F7
      { concertRootPc: 2, quality: '7', beats: 4 },   // D7
      { concertRootPc: 7, quality: 'm7', beats: 4 },  // Gm7
      { concertRootPc: 0, quality: '7', beats: 4 },   // C7
      { concertRootPc: 5, quality: '7', beats: 4 },   // F7
      { concertRootPc: 0, quality: '7', beats: 4 },   // C7
    ],
  },
  {
    id: 'bb-blues-12',
    name: 'B♭ ジャズブルース (12小節)',
    shortName: 'B♭ブルース 12小節',
    description: '管楽器に最も親しみやすいB♭ブルース12小節フルコーラス',
    defaultBpm: 76,
    bars: [
      { concertRootPc: 10, quality: '7', beats: 4 },  // B♭7
      { concertRootPc: 3, quality: '7', beats: 4 },   // E♭7
      { concertRootPc: 10, quality: '7', beats: 4 },  // B♭7
      { concertRootPc: 10, quality: '7', beats: 4 },  // B♭7
      { concertRootPc: 3, quality: '7', beats: 4 },   // E♭7
      { concertRootPc: 3, quality: '7', beats: 4 },   // E♭7
      { concertRootPc: 10, quality: '7', beats: 4 },  // B♭7
      { concertRootPc: 7, quality: '7', beats: 4 },   // G7
      { concertRootPc: 0, quality: 'm7', beats: 4 },  // Cm7
      { concertRootPc: 5, quality: '7', beats: 4 },   // F7
      { concertRootPc: 10, quality: '7', beats: 4 },  // B♭7
      { concertRootPc: 5, quality: '7', beats: 4 },   // F7
    ],
  },
];

export function getProgressionById(id) {
  return PROGRESSIONS.find((p) => p.id === id) || PROGRESSIONS[0];
}
