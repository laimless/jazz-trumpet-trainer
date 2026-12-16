/**
 * Classic Jazz Licks Library & 2-Bar Call & Response (Trading 2s) Helper
 *
 * All lick note offsets are expressed in concert semitones relative to a
 * progression's reference key root, then transposed and normalized into the
 * playable B♭ trumpet 2-octave range (MIDI 58..81, C4..B5).
 */

import { concertToWrittenPc, getTrumpetNote, getChordInfo } from './theory.js';

const MAJOR_251_IDS = new Set(['bb-251', 'f-251', 'eb-251', 'c-251']);
const BLUES_12_IDS = new Set(['f-blues-12', 'bb-blues-12']);

const MAJOR_251_LICKS = [
  {
    id: '251-guide-line',
    name: 'ガイドトーン王道 (3-5-♭7→3)',
    tip: 'iiの♭3→5→♭7からVの3度へ半音解決し、Iの3度へ綺麗に着地する定番ライン',
    bars: [
      // Bar 0: ii m7
      [
        { beat: 0, durBeats: 0.9, semitone: 5, tag: 'ii ♭3' },
        { beat: 1, durBeats: 0.9, semitone: 9, tag: 'ii 5th' },
        { beat: 2, durBeats: 0.9, semitone: 12, tag: 'ii ♭7' },
        { beat: 3, durBeats: 0.9, semitone: 14, tag: 'ii R' },
      ],
      // Bar 1: V 7
      [
        { beat: 0, durBeats: 1.35, semitone: 11, tag: 'V 3rd' },
        { beat: 1.5, durBeats: 0.9, semitone: 7, tag: 'V R' },
        { beat: 2.5, durBeats: 0.85, semitone: 5, tag: 'V ♭7' },
        { beat: 3.5, durBeats: 0.45, semitone: 2, tag: 'V 5th' },
      ],
      // Bar 2: I Maj7
      [
        { beat: 0, durBeats: 1.35, semitone: 4, tag: 'I 3rd' },
        { beat: 1.5, durBeats: 0.9, semitone: 7, tag: 'I 5th' },
        { beat: 2.5, durBeats: 0.9, semitone: 11, tag: 'I 7th' },
        { beat: 3.5, durBeats: 0.45, semitone: 14, tag: 'I 9th' },
      ],
      // Bar 3: I Maj7
      [
        { beat: 0, durBeats: 1.8, semitone: 12, tag: 'I Root' },
      ],
    ],
  },
  {
    id: '251-enclosure',
    name: 'ビバップ囲い込みフレーズ',
    tip: 'ターゲット（3度）の上下から挟み込んで着地するジャズらしいビバップ語法',
    bars: [
      // Bar 0: ii m7
      [
        { beat: 0, durBeats: 0.45, semitone: 2, tag: 'ii R' },
        { beat: 0.5, durBeats: 0.45, semitone: 5, tag: 'ii ♭3' },
        { beat: 1, durBeats: 0.45, semitone: 9, tag: 'ii 5th' },
        { beat: 1.5, durBeats: 0.9, semitone: 12, tag: 'ii ♭7' },
        { beat: 2.5, durBeats: 0.45, semitone: 12, tag: '囲い上' },
        { beat: 3, durBeats: 0.45, semitone: 10, tag: '半音下' },
        { beat: 3.5, durBeats: 0.45, semitone: 12, tag: '囲い上' },
      ],
      // Bar 1: V 7
      [
        { beat: 0, durBeats: 0.9, semitone: 11, tag: 'V 3rd' },
        { beat: 1, durBeats: 0.45, semitone: 7, tag: 'V R' },
        { beat: 1.5, durBeats: 0.9, semitone: 5, tag: 'V ♭7' },
        { beat: 2.5, durBeats: 0.45, semitone: 5, tag: '囲い上' },
        { beat: 3, durBeats: 0.45, semitone: 3, tag: '半音下' },
        { beat: 3.5, durBeats: 0.45, semitone: 5, tag: '囲い上' },
      ],
      // Bar 2: I Maj7
      [
        { beat: 0, durBeats: 0.9, semitone: 4, tag: 'I 3rd' },
        { beat: 1, durBeats: 0.45, semitone: 7, tag: 'I 5th' },
        { beat: 1.5, durBeats: 0.45, semitone: 9, tag: 'I 6th' },
        { beat: 2, durBeats: 0.9, semitone: 11, tag: 'I 7th' },
        { beat: 3, durBeats: 0.85, semitone: 14, tag: 'I 9th' },
      ],
      // Bar 3: I Maj7
      [
        { beat: 0, durBeats: 1.8, semitone: 12, tag: 'I Root' },
      ],
    ],
  },
  {
    id: '251-bluesy-sync',
    name: '裏拍スイング・モチーフ',
    tip: '裏拍（表と裏のズレ）から歌い出し、ブルーノートを少し混ぜて跳ねるリズムを作る',
    bars: [
      // Bar 0: ii m7
      [
        { beat: 0.5, durBeats: 0.85, semitone: 5, tag: 'ii ♭3' },
        { beat: 1.5, durBeats: 0.45, semitone: 7, tag: '経過音' },
        { beat: 2, durBeats: 0.9, semitone: 9, tag: 'ii 5th' },
        { beat: 3.5, durBeats: 0.85, semitone: 12, tag: 'ii ♭7' },
      ],
      // Bar 1: V 7
      [
        { beat: 0.5, durBeats: 0.85, semitone: 11, tag: 'V 3rd' },
        { beat: 1.5, durBeats: 0.85, semitone: 5, tag: 'V ♭7' },
        { beat: 2.5, durBeats: 0.45, semitone: 2, tag: 'V 5th' },
        { beat: 3.5, durBeats: 0.45, semitone: 3, tag: 'ブルー' },
      ],
      // Bar 2: I Maj7
      [
        { beat: 0, durBeats: 1.35, semitone: 4, tag: 'I 3rd' },
        { beat: 1.5, durBeats: 0.85, semitone: 7, tag: 'I 5th' },
        { beat: 2.5, durBeats: 0.85, semitone: 9, tag: 'I 6th' },
        { beat: 3.5, durBeats: 0.85, semitone: 12, tag: 'I Root' },
      ],
      // Bar 3: I Maj7
      [
        { beat: 1, durBeats: 0.8, semitone: 11, tag: 'I 7th' },
        { beat: 2, durBeats: 1.6, semitone: 12, tag: 'I Root' },
      ],
    ],
  },
];

const AUTUMN_LEAVES_LICKS = [
  {
    id: 'al-guide-cascade',
    name: '枯葉 ガイドトーン下降 8小節',
    tip: '1-2小節の定番フレーズを、後半のマイナーii-V（Am7♭5→D7→Gm7）にもそのまま繋ぐ練習',
    bars: [
      // Bar 0: Cm7 (2, 5, 9, 0)
      [
        { beat: 0, durBeats: 0.9, semitone: 5, tag: 'Cm ♭3' },
        { beat: 1, durBeats: 0.9, semitone: 9, tag: 'Cm 5th' },
        { beat: 2, durBeats: 0.9, semitone: 12, tag: 'Cm ♭7' },
        { beat: 3, durBeats: 0.9, semitone: 14, tag: 'Cm R' },
      ],
      // Bar 1: F7 (7, 11, 2, 5)
      [
        { beat: 0, durBeats: 1.35, semitone: 11, tag: 'F7 3rd' },
        { beat: 1.5, durBeats: 0.9, semitone: 7, tag: 'F7 R' },
        { beat: 2.5, durBeats: 0.85, semitone: 5, tag: 'F7 ♭7' },
        { beat: 3.5, durBeats: 0.45, semitone: 2, tag: 'F7 5th' },
      ],
      // Bar 2: B♭Maj7 (0, 4, 7, 11)
      [
        { beat: 0, durBeats: 1.35, semitone: 4, tag: 'B♭ 3rd' },
        { beat: 1.5, durBeats: 0.9, semitone: 7, tag: 'B♭ 5th' },
        { beat: 2.5, durBeats: 0.9, semitone: 11, tag: 'B♭ 7th' },
        { beat: 3.5, durBeats: 0.45, semitone: 12, tag: 'B♭ R' },
      ],
      // Bar 3: E♭Maj7 (5, 9, 0, 4)
      [
        { beat: 0, durBeats: 1.35, semitone: 9, tag: 'E♭ 3rd' },
        { beat: 1.5, durBeats: 0.9, semitone: 5, tag: 'E♭ R' },
        { beat: 2.5, durBeats: 0.9, semitone: 4, tag: 'E♭ 7th' },
        { beat: 3.5, durBeats: 0.45, semitone: 2, tag: 'Am ♭3' },
      ],
      // Bar 4: Am7♭5 (11, 2, 5, 9)
      [
        { beat: 0, durBeats: 0.9, semitone: 2, tag: 'Am ♭3' },
        { beat: 1, durBeats: 0.9, semitone: 5, tag: 'Am ♭5' },
        { beat: 2, durBeats: 0.9, semitone: 9, tag: 'Am ♭7' },
        { beat: 3, durBeats: 0.9, semitone: 11, tag: 'Am R' },
      ],
      // Bar 5: D7 (4, 8, 11, 2)
      [
        { beat: 0, durBeats: 1.35, semitone: 8, tag: 'D7 3rd' },
        { beat: 1.5, durBeats: 0.9, semitone: 4, tag: 'D7 R' },
        { beat: 2.5, durBeats: 0.85, semitone: 2, tag: 'D7 ♭7' },
        { beat: 3.5, durBeats: 0.45, semitone: 1, tag: '半音上' },
      ],
      // Bar 6: Gm7 (9, 0, 4, 7)
      [
        { beat: 0, durBeats: 1.35, semitone: 0, tag: 'Gm ♭3' },
        { beat: 1.5, durBeats: 0.9, semitone: 4, tag: 'Gm 5th' },
        { beat: 2.5, durBeats: 0.9, semitone: 7, tag: 'Gm ♭7' },
        { beat: 3.5, durBeats: 0.45, semitone: 9, tag: 'Gm R' },
      ],
      // Bar 7: Gm7
      [
        { beat: 0, durBeats: 1.8, semitone: 9, tag: 'Gm Root' },
      ],
    ],
  },
  {
    id: 'al-swing-motif',
    name: '枯葉 モチーフ展開 8小節',
    tip: '「3拍＋裏拍」の同じリズム型をコードに合わせてズラす、枯葉ならではの歌い方',
    bars: [
      // Bar 0: Cm7
      [
        { beat: 0.5, durBeats: 0.45, semitone: 9, tag: 'Cm 5th' },
        { beat: 1, durBeats: 0.9, semitone: 12, tag: 'Cm ♭7' },
        { beat: 2, durBeats: 0.9, semitone: 14, tag: 'Cm R' },
        { beat: 3, durBeats: 0.9, semitone: 5, tag: 'Cm ♭3' },
      ],
      // Bar 1: F7
      [
        { beat: 0, durBeats: 1.4, semitone: 4, tag: 'F7 13' },
        { beat: 1.5, durBeats: 1.8, semitone: 11, tag: 'F7 3rd' },
      ],
      // Bar 2: B♭Maj7
      [
        { beat: 0.5, durBeats: 0.45, semitone: 7, tag: 'B♭ 5th' },
        { beat: 1, durBeats: 0.9, semitone: 11, tag: 'B♭ 7th' },
        { beat: 2, durBeats: 0.9, semitone: 12, tag: 'B♭ R' },
        { beat: 3, durBeats: 0.9, semitone: 4, tag: 'B♭ 3rd' },
      ],
      // Bar 3: E♭Maj7
      [
        { beat: 0, durBeats: 1.4, semitone: 2, tag: 'E♭ 9th' },
        { beat: 1.5, durBeats: 1.8, semitone: 9, tag: 'E♭ 3rd' },
      ],
      // Bar 4: Am7♭5
      [
        { beat: 0.5, durBeats: 0.45, semitone: 5, tag: 'Am ♭5' },
        { beat: 1, durBeats: 0.9, semitone: 9, tag: 'Am ♭7' },
        { beat: 2, durBeats: 0.9, semitone: 11, tag: 'Am R' },
        { beat: 3, durBeats: 0.9, semitone: 2, tag: 'Am ♭3' },
      ],
      // Bar 5: D7
      [
        { beat: 0, durBeats: 0.9, semitone: 0, tag: 'D7 ♭7' },
        { beat: 1, durBeats: 0.9, semitone: 8, tag: 'D7 3rd' },
        { beat: 2.5, durBeats: 0.85, semitone: 11, tag: 'D7 5th' },
        { beat: 3.5, durBeats: 0.45, semitone: 8, tag: 'D7 3rd' },
      ],
      // Bar 6: Gm7
      [
        { beat: 0, durBeats: 1.35, semitone: 7, tag: 'Gm ♭7' },
        { beat: 1.5, durBeats: 0.9, semitone: 4, tag: 'Gm 5th' },
        { beat: 2.5, durBeats: 0.9, semitone: 0, tag: 'Gm ♭3' },
        { beat: 3.5, durBeats: 0.45, semitone: 7, tag: 'Gm ♭7' },
      ],
      // Bar 7: Gm7
      [
        { beat: 0, durBeats: 1.8, semitone: 9, tag: 'Gm Root' },
      ],
    ],
  },
];

const RHYTHM_BB_LICKS = [
  {
    id: 'rhythm-bebop',
    name: '循環 ビバップ王道',
    tip: 'I→VI7→ii→V の4小節を滑らかなガイドトーンと半音経過で駆け抜ける循環フレーズ',
    bars: [
      // Bar 0: B♭Maj7 (0, 4, 7, 11)
      [
        { beat: 0, durBeats: 0.45, semitone: 0, tag: 'I R' },
        { beat: 0.5, durBeats: 0.45, semitone: 4, tag: 'I 3rd' },
        { beat: 1, durBeats: 0.45, semitone: 7, tag: 'I 5th' },
        { beat: 1.5, durBeats: 0.9, semitone: 11, tag: 'I 7th' },
        { beat: 2.5, durBeats: 0.9, semitone: 9, tag: 'I 6th' },
        { beat: 3.5, durBeats: 0.45, semitone: 7, tag: 'I 5th' },
      ],
      // Bar 1: G7 (9, 1, 4, 7)
      [
        { beat: 0, durBeats: 0.9, semitone: 1, tag: 'G7 3rd' },
        { beat: 1, durBeats: 0.9, semitone: 4, tag: 'G7 5th' },
        { beat: 2, durBeats: 0.9, semitone: 7, tag: 'G7 ♭7' },
        { beat: 3, durBeats: 0.9, semitone: 9, tag: 'G7 R' },
      ],
      // Bar 2: Cm7 (2, 5, 9, 0)
      [
        { beat: 0, durBeats: 0.9, semitone: 5, tag: 'Cm ♭3' },
        { beat: 1, durBeats: 0.9, semitone: 9, tag: 'Cm 5th' },
        { beat: 2, durBeats: 0.9, semitone: 12, tag: 'Cm ♭7' },
        { beat: 3, durBeats: 0.9, semitone: 14, tag: 'Cm R' },
      ],
      // Bar 3: F7 (7, 11, 2, 5)
      [
        { beat: 0, durBeats: 1.35, semitone: 11, tag: 'F7 3rd' },
        { beat: 1.5, durBeats: 0.9, semitone: 7, tag: 'F7 R' },
        { beat: 2.5, durBeats: 0.9, semitone: 5, tag: 'F7 ♭7' },
        { beat: 3.5, durBeats: 0.45, semitone: 4, tag: 'I 3rdへ' },
      ],
    ],
  },
  {
    id: 'rhythm-riff',
    name: '循環 シンコペーション',
    tip: '軽快なオモテ裏の跳ね感で歌う循環モチーフ。2小節ごとのコール＆レスポンスにも最適',
    bars: [
      // Bar 0: B♭Maj7
      [
        { beat: 0.5, durBeats: 0.85, semitone: 7, tag: 'I 5th' },
        { beat: 1.5, durBeats: 0.45, semitone: 9, tag: 'I 6th' },
        { beat: 2, durBeats: 0.9, semitone: 12, tag: 'I R' },
        { beat: 3.5, durBeats: 0.85, semitone: 9, tag: 'G7 R' },
      ],
      // Bar 1: G7
      [
        { beat: 0.5, durBeats: 0.85, semitone: 7, tag: 'G7 ♭7' },
        { beat: 1.5, durBeats: 0.9, semitone: 4, tag: 'G7 5th' },
        { beat: 2.5, durBeats: 0.9, semitone: 1, tag: 'G7 3rd' },
        { beat: 3.5, durBeats: 0.45, semitone: 2, tag: 'Cm R' },
      ],
      // Bar 2: Cm7
      [
        { beat: 0, durBeats: 0.9, semitone: 5, tag: 'Cm ♭3' },
        { beat: 1, durBeats: 0.9, semitone: 0, tag: 'Cm ♭7' },
        { beat: 2.5, durBeats: 0.9, semitone: 9, tag: 'Cm 5th' },
        { beat: 3.5, durBeats: 0.45, semitone: 10, tag: '半音下' },
      ],
      // Bar 3: F7
      [
        { beat: 0, durBeats: 1.35, semitone: 11, tag: 'F7 3rd' },
        { beat: 1.5, durBeats: 0.9, semitone: 5, tag: 'F7 ♭7' },
        { beat: 2.5, durBeats: 1.2, semitone: 4, tag: 'I 3rdへ' },
      ],
    ],
  },
];

const BLUES_12_LICKS = [
  {
    id: 'blues-classic-12',
    name: '王道ジャズブルース 12小節',
    tip: 'I7・IV7のガイドトーン（3度と♭7度）の移動と、9-10小節目のii-Vでジャズらしさを出す',
    bars: [
      // Bar 0: I7 (0, 4, 7, 10)
      [
        { beat: 0, durBeats: 0.9, semitone: 4, tag: 'I 3rd' },
        { beat: 1, durBeats: 0.9, semitone: 7, tag: 'I 5th' },
        { beat: 2, durBeats: 0.9, semitone: 10, tag: 'I ♭7' },
        { beat: 3, durBeats: 0.9, semitone: 12, tag: 'I R' },
      ],
      // Bar 1: IV7 (5, 9, 0, 3)
      [
        { beat: 0, durBeats: 1.35, semitone: 9, tag: 'IV 3rd' },
        { beat: 1.5, durBeats: 0.9, semitone: 5, tag: 'IV R' },
        { beat: 2.5, durBeats: 1.2, semitone: 3, tag: 'IV ♭7' },
      ],
      // Bar 2: I7
      [
        { beat: 0, durBeats: 1.35, semitone: 4, tag: 'I 3rd' },
        { beat: 1.5, durBeats: 0.9, semitone: 7, tag: 'I 5th' },
        { beat: 2.5, durBeats: 0.9, semitone: 10, tag: 'I ♭7' },
        { beat: 3.5, durBeats: 0.45, semitone: 12, tag: 'I R' },
      ],
      // Bar 3: I7
      [
        { beat: 0, durBeats: 0.9, semitone: 10, tag: 'I ♭7' },
        { beat: 1, durBeats: 0.9, semitone: 7, tag: 'I 5th' },
        { beat: 2, durBeats: 1.4, semitone: 4, tag: 'I 3rd' },
      ],
      // Bar 4: IV7
      [
        { beat: 0, durBeats: 0.9, semitone: 5, tag: 'IV R' },
        { beat: 1, durBeats: 0.9, semitone: 9, tag: 'IV 3rd' },
        { beat: 2, durBeats: 0.9, semitone: 12, tag: 'IV 5th' },
        { beat: 3, durBeats: 0.9, semitone: 15, tag: 'IV ♭7' },
      ],
      // Bar 5: IV7
      [
        { beat: 0, durBeats: 1.35, semitone: 14, tag: 'IV 6th' },
        { beat: 1.5, durBeats: 0.9, semitone: 12, tag: 'IV 5th' },
        { beat: 2.5, durBeats: 1.2, semitone: 9, tag: 'IV 3rd' },
      ],
      // Bar 6: I7
      [
        { beat: 0, durBeats: 1.35, semitone: 10, tag: 'I ♭7' },
        { beat: 1.5, durBeats: 0.9, semitone: 7, tag: 'I 5th' },
        { beat: 2.5, durBeats: 1.2, semitone: 4, tag: 'I 3rd' },
      ],
      // Bar 7: VI7 (9, 1, 4, 7)
      [
        { beat: 0, durBeats: 0.9, semitone: 1, tag: 'VI 3rd' },
        { beat: 1, durBeats: 0.9, semitone: 4, tag: 'VI 5th' },
        { beat: 2, durBeats: 0.9, semitone: 7, tag: 'VI ♭7' },
        { beat: 3, durBeats: 0.9, semitone: 9, tag: 'VI R' },
      ],
      // Bar 8: ii m7 (2, 5, 9, 0)
      [
        { beat: 0, durBeats: 0.9, semitone: 5, tag: 'ii ♭3' },
        { beat: 1, durBeats: 0.9, semitone: 9, tag: 'ii 5th' },
        { beat: 2, durBeats: 0.9, semitone: 12, tag: 'ii ♭7' },
        { beat: 3, durBeats: 0.9, semitone: 14, tag: 'ii R' },
      ],
      // Bar 9: V7 (7, 11, 2, 5)
      [
        { beat: 0, durBeats: 1.35, semitone: 11, tag: 'V 3rd' },
        { beat: 1.5, durBeats: 0.9, semitone: 7, tag: 'V R' },
        { beat: 2.5, durBeats: 1.2, semitone: 5, tag: 'V ♭7' },
      ],
      // Bar 10: I7
      [
        { beat: 0, durBeats: 1.35, semitone: 4, tag: 'I 3rd' },
        { beat: 1.5, durBeats: 0.9, semitone: 7, tag: 'I 5th' },
        { beat: 2.5, durBeats: 1.2, semitone: 10, tag: 'I ♭7' },
      ],
      // Bar 11: V7 turnaround
      [
        { beat: 0, durBeats: 0.9, semitone: 11, tag: 'V 3rd' },
        { beat: 1, durBeats: 0.9, semitone: 7, tag: 'V R' },
        { beat: 2, durBeats: 1.4, semitone: 5, tag: 'V ♭7' },
      ],
    ],
  },
  {
    id: 'blues-riff-12',
    name: 'ブルージー・コール＆リフ 12小節',
    tip: '♭3→3のブルーノート解決と3音リフの繰り返し。コール＆レスポンスの真似しやすい手本',
    bars: [
      // Bar 0: I7
      [
        { beat: 0.5, durBeats: 0.45, semitone: 3, tag: 'ブルー♭3' },
        { beat: 1, durBeats: 0.9, semitone: 4, tag: 'I 3rd' },
        { beat: 2, durBeats: 0.9, semitone: 7, tag: 'I 5th' },
        { beat: 3.5, durBeats: 0.85, semitone: 10, tag: 'I ♭7' },
      ],
      // Bar 1: IV7
      [
        { beat: 0.5, durBeats: 0.9, semitone: 9, tag: 'IV 3rd' },
        { beat: 2, durBeats: 1.5, semitone: 3, tag: 'IV ♭7' },
      ],
      // Bar 2: I7
      [
        { beat: 0.5, durBeats: 0.45, semitone: 3, tag: 'ブルー♭3' },
        { beat: 1, durBeats: 0.9, semitone: 4, tag: 'I 3rd' },
        { beat: 2, durBeats: 0.9, semitone: 7, tag: 'I 5th' },
        { beat: 3, durBeats: 0.9, semitone: 0, tag: 'I R' },
      ],
      // Bar 3: I7
      [
        { beat: 0, durBeats: 1.6, semitone: 10, tag: 'I ♭7' },
      ],
      // Bar 4: IV7
      [
        { beat: 0.5, durBeats: 0.45, semitone: 3, tag: 'IV ♭7' },
        { beat: 1, durBeats: 0.9, semitone: 5, tag: 'IV R' },
        { beat: 2, durBeats: 0.9, semitone: 9, tag: 'IV 3rd' },
        { beat: 3.5, durBeats: 0.85, semitone: 12, tag: 'IV 5th' },
      ],
      // Bar 5: IV7
      [
        { beat: 1, durBeats: 0.9, semitone: 9, tag: 'IV 3rd' },
        { beat: 2.5, durBeats: 1.2, semitone: 3, tag: 'IV ♭7' },
      ],
      // Bar 6: I7
      [
        { beat: 0, durBeats: 0.9, semitone: 4, tag: 'I 3rd' },
        { beat: 1, durBeats: 0.9, semitone: 7, tag: 'I 5th' },
        { beat: 2.5, durBeats: 1.2, semitone: 10, tag: 'I ♭7' },
      ],
      // Bar 7: VI7
      [
        { beat: 0.5, durBeats: 0.9, semitone: 7, tag: 'VI ♭7' },
        { beat: 2, durBeats: 1.4, semitone: 1, tag: 'VI 3rd' },
      ],
      // Bar 8: ii m7
      [
        { beat: 0.5, durBeats: 0.9, semitone: 5, tag: 'ii ♭3' },
        { beat: 1.5, durBeats: 0.9, semitone: 9, tag: 'ii 5th' },
        { beat: 2.5, durBeats: 0.9, semitone: 12, tag: 'ii ♭7' },
        { beat: 3.5, durBeats: 0.45, semitone: 10, tag: '半音下' },
      ],
      // Bar 9: V7
      [
        { beat: 0, durBeats: 1.35, semitone: 11, tag: 'V 3rd' },
        { beat: 1.5, durBeats: 0.9, semitone: 5, tag: 'V ♭7' },
        { beat: 2.5, durBeats: 1.2, semitone: 2, tag: 'V 5th' },
      ],
      // Bar 10: I7
      [
        { beat: 0.5, durBeats: 0.45, semitone: 3, tag: 'ブルー♭3' },
        { beat: 1, durBeats: 0.9, semitone: 4, tag: 'I 3rd' },
        { beat: 2, durBeats: 1.4, semitone: 0, tag: 'I R' },
      ],
      // Bar 11: V7
      [
        { beat: 0.5, durBeats: 0.9, semitone: 5, tag: 'V ♭7' },
        { beat: 2, durBeats: 1.4, semitone: 11, tag: 'V 3rd' },
      ],
    ],
  },
];

function getLickTemplatesForProgression(progressionId) {
  if (MAJOR_251_IDS.has(progressionId)) return MAJOR_251_LICKS;
  if (progressionId === 'autumn-leaves-8') return AUTUMN_LEAVES_LICKS;
  if (progressionId === 'rhythm-bb') return RHYTHM_BB_LICKS;
  if (BLUES_12_IDS.has(progressionId)) return BLUES_12_LICKS;
  return MAJOR_251_LICKS;
}

function getKeyRootForProgression(progression) {
  if (!progression || !Array.isArray(progression.bars) || progression.bars.length === 0) {
    return 10; // B♭
  }
  if (MAJOR_251_IDS.has(progression.id) && progression.bars[2]) {
    return progression.bars[2].concertRootPc;
  }
  if (progression.id === 'autumn-leaves-8') {
    return 10; // Relative major B♭
  }
  return progression.bars[0].concertRootPc;
}

function normalizeMidiToTrumpetRange(midi) {
  let m = midi;
  while (m < 58) m += 12;
  while (m > 81) m -= 12;
  return m;
}

export function getLicksForProgression(progressionId) {
  return getLickTemplatesForProgression(progressionId).map((l) => ({
    id: l.id,
    name: l.name,
    tip: l.tip,
    barCount: l.bars.length,
  }));
}

export function getLickById(progressionId, lickId) {
  const templates = getLickTemplatesForProgression(progressionId);
  return templates.find((l) => l.id === lickId) || templates[0];
}

/**
 * Determine whether a bar index belongs to the AI Call (true) or User Response (false)
 * in 2-Bar Call & Response (Trading 2s): Bars 0-1 Call, 2-3 Response, 4-5 Call, ...
 */
export function isCallBar(barIndex) {
  return Math.floor(Math.max(0, Number(barIndex) || 0) / 2) % 2 === 0;
}

/**
 * Resolve a transposable lick template into concrete B♭ trumpet notes for a progression & octave.
 */
export function resolveLickForProgression(progression, lickId = null, octaveOffset = 0) {
  if (!progression || !Array.isArray(progression.bars)) {
    return { id: '', name: '', tip: '', notesByBar: [] };
  }

  const template = getLickById(progression.id, lickId);
  const keyConcertPc = getKeyRootForProgression(progression);
  const baseWrittenPc = concertToWrittenPc(keyConcertPc);
  const baseMidi = getTrumpetNote(baseWrittenPc, octaveOffset).midi;

  const notesByBar = progression.bars.map((bar, barIndex) => {
    const barEvents = template.bars[barIndex % template.bars.length] || [];
    const barChord = getChordInfo(bar.concertRootPc, bar.quality, octaveOffset);

    return barEvents.map((ev) => {
      const concertPc = (((keyConcertPc + ev.semitone) % 12) + 12) % 12;
      const writtenPc = concertToWrittenPc(concertPc);
      const midi = normalizeMidiToTrumpetRange(baseMidi + ev.semitone);
      const noteOctaveOffset = midi >= 70 ? 1 : 0;
      const note = getTrumpetNote(writtenPc, noteOctaveOffset);
      const matchedTone = barChord.tones.find((t) => t.writtenPc === writtenPc);

      return {
        barIndex,
        beat: ev.beat,
        durBeats: ev.durBeats,
        midi,
        concertPc,
        writtenPc,
        noteOctaveOffset,
        solfege: matchedTone ? matchedTone.solfege : note.solfege,
        writtenSpelling: matchedTone ? matchedTone.writtenSpelling : note.writtenLetter,
        fingering: note.fingering,
        valves: note.valves,
        tag: ev.tag || '',
      };
    });
  });

  return {
    id: template.id,
    name: template.name,
    tip: template.tip,
    notesByBar,
  };
}

/**
 * Build a concise Japanese practice hint for the User Response bars in Trading 2s.
 */
export function getResponseHintSummary(resolvedLick, barIndex, currentChord) {
  if (!currentChord || !currentChord.tones) return '';
  const callEndBarIdx = Math.max(0, Math.floor(barIndex / 2) * 2 - 1);
  const callNotes =
    resolvedLick && Array.isArray(resolvedLick.notesByBar)
      ? resolvedLick.notesByBar[callEndBarIdx] || []
      : [];
  const lastCallNote = callNotes.length > 0 ? callNotes[callNotes.length - 1] : null;
  const thirdTone = currentChord.tones[1];
  const seventhTone = currentChord.tones[3];

  const targetText = `今の ${currentChord.symbol} は ${thirdTone.degreeShort}:${thirdTone.solfege} / ${seventhTone.degreeShort}:${seventhTone.solfege}`;
  if (lastCallNote) {
    return `直前のお手本終わり「${lastCallNote.solfege}」を受けて返そう（${targetText}）`;
  }
  return `お手本の真似やガイド音で返そう（${targetText}）`;
}
