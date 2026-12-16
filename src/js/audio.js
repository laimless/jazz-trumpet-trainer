/**
 * Web Audio API Jazz Synth & Drift-Free Swing Trio Loop Scheduler
 * Zero external audio files — works offline in PWA and desktop browsers.
 */

import { CHORD_QUALITIES } from './theory.js';

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function pcToBassMidi(pc) {
  const norm = ((pc % 12) + 12) % 12;
  // E2 (40) .. E♭3 (51)
  return 40 + ((norm - 4 + 12) % 12);
}

function nearestBassMidi(referenceMidi, targetPc) {
  const base = pcToBassMidi(targetPc);
  const candidates = [base - 12, base, base + 12].filter((m) => m >= 38 && m <= 55);
  if (candidates.length === 0) return base;
  let best = candidates[0];
  let bestDist = Math.abs(best - referenceMidi);
  for (let i = 1; i < candidates.length; i++) {
    const dist = Math.abs(candidates[i] - referenceMidi);
    if (dist < bestDist) {
      best = candidates[i];
      bestDist = dist;
    }
  }
  return best;
}

/**
 * Return swing eighth-note subdivision ratio for a backing style.
 * @param {'swing'|'bossa'|'ballad'|'simple'} style
 * @returns {number}
 */
export function getStyleSwingRatio(style = 'swing') {
  if (style === 'swing') return 0.66;
  if (style === 'ballad') return 0.62;
  return 0.5;
}

/**
 * Return piano comping hit timings within a 4-beat bar for the given style.
 * @param {'swing'|'bossa'|'ballad'|'simple'} style
 * @param {number} barIndex
 * @param {number} loopCount
 * @param {boolean} [compVariation]
 * @returns {Array<{ beatOffset: number, durBeats: number, velocity: number }>}
 */
export function getCompingPattern(style = 'swing', barIndex = 0, loopCount = 1, compVariation = true) {
  const b = Math.max(0, Number(barIndex) || 0);
  const l = Math.max(1, Number(loopCount) || 1);

  if (style === 'bossa') {
    if (b % 2 === 0) {
      return [
        { beatOffset: 0, durBeats: 1.1, velocity: 0.12 },
        { beatOffset: 1.5, durBeats: 0.9, velocity: 0.1 },
        { beatOffset: 3.0, durBeats: 0.85, velocity: 0.11 },
      ];
    }
    return [
      { beatOffset: 0.5, durBeats: 0.9, velocity: 0.1 },
      { beatOffset: 2.0, durBeats: 1.35, velocity: 0.12 },
    ];
  }

  if (style === 'ballad') {
    const pattern = [{ beatOffset: 0, durBeats: 3.6, velocity: 0.125 }];
    if (compVariation && (b + l) % 2 === 1) {
      pattern.push({ beatOffset: 2.0, durBeats: 1.6, velocity: 0.08 });
    }
    return pattern;
  }

  if (style === 'simple') {
    return [{ beatOffset: 0, durBeats: 3.7, velocity: 0.135 }];
  }

  // Swing style: 3 rotating comping patterns when compVariation is enabled
  const variant = compVariation ? (b + l) % 3 : 0;
  if (variant === 1) {
    // Off-beat push
    return [
      { beatOffset: 0.66, durBeats: 0.75, velocity: 0.11 },
      { beatOffset: 2.0, durBeats: 1.25, velocity: 0.12 },
    ];
  }
  if (variant === 2) {
    // Backbeat 2 & 4 pocket
    return [
      { beatOffset: 1.0, durBeats: 0.95, velocity: 0.115 },
      { beatOffset: 3.0, durBeats: 0.8, velocity: 0.1 },
    ];
  }
  // Pattern 0: Classic Charleston (1 & swung 2-and)
  return [
    { beatOffset: 0, durBeats: 1.45, velocity: 0.13 },
    { beatOffset: 1.66, durBeats: 0.6, velocity: 0.085 },
  ];
}

/**
 * Pure helper returning a walking-bass MIDI note (38..55) for a given bar/beat.
 * @param {{ concertRootPc: number, quality: string }} bar
 * @param {{ concertRootPc: number, quality: string } | null} nextBar
 * @param {number} beatIndex 0..3
 * @param {number} [variation] 0 = ascending 1-3-5-approach, 1 = 1-5-3-approach
 * @returns {number}
 */
export function getWalkingBassMidi(bar, nextBar, beatIndex, variation = 0) {
  const rootPc = ((bar.concertRootPc % 12) + 12) % 12;
  const rootMidi = pcToBassMidi(rootPc);
  if (beatIndex === 0) return rootMidi;

  const isMinor = bar.quality === 'm7' || bar.quality === 'm7♭5';
  const thirdPc = (rootPc + (isMinor ? 3 : 4)) % 12;
  const fifthPc = (rootPc + (bar.quality === 'm7♭5' ? 6 : 7)) % 12;

  let beat2Midi;
  if (variation === 1) {
    const fifthFirst = nearestBassMidi(rootMidi, fifthPc);
    if (beatIndex === 1) return fifthFirst;
    beat2Midi = nearestBassMidi(fifthFirst, thirdPc);
    if (beatIndex === 2) return beat2Midi;
  } else {
    const thirdMidi = nearestBassMidi(rootMidi + 2, thirdPc);
    if (beatIndex === 1) return thirdMidi;
    beat2Midi = nearestBassMidi(thirdMidi + 2, fifthPc);
    if (beatIndex === 2) return beat2Midi;
  }

  // Beat 4: chromatic or scalar approach into nextBar root
  const nextRootPc = nextBar ? ((nextBar.concertRootPc % 12) + 12) % 12 : rootPc;
  if (nextRootPc !== rootPc) {
    const belowPc = (nextRootPc + 11) % 12;
    const abovePc = (nextRootPc + 1) % 12;
    const belowMidi = nearestBassMidi(beat2Midi, belowPc);
    const aboveMidi = nearestBassMidi(beat2Midi, abovePc);
    return Math.abs(belowMidi - beat2Midi) <= Math.abs(aboveMidi - beat2Midi)
      ? belowMidi
      : aboveMidi;
  }

  // Same root in next bar: walk to 6th or leading tone for forward motion
  const turnaroundPc = (rootPc + (bar.quality === 'Maj7' ? 11 : 9)) % 12;
  return nearestBassMidi(beat2Midi, turnaroundPc);
}

export class JazzAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.reverbNode = null;
    this.reverbSendGain = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.backingEnabled = true;
    this.backingParts = {
      piano: true,
      bass: true,
      drums: true,
    };

    this.arpTimers = [];
    this.isArpeggioPlaying = false;

    this.loopState = {
      running: false,
      progression: null,
      bpm: 68,
      countIn: true,
      style: 'swing', // 'swing' | 'bossa' | 'ballad' | 'simple'
      swingMode: true,
      compVariation: true,
      lickPlan: null,
      lickMode: 'jam', // 'jam' | 'lick' | 'trading'
      phase: 'play', // 'count-in' | 'play'
      countInBeat: 0,
      onTick: null,
      onLickNote: null,
      timerId: null,
      visualTimers: [],
      nextBeatTime: 0,
      barIndex: 0,
      beatIndex: 0,
      loopCount: 1,
    };
  }

  createNoiseBuffer(ctx, durationSec = 0.25) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  createRoomImpulse(ctx, durationSec = 0.85, decay = 3.2) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = (Math.random() * 2 - 1) * env;
        lp = lp * 0.65 + white * 0.35; // warm club-room damping
        data[i] = lp;
      }
    }
    return impulse;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.84;
      this.masterGain = masterGain;

      const compressor =
        typeof ctx.createDynamicsCompressor === 'function'
          ? ctx.createDynamicsCompressor()
          : null;

      if (compressor) {
        compressor.threshold.setValueAtTime(-14, ctx.currentTime);
        compressor.knee.setValueAtTime(18, ctx.currentTime);
        compressor.ratio.setValueAtTime(4, ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        compressor.release.setValueAtTime(0.15, ctx.currentTime);
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);
        this.compressor = compressor;
      } else {
        masterGain.connect(ctx.destination);
      }

      if (typeof ctx.createConvolver === 'function') {
        try {
          const convolver = ctx.createConvolver();
          convolver.buffer = this.createRoomImpulse(ctx, 0.85, 3.2);
          const reverbSend = ctx.createGain();
          reverbSend.gain.value = 0.18;
          reverbSend.connect(convolver);
          convolver.connect(compressor || ctx.destination);
          this.reverbNode = convolver;
          this.reverbSendGain = reverbSend;
        } catch (_) {
          this.reverbNode = null;
          this.reverbSendGain = null;
        }
      }

      this.noiseBuffer = this.createNoiseBuffer(ctx, 0.25);
    }
    return this.ctx;
  }

  async unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch (_) {
        return false;
      }
    }
    return true;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  setBackingEnabled(enabled) {
    this.backingEnabled = Boolean(enabled);
  }

  setBackingParts(parts = {}) {
    this.backingParts = {
      piano: parts.piano !== undefined ? Boolean(parts.piano) : this.backingParts.piano,
      bass: parts.bass !== undefined ? Boolean(parts.bass) : this.backingParts.bass,
      drums: parts.drums !== undefined ? Boolean(parts.drums) : this.backingParts.drums,
    };
  }

  setLoopStyle(style) {
    const valid = new Set(['swing', 'bossa', 'ballad', 'simple']);
    const nextStyle = valid.has(style) ? style : 'swing';
    this.loopState.style = nextStyle;
    this.loopState.swingMode = nextStyle === 'swing';
  }

  setLoopSwingMode(enabled) {
    this.setLoopStyle(enabled ? 'swing' : 'simple');
  }

  setLoopCompVariation(enabled) {
    this.loopState.compVariation = Boolean(enabled);
  }

  setLoopLickConfig({ lickPlan = null, lickMode = 'jam' } = {}) {
    this.loopState.lickPlan = lickPlan;
    this.loopState.lickMode = lickMode || 'jam';
  }

  /**
   * Warm jazz trumpet synth: dual detuned sawtooth + triangle body, brass formant peaking,
   * dynamic lowpass, subtle tongued breath transient, delayed vibrato, and room reverb send.
   */
  playTrumpetNote(midi, duration = 0.58, startTime = null) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = startTime ?? ctx.currentTime;
    const freq = midiToFreq(midi);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const oscBody = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    oscBody.type = 'triangle';

    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq, now);
    osc2.detune.setValueAtTime(4.5, now);
    oscBody.frequency.setValueAtTime(freq, now);

    // Subtle vibrato ramping in after attack
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(5.2, now);
    lfoGain.gain.setValueAtTime(0, now);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.0034, now + 0.18);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);
    lfoGain.connect(oscBody.frequency);

    const formant = ctx.createBiquadFilter();
    formant.type = 'peaking';
    formant.frequency.setValueAtTime(1150, now);
    formant.Q.setValueAtTime(1.8, now);
    formant.gain.setValueAtTime(4.0, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.5, now);
    filter.frequency.setValueAtTime(480, now);
    filter.frequency.linearRampToValueAtTime(2600, now + 0.035);
    filter.frequency.exponentialRampToValueAtTime(1450, now + Math.min(duration, 0.48));

    const gain = ctx.createGain();
    const peak = 0.23;
    const releaseStart = Math.max(now + 0.08, now + duration - 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.022);
    gain.gain.exponentialRampToValueAtTime(peak * 0.74, now + 0.15);
    gain.gain.setValueAtTime(peak * 0.68, releaseStart);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.42;
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.62;

    osc1.connect(formant);
    osc2.connect(osc2Gain);
    osc2Gain.connect(formant);
    oscBody.connect(bodyGain);
    bodyGain.connect(formant);
    formant.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    if (this.reverbSendGain) {
      gain.connect(this.reverbSendGain);
    }

    // Soft breath/tonguing attack transient
    if (this.noiseBuffer) {
      const breath = ctx.createBufferSource();
      breath.buffer = this.noiseBuffer;
      const breathFilter = ctx.createBiquadFilter();
      breathFilter.type = 'bandpass';
      breathFilter.frequency.setValueAtTime(2400, now);
      breathFilter.Q.setValueAtTime(1.6, now);
      const breathGain = ctx.createGain();
      breathGain.gain.setValueAtTime(0.0001, now);
      breathGain.gain.linearRampToValueAtTime(0.03, now + 0.006);
      breathGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      breath.connect(breathFilter);
      breathFilter.connect(breathGain);
      breathGain.connect(this.masterGain);
      breath.start(now);
      breath.stop(now + 0.035);
    }

    osc1.start(now);
    osc2.start(now);
    oscBody.start(now);
    lfo.start(now);

    const stopAt = now + duration + 0.025;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    oscBody.stop(stopAt);
    lfo.stop(stopAt);
  }

  /**
   * Warm Rhodes-like chord voicing + optional acoustic bass root.
   */
  playChord(concertRootPc, quality, duration = 1.4, startTime = null, withBass = true) {
    if (this.muted || !this.backingEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const qInfo = CHORD_QUALITIES[quality];
    if (!qInfo) return;

    const now = startTime ?? ctx.currentTime;
    const normRoot = ((concertRootPc % 12) + 12) % 12;

    if (withBass) {
      this.playBassNote(pcToBassMidi(normRoot), Math.min(duration, 0.9), now, 0.18);
    }

    this.playCompingChord(normRoot, quality, duration, now, 0.14);
  }

  /**
   * Voice-led Rhodes comping voicing centered in MIDI 52..67 (E3..G4).
   */
  playCompingChord(concertRootPc, quality, duration = 0.9, startTime = null, velocity = 0.13) {
    if (this.muted || !this.backingEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const qInfo = CHORD_QUALITIES[quality];
    if (!qInfo) return;

    const now = startTime ?? ctx.currentTime;
    const normRoot = ((concertRootPc % 12) + 12) % 12;
    const chordBase = 48 + normRoot;

    const voicingFilter = ctx.createBiquadFilter();
    voicingFilter.type = 'lowpass';
    voicingFilter.frequency.setValueAtTime(1750, now);
    voicingFilter.frequency.exponentialRampToValueAtTime(780, now + duration);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(velocity, now + 0.024);
    chordGain.gain.exponentialRampToValueAtTime(velocity * 0.52, now + Math.min(0.28, duration * 0.4));
    chordGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    voicingFilter.connect(chordGain);
    chordGain.connect(this.masterGain);
    if (this.reverbSendGain) {
      chordGain.connect(this.reverbSendGain);
    }

    qInfo.intervals.forEach((interval, idx) => {
      let midi = chordBase + interval;
      while (midi < 52) midi += 12;
      while (midi > 67) midi -= 12;

      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi), now);

      const voiceGain = ctx.createGain();
      // Emphasize 3rd and 7th guide tones slightly over root/5th
      voiceGain.gain.value = idx === 1 || idx === 3 ? 0.3 : 0.22;
      osc.connect(voiceGain);
      voiceGain.connect(voicingFilter);

      osc.start(now);
      osc.stop(now + duration + 0.03);
    });
  }

  playBassNote(midi, duration = 0.45, startTime = null, level = 0.17) {
    if (this.muted || !this.backingEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = startTime ?? ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), now);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(midiToFreq(midi), now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(460, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + Math.min(duration, 0.35));

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(level, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(level * 0.55, now + Math.min(0.18, duration * 0.5));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.5;

    osc.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    sub.start(now);
    const stopAt = now + duration + 0.025;
    osc.stop(stopAt);
    sub.stop(stopAt);
  }

  playRideCymbal(startTime = null, isSkip = false) {
    if (this.muted || !this.backingEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = startTime ?? ctx.currentTime;
    const dur = isSkip ? 0.08 : 0.16;
    const peak = isSkip ? 0.036 : 0.055;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(5500, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Subtle metallic bell partials
    [3280, 4940].forEach((freq, idx) => {
      const bell = ctx.createOscillator();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq, now);
      const bellGain = ctx.createGain();
      const bPeak = isSkip ? 0.006 : idx === 0 ? 0.011 : 0.007;
      bellGain.gain.setValueAtTime(bPeak, now);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.8);
      bell.connect(bellGain);
      bellGain.connect(this.masterGain);
      bell.start(now);
      bell.stop(now + dur);
    });
  }

  playHiHatChick(startTime = null) {
    if (this.muted || !this.backingEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = startTime ?? ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(6800, now);
    bp.Q.setValueAtTime(2.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.048, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.06);
  }

  playBossaShaker(startTime = null, isAccent = false) {
    if (this.muted || !this.backingEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = startTime ?? ctx.currentTime;
    const peak = isAccent ? 0.036 : 0.019;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(7600, now);
    bp.Q.setValueAtTime(2.6, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.065);
  }

  playRimClick(startTime = null) {
    if (this.muted || !this.backingEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = startTime ?? ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.02);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  playBrushSweep(startTime = null, durationSec = 0.35) {
    if (this.muted || !this.backingEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = startTime ?? ctx.currentTime;
    const dur = Math.max(0.14, Math.min(0.45, durationSec));

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400, now);
    bp.Q.setValueAtTime(1.1, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.024, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  playStickClick(isAccent = false, startTime = null) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = startTime ?? ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isAccent ? 1350 : 980, now);
    osc.frequency.exponentialRampToValueAtTime(isAccent ? 720 : 540, now + 0.028);

    gain.gain.setValueAtTime(isAccent ? 0.11 : 0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  playClick(isAccent = false, startTime = null) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = startTime ?? ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isAccent ? 1120 : 780, now);
    osc.frequency.exponentialRampToValueAtTime(isAccent ? 620 : 480, now + 0.035);

    gain.gain.setValueAtTime(isAccent ? 0.09 : 0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playFeedbackTone(type) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === 'miss') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.linearRampToValueAtTime(165, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (type === 'complete') {
      this.playTrumpetNote(70, 0.18, now);
      this.playTrumpetNote(74, 0.34, now + 0.16);
    }
  }

  /**
   * Play the 4 chord tones sequentially with live UI callback.
   */
  playArpeggio(chordInfo, onStepCallback, onDoneCallback) {
    this.stopArpeggio();
    if (!chordInfo || !chordInfo.tones) return;

    this.isArpeggioPlaying = true;
    const stepMs = 430;
    if (!this.muted && this.backingEnabled) {
      this.playChord(chordInfo.concertRootPc, chordInfo.quality, 2.0);
    }

    chordInfo.tones.forEach((tone, idx) => {
      const t = window.setTimeout(() => {
        if (!this.isArpeggioPlaying) return;
        this.playTrumpetNote(tone.arpMidi, 0.44);
        if (onStepCallback) onStepCallback(tone, idx);
      }, idx * stepMs + 80);
      this.arpTimers.push(t);
    });

    const endTimer = window.setTimeout(() => {
      this.isArpeggioPlaying = false;
      this.arpTimers = [];
      if (onDoneCallback) onDoneCallback();
    }, chordInfo.tones.length * stepMs + 220);
    this.arpTimers.push(endTimer);
  }

  stopArpeggio() {
    this.isArpeggioPlaying = false;
    for (const id of this.arpTimers) {
      window.clearTimeout(id);
    }
    this.arpTimers = [];
  }

  /**
   * Start drift-free lookahead loop for Step 4 with count-in, backing styles,
   * independent part mixer, comping variation, and optional demo lick playback.
   * Falls back cleanly to performance.now() timing when muted.
   */
  startLoop({
    progression,
    bpm,
    countIn = true,
    style = null,
    swingMode = true,
    compVariation = true,
    backingParts = null,
    lickPlan = null,
    lickMode = 'jam',
    onTick,
    onLickNote = null,
  }) {
    this.stopLoop();
    const state = this.loopState;
    state.running = true;
    state.progression = progression;
    state.bpm = bpm || progression.defaultBpm || 68;
    state.countIn = Boolean(countIn);
    state.style = style || (swingMode ? 'swing' : 'simple');
    state.swingMode = state.style === 'swing';
    state.compVariation = Boolean(compVariation);
    state.lickPlan = lickPlan;
    state.lickMode = lickMode || 'jam';
    if (backingParts) {
      this.setBackingParts(backingParts);
    }
    state.phase = state.countIn ? 'count-in' : 'play';
    state.countInBeat = 0;
    state.onTick = onTick;
    state.onLickNote = onLickNote;
    state.barIndex = 0;
    state.beatIndex = 0;
    state.loopCount = 1;

    const ctx = this.ensureContext();
    const useAudioClock = Boolean(ctx && !this.muted);
    state.nextBeatTime = useAudioClock ? ctx.currentTime + 0.06 : performance.now() + 30;

    const scheduleBeat = (beatTime, snapshot, useAudio) => {
      const bars = state.progression.bars;
      const bar = bars[snapshot.barIndex];
      const nextBar = bars[(snapshot.barIndex + 1) % bars.length];
      const beatSec = 60 / state.bpm;
      const activeStyle = state.style || 'swing';
      const swingRatio = getStyleSwingRatio(activeStyle);

      if (useAudio && !this.muted) {
        if (snapshot.phase === 'count-in') {
          this.playStickClick(snapshot.countInBeat === 0, beatTime);
          if (snapshot.countInBeat === 1 || snapshot.countInBeat === 3) {
            this.playHiHatChick(beatTime);
          }
        } else if (this.backingEnabled) {
          const parts = this.backingParts;

          // 1. Piano comping layer (driven by style + variation patterns)
          if (parts.piano) {
            const compHits = getCompingPattern(
              activeStyle,
              snapshot.barIndex,
              snapshot.loopCount,
              state.compVariation,
            );
            for (const hit of compHits) {
              if (Math.floor(hit.beatOffset) === snapshot.beatIndex) {
                const subFrac = hit.beatOffset - snapshot.beatIndex;
                const hitTime = beatTime + subFrac * beatSec;
                this.playCompingChord(
                  bar.concertRootPc,
                  bar.quality,
                  beatSec * hit.durBeats,
                  hitTime,
                  hit.velocity,
                );
              }
            }
          }

          // 2. Bass layer
          if (parts.bass) {
            if (activeStyle === 'swing') {
              const bassVar = state.compVariation && snapshot.loopCount % 2 === 0 ? 1 : 0;
              const bassMidi = getWalkingBassMidi(bar, nextBar, snapshot.beatIndex, bassVar);
              this.playBassNote(bassMidi, beatSec * 0.9, beatTime, 0.17);
            } else if (activeStyle === 'bossa') {
              const rootPc = ((bar.concertRootPc % 12) + 12) % 12;
              const fifthPc = (rootPc + (bar.quality === 'm7♭5' ? 6 : 7)) % 12;
              const rootMidi = pcToBassMidi(rootPc);
              const fifthMidi = nearestBassMidi(rootMidi, fifthPc);
              if (snapshot.beatIndex === 0 || snapshot.beatIndex === 2) {
                const noteMidi = snapshot.beatIndex === 0 ? rootMidi : fifthMidi;
                this.playBassNote(noteMidi, beatSec * 1.3, beatTime, 0.17);
                this.playBassNote(noteMidi, beatSec * 0.45, beatTime + beatSec * 1.5, 0.11);
              }
            } else if (activeStyle === 'ballad') {
              if (snapshot.beatIndex === 0) {
                this.playBassNote(pcToBassMidi(bar.concertRootPc), beatSec * 1.8, beatTime, 0.16);
              } else if (snapshot.beatIndex === 2) {
                const fifthPc = (bar.concertRootPc + (bar.quality === 'm7♭5' ? 6 : 7)) % 12;
                this.playBassNote(
                  nearestBassMidi(pcToBassMidi(bar.concertRootPc), fifthPc),
                  beatSec * 1.1,
                  beatTime,
                  0.13,
                );
              } else if (snapshot.beatIndex === 3 && state.compVariation && nextBar.concertRootPc !== bar.concertRootPc) {
                const approachMidi = getWalkingBassMidi(bar, nextBar, 3, 0);
                this.playBassNote(approachMidi, beatSec * 0.7, beatTime, 0.1);
              }
            } else {
              // Simple mode
              if (snapshot.beatIndex === 0) {
                this.playBassNote(pcToBassMidi(bar.concertRootPc), beatSec * 1.8, beatTime, 0.17);
              } else if (snapshot.beatIndex === 2) {
                const fifthPc = (bar.concertRootPc + (bar.quality === 'm7♭5' ? 6 : 7)) % 12;
                this.playBassNote(pcToBassMidi(fifthPc), beatSec * 0.9, beatTime, 0.12);
              }
            }
          }

          // 3. Drums & Percussion layer
          if (parts.drums) {
            if (activeStyle === 'swing') {
              this.playRideCymbal(beatTime, false);
              if (snapshot.beatIndex === 1 || snapshot.beatIndex === 3) {
                this.playRideCymbal(beatTime + beatSec * swingRatio, true);
                this.playHiHatChick(beatTime);
              }
            } else if (activeStyle === 'bossa') {
              this.playBossaShaker(beatTime, snapshot.beatIndex === 0 || snapshot.beatIndex === 2);
              this.playBossaShaker(beatTime + beatSec * 0.5, false);
              if (snapshot.beatIndex === 0 || snapshot.beatIndex === 2) {
                this.playRimClick(beatTime + beatSec * 0.5);
              } else if (snapshot.beatIndex === 3 && snapshot.barIndex % 2 === 0) {
                this.playRimClick(beatTime);
              }
            } else if (activeStyle === 'ballad') {
              this.playBrushSweep(beatTime, beatSec * 0.8);
              if (snapshot.beatIndex === 1 || snapshot.beatIndex === 3) {
                this.playHiHatChick(beatTime);
              }
            } else {
              this.playClick(snapshot.beatIndex === 0, beatTime);
            }
          }
        }
      }

      const delayMs = useAudio
        ? Math.max(0, (beatTime - ctx.currentTime) * 1000)
        : Math.max(0, beatTime - performance.now());

      const visualId = window.setTimeout(() => {
        if (!state.running) return;
        if (state.onTick) {
          state.onTick({
            phase: snapshot.phase,
            countInBeat: snapshot.countInBeat,
            barIndex: snapshot.barIndex,
            beatIndex: snapshot.beatIndex,
            loopCount: snapshot.loopCount,
            bar,
          });
        }
      }, delayMs);
      state.visualTimers.push(visualId);

      // Schedule demo lick notes during play phase ('lick' mode, or 'trading' CALL bars)
      const isCallTurn = Math.floor(snapshot.barIndex / 2) % 2 === 0;
      const shouldPlayLick =
        snapshot.phase === 'play' &&
        state.lickPlan &&
        Array.isArray(state.lickPlan.notesByBar) &&
        (state.lickMode === 'lick' || (state.lickMode === 'trading' && isCallTurn));

      if (shouldPlayLick) {
        const barNotes = state.lickPlan.notesByBar[snapshot.barIndex] || [];
        for (const note of barNotes) {
          if (Math.floor(note.beat) === snapshot.beatIndex) {
            const rawFrac = note.beat - snapshot.beatIndex;
            const subFrac =
              Math.abs(rawFrac - 0.5) < 0.05 && swingRatio > 0.5 ? swingRatio : rawFrac;
            const offsetSec = subFrac * beatSec;

            if (useAudio && !this.muted) {
              this.playTrumpetNote(
                note.midi,
                Math.max(0.18, note.durBeats * beatSec),
                beatTime + offsetSec,
              );
            }

            const noteDelayMs = delayMs + offsetSec * 1000;
            const lickTimerId = window.setTimeout(() => {
              if (!state.running) return;
              if (state.onLickNote) {
                state.onLickNote(note, snapshot);
              }
            }, noteDelayMs);
            state.visualTimers.push(lickTimerId);
          }
        }
      }
    };

    const tickScheduler = () => {
      if (!state.running) return;
      const currentCtx = this.ctx;
      const useAudio = Boolean(currentCtx && !this.muted);
      const now = useAudio ? currentCtx.currentTime : performance.now();
      const lookahead = useAudio ? 0.12 : 120;
      const step = useAudio ? 60 / state.bpm : (60 / state.bpm) * 1000;

      // Recover cleanly if clock switched between muted and unmuted
      if (useAudio && state.nextBeatTime > now + 10) {
        state.nextBeatTime = now + 0.04;
      } else if (!useAudio && state.nextBeatTime < now - 5000) {
        state.nextBeatTime = now + 20;
      }

      while (state.nextBeatTime < now + lookahead) {
        scheduleBeat(
          state.nextBeatTime,
          {
            phase: state.phase,
            countInBeat: state.countInBeat,
            barIndex: state.barIndex,
            beatIndex: state.beatIndex,
            loopCount: state.loopCount,
          },
          useAudio,
        );

        state.nextBeatTime += step;

        if (state.phase === 'count-in') {
          state.countInBeat += 1;
          if (state.countInBeat >= 4) {
            state.phase = 'play';
            state.countInBeat = 0;
            state.barIndex = 0;
            state.beatIndex = 0;
          }
        } else {
          state.beatIndex += 1;
          const barBeats = state.progression.bars[state.barIndex].beats || 4;
          if (state.beatIndex >= barBeats) {
            state.beatIndex = 0;
            state.barIndex += 1;
            if (state.barIndex >= state.progression.bars.length) {
              state.barIndex = 0;
              state.loopCount += 1;
            }
          }
        }
      }
    };

    tickScheduler();
    state.timerId = window.setInterval(tickScheduler, 25);
  }

  setLoopBpm(bpm) {
    this.loopState.bpm = Math.max(45, Math.min(140, Number(bpm) || 68));
  }

  stopLoop() {
    const state = this.loopState;
    state.running = false;
    state.phase = 'play';
    state.countInBeat = 0;
    if (state.timerId !== null) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
    for (const id of state.visualTimers) {
      window.clearTimeout(id);
    }
    state.visualTimers = [];
  }
}
