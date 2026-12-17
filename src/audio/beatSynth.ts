import type { MusicGenre, MusicScale } from "../types/holo";

const SCALE_MAP: Record<MusicScale, number[]> = {
  bright: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 392.0, 329.63],
  neon: [220.0, 261.63, 329.63, 392.0, 440.0, 329.63, 293.66, 392.0],
  chill: [196.0, 220.0, 261.63, 293.66, 329.63, 293.66, 261.63, 220.0],
};

/**
 * Procedural Web Audio beat + SFX engine driving the Dancing Geometric Holohead:
 * - 4 selectable music styles (Cyber Funk, Deep House, Ambient Lounge, ROS2D2X Synth)
 * - Live BPM, scale, and master volume control
 * - Synthesized Studio Laugh Track (rimshot + chuckling formant bursts)
 * - Meet & Greet hologram chime & ROS2D2X*610NE droid bleep
 */
export class HoloBeatSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying = false;
  private bpm = 116;
  private genre: MusicGenre = "cyberfunk";
  private scale: MusicScale = "neon";
  private volume = 0.72;
  private timerId: number | null = null;
  private step = 0;
  private lastBeatTime = performance.now();

  private async ensureContext(): Promise<AudioContext> {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    return this.ctx;
  }

  setBpm(bpm: number): void {
    const clamped = Math.max(84, Math.min(144, Math.round(bpm)));
    if (this.bpm === clamped) return;
    this.bpm = clamped;
    if (this.isPlaying) {
      this.restartScheduler();
    }
  }

  setGenre(genre: MusicGenre): void {
    this.genre = genre;
  }

  setScale(scale: MusicScale): void {
    this.scale = scale;
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  getPlaying(): boolean {
    return this.isPlaying;
  }

  sampleRhythm(nowMs: number): { beatPhase: number; kickEnvelope: number; barPhase: number } {
    const beatMs = 60000 / this.bpm;
    const elapsed = Math.max(0, nowMs - this.lastBeatTime);
    const totalBeats = elapsed / beatMs;
    const beatPhase = totalBeats % 1;
    const barPhase = (totalBeats / 4) % 1;
    const kickEnvelope = Math.exp(-beatPhase * 5.2);
    return { beatPhase, kickEnvelope, barPhase };
  }

  async toggle(enable?: boolean): Promise<boolean> {
    const target = enable !== undefined ? enable : !this.isPlaying;
    if (target) {
      await this.start();
    } else {
      this.stop();
    }
    return this.isPlaying;
  }

  private async start(): Promise<void> {
    await this.ensureContext();
    this.isPlaying = true;
    this.step = 0;
    this.lastBeatTime = performance.now();
    this.restartScheduler();
  }

  private restartScheduler(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    const eighthMs = (60000 / this.bpm) / 2;
    this.triggerStep();
    this.timerId = window.setInterval(() => {
      this.triggerStep();
    }, eighthMs);
  }

  private triggerStep(): void {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const s = this.step % 8;
    const notes = SCALE_MAP[this.scale];

    if (this.genre === "cyberfunk") {
      if (s % 2 === 0) {
        this.lastBeatTime = performance.now();
        this.playKick(now, 132, 0.28);
      }
      if (s % 2 === 1) this.playHat(now, 0.04);
      if (s === 0 || s === 3 || s === 5 || s === 6) {
        this.playPluck(now, notes[s], "sawtooth", 0.06);
      }
    } else if (this.genre === "house") {
      if (s % 2 === 0) {
        this.lastBeatTime = performance.now();
        this.playKick(now, 118, 0.34);
      }
      if (s === 2 || s === 6) this.playClap(now, 0.06);
      if (s % 2 === 1) this.playHat(now, 0.045);
      if (s === 0 || s === 4) {
        this.playPadChord(now, [notes[0] * 0.5, notes[2] * 0.5, notes[3] * 0.5], 0.38);
      }
    } else if (this.genre === "lounge") {
      if (s === 0 || s === 4) {
        this.lastBeatTime = performance.now();
        this.playKick(now, 92, 0.18);
      }
      if (s === 0 || s === 3 || s === 6) {
        this.playPluck(now, notes[s] * 0.75, "sine", 0.055);
      }
      if (s === 2 || s === 6) this.playHat(now, 0.02);
    } else {
      // ros2d2x synth — playful modular droid arpeggio + crisp telemetry pulse
      if (s % 2 === 0) {
        this.lastBeatTime = performance.now();
        this.playKick(now, 140, 0.24);
      }
      this.playPluck(now, notes[(s * 3) % notes.length] * (s % 4 === 0 ? 1.5 : 1), "square", 0.036);
      if (s === 7) {
        this.playRosChirpAt(now, 0.045);
      }
    }

    this.step++;
  }

  /**
   * Fires a playful studio rimshot ("ba-dum-tss") + synthesized studio audience laugh track!
   */
  async playLaughTrack(): Promise<void> {
    const ctx = await this.ensureContext();
    if (!this.masterGain) return;
    const t0 = ctx.currentTime;

    // 1. Rimshot: Ba-Dum-Tss
    this.playKick(t0, 185, 0.26);
    this.playKick(t0 + 0.14, 130, 0.28);
    this.playNoiseBurst(t0 + 0.28, 0.24, 4800, 0.11); // cymbal tss

    // 2. Multi-voice studio chuckling formant pulses ("ha-ha-ha-ha!")
    const laughStart = t0 + 0.38;
    const syllables = [0, 0.16, 0.32, 0.49, 0.67, 0.86, 1.08, 1.32];
    syllables.forEach((offset, idx) => {
      const decay = 1 - idx * 0.1;
      // 3 overlapping voices at staggered formant pitches
      const voicePitches = [260 + (idx % 2) * 35, 390 - idx * 12, 520 - idx * 18];
      voicePitches.forEach((pitch, vIdx) => {
        const start = laughStart + offset + vIdx * 0.025;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(pitch * 1.08, start);
        osc.frequency.exponentialRampToValueAtTime(pitch * 0.86, start + 0.12);

        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1100 + vIdx * 340, start);
        filter.Q.value = 3.2;

        const peak = 0.055 * Math.max(0.15, decay);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(peak, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.14);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(start);
        osc.stop(start + 0.15);
      });
      // Breathiness layer for realistic studio audience feel
      this.playNoiseBurst(laughStart + offset, 0.11, 1450, 0.035 * Math.max(0.2, decay));
    });
  }

  /**
   * Warm welcoming chord chime for Meet & Greet greetings.
   */
  async playGreetingChime(): Promise<void> {
    const ctx = await this.ensureContext();
    if (!this.masterGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.playPluck(now + i * 0.065, freq, "sine", 0.08);
    });
  }

  /**
   * Playful droid telemetry bleep for ROS2D2X*610NE activation.
   */
  async playRosBleep(): Promise<void> {
    const ctx = await this.ensureContext();
    if (!this.masterGain) return;
    this.playRosChirpAt(ctx.currentTime, 0.09);
  }

  private playRosChirpAt(start: number, peakGain: number): void {
    if (!this.ctx || !this.masterGain) return;
    const freqs = [880, 1480, 1120, 1960];
    freqs.forEach((f, idx) => {
      const t = start + idx * 0.055;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * (idx % 2 === 0 ? 1.32 : 0.78), t + 0.048);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peakGain, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.052);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.056);
    });
  }

  private playKick(time: number, startFreq: number, peakGain: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);

    gain.gain.setValueAtTime(peakGain, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  private playHat(time: number, peakGain: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(6400, time);
    osc.frequency.exponentialRampToValueAtTime(3200, time + 0.04);

    gain.gain.setValueAtTime(peakGain, time);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.045);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.05);
  }

  private playClap(time: number, peakGain: number): void {
    this.playNoiseBurst(time, 0.09, 1800, peakGain);
  }

  private playNoiseBurst(time: number, duration: number, bandFreq: number, peakGain: number): void {
    if (!this.ctx || !this.masterGain) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(bandFreq, time);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peakGain, time);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(time);
    src.stop(time + duration + 0.01);
  }

  private playPluck(time: number, freq: number, type: OscillatorType, peakGain: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1600, time);
    filter.frequency.exponentialRampToValueAtTime(340, time + 0.18);

    gain.gain.setValueAtTime(peakGain, time);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.21);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.23);
  }

  private playPadChord(time: number, freqs: number[], duration: number): void {
    if (!this.ctx || !this.masterGain) return;
    freqs.forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, time);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.025, time + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    });
  }

  stop(): void {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  dispose(): void {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
