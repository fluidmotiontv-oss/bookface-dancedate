import type { AudioSpectrumFrame, FlowTouchZone, MusicGenre, MusicScale } from "../types/holo";

const SCALE_MAP: Record<MusicScale, number[]> = {
  bright: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 392.0, 329.63],
  neon: [220.0, 261.63, 329.63, 392.0, 440.0, 329.63, 293.66, 392.0],
  chill: [196.0, 220.0, 261.63, 293.66, 329.63, 293.66, 261.63, 220.0],
  festive: [392.0, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99],
};

const MOUTH_SCALE_HZ = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33];

/**
 * Procedural Web Audio + Real-Time FFT Spectrum + User Song + FlowTouch Synth Engine:
 * - Plays Face Song derived directly from the user's selfie/Santa portrait
 * - Plays 5 built-in holographic genres (Face Song, Cyber Funk, Deep House, Lounge, Festive Bells, ROS2D2X)
 * - Loads and plays user-uploaded audio tracks (MP3/WAV/OGG/M4A) routed through live FFT AnalyserNode
 * - Emits live 9-band frequency spectrum so the 3D instrument face mesh & Mandelbulb morph to any song
 * - Synthesizes FlowTouch musical chimes/drums/harp plucks when touching the 3D face mesh
 */
export class HoloBeatSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(128));
  private spectrumOut: AudioSpectrumFrame = {
    bass: 0,
    mid: 0,
    treble: 0,
    energy: 0,
    bands: [0, 0, 0, 0, 0, 0, 0, 0, 0],
  };

  private isPlaying = false;
  private bpm = 116;
  private genre: MusicGenre = "facesong";
  private scale: MusicScale = "neon";
  private volume = 0.72;
  private faceMelodyHz: number[] = [261.63, 329.63, 392.0, 440.0, 523.25, 392.0, 329.63, 293.66];
  private timerId: number | null = null;
  private step = 0;
  private lastBeatTime = performance.now();
  private lastFlowTouchMs = 0;

  // User-uploaded song buffer playback
  private userBuffer: AudioBuffer | null = null;
  private userSource: AudioBufferSourceNode | null = null;
  private userSongPlaying = false;
  private userSongOffset = 0;
  private userSongStartedAt = 0;

  private async ensureContext(): Promise<AudioContext> {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.76;
      this.freqBins = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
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

  setFaceMelody(melodyHz: number[]): void {
    if (melodyHz.length >= 4) {
      this.faceMelodyHz = melodyHz;
    }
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

  /**
   * Samples real-time FFT spectrum from the live AudioContext (covers Face Song,
   * built-in genres, FlowTouch chimes, AND user-uploaded MP3/WAV audio tracks!).
   * Zero per-frame heap allocation.
   */
  sampleAudioSpectrum(nowMs: number): AudioSpectrumFrame {
    const out = this.spectrumOut;
    if (this.analyser && this.ctx && this.ctx.state === "running" && (this.isPlaying || this.userSongPlaying || nowMs - this.lastFlowTouchMs < 1400)) {
      this.analyser.getByteFrequencyData(this.freqBins);
      const bins = this.freqBins;

      // Bass: bins 1..7 (~86Hz - 600Hz)
      let bassSum = 0;
      for (let i = 1; i <= 7; i++) bassSum += bins[i];
      const bass = Math.min(1, (bassSum / (7 * 255)) * 1.45);

      // Mid: bins 8..28 (~680Hz - 2.4kHz)
      let midSum = 0;
      for (let i = 8; i <= 28; i++) midSum += bins[i];
      const mid = Math.min(1, (midSum / (21 * 255)) * 1.6);

      // Treble: bins 29..72 (~2.5kHz - 6.2kHz)
      let trebleSum = 0;
      for (let i = 29; i <= 72; i++) trebleSum += bins[i];
      const treble = Math.min(1, (trebleSum / (44 * 255)) * 2.1);

      // 9-band logarithmic EQ for the 3D piano-mouth keys
      const bandRanges: Array<[number, number]> = [
        [1, 3],
        [3, 6],
        [6, 10],
        [10, 15],
        [15, 22],
        [22, 31],
        [31, 44],
        [44, 60],
        [60, 82],
      ];
      for (let b = 0; b < 9; b++) {
        const [start, end] = bandRanges[b];
        let sum = 0;
        for (let k = start; k < end; k++) sum += bins[k];
        const raw = sum / ((end - start) * 255);
        out.bands[b] = Math.min(1, raw * (1.35 + b * 0.14));
      }

      out.bass = bass;
      out.mid = mid;
      out.treble = treble;
      out.energy = Math.min(1, bass * 0.45 + mid * 0.35 + treble * 0.2);
      return out;
    }

    // Subtle idle harmonic breathing when muted so the 3D instrument face still feels alive
    const { beatPhase, kickEnvelope } = this.sampleRhythm(nowMs);
    out.bass = kickEnvelope * 0.28;
    out.mid = (0.5 + 0.5 * Math.sin(beatPhase * Math.PI * 2)) * 0.22;
    out.treble = (0.5 + 0.5 * Math.cos(beatPhase * Math.PI * 4)) * 0.16;
    out.energy = out.bass * 0.5 + out.mid * 0.35;
    for (let b = 0; b < 9; b++) {
      out.bands[b] = Math.max(0.04, 0.18 * (0.5 + 0.5 * Math.sin(nowMs * 0.004 + b * 0.72)));
    }
    return out;
  }

  /**
   * Decodes and plays a user-uploaded audio file (MP3, WAV, OGG, M4A) directly through Web Audio FFT!
   */
  async loadUserAudioFile(file: File): Promise<string> {
    const ctx = await this.ensureContext();
    const arrayBuffer = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    this.stopUserSong(true);
    this.userBuffer = decoded;
    this.userSongOffset = 0;
    // Pause procedural synth so the user's own song takes center stage
    this.stop();
    await this.startUserSong();
    return file.name;
  }

  async toggleUserSong(): Promise<boolean> {
    if (!this.userBuffer) return false;
    if (this.userSongPlaying) {
      this.stopUserSong(false);
      return false;
    }
    this.stop();
    await this.startUserSong();
    return true;
  }

  private async startUserSong(): Promise<void> {
    const ctx = await this.ensureContext();
    if (!this.userBuffer || !this.masterGain) return;

    if (this.userSource) {
      try {
        this.userSource.stop();
        this.userSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.userSource = null;
    }

    const src = ctx.createBufferSource();
    src.buffer = this.userBuffer;
    src.loop = true;
    src.connect(this.masterGain);

    const offset = this.userSongOffset % this.userBuffer.duration;
    src.start(0, offset);
    this.userSource = src;
    this.userSongStartedAt = ctx.currentTime - offset;
    this.userSongPlaying = true;
  }

  stopUserSong(resetOffset = false): void {
    if (this.userSource) {
      if (this.ctx && this.userBuffer && !resetOffset) {
        this.userSongOffset = (this.ctx.currentTime - this.userSongStartedAt) % this.userBuffer.duration;
      }
      try {
        this.userSource.stop();
        this.userSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.userSource = null;
    }
    if (resetOffset) {
      this.userSongOffset = 0;
    }
    this.userSongPlaying = false;
  }

  clearUserSong(): void {
    this.stopUserSong(true);
    this.userBuffer = null;
  }

  isUserSongPlaying(): boolean {
    return this.userSource !== null;
  }

  async loadAudioUrl(url: string, onEnded?: () => void): Promise<string> {
    const ctx = await this.ensureContext();
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Audio fetch failed: ${res.status} ${url}`);
    const arr = await res.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr);
    this.stopUserSong(true);
    this.userSongOffset = 0;
    this.userBuffer = decoded;
    this.stop();
    await this.startUserSong();
    if (this.userSource) {
      this.userSource.loop = false;
      this.userSource.onended = () => {
        this.userSource = null;
        this.userSongOffset = 0;
        if (onEnded) onEnded();
      };
    }
    return url;
  }

  /**
   * Plays an immediate audio-touch harmonic note mapped to the touched facial instrument zone.
   */
  async playFlowTouchZone(
    zone: FlowTouchZone,
    normalizedX: number,
    normalizedY: number
  ): Promise<void> {
    const nowMs = performance.now();
    if (nowMs - this.lastFlowTouchMs < 65) return;
    this.lastFlowTouchMs = nowMs;

    const ctx = await this.ensureContext();
    if (!this.masterGain) return;
    const t = ctx.currentTime;

    if (zone === "mouth") {
      // 9-key curved piano arc across X (-1..1)
      const keyIdx = Math.max(0, Math.min(8, Math.floor(((normalizedX + 1) * 0.5) * 9)));
      const freq = MOUTH_SCALE_HZ[keyIdx];
      this.playBellTone(t, freq, 0.14, 0.32);
      this.playPluck(t, freq * 0.5, "triangle", 0.08);
    } else if (zone === "eye_l" || zone === "eye_r") {
      // Shimmering turntable cymbal + high harmonic crystal chime
      const base = zone === "eye_l" ? 659.25 : 783.99;
      const pitchShift = 1 + Math.max(-0.2, Math.min(0.35, normalizedY * 0.35));
      this.playBellTone(t, base * pitchShift, 0.11, 0.38);
      this.playHat(t, 0.055);
    } else if (zone === "cheek_l" || zone === "cheek_r") {
      // Drum pad bass thump + brass sleigh-bell sparkle
      this.playKick(t, zone === "cheek_l" ? 148 : 112, 0.3);
      this.playBellTone(t + 0.015, zone === "cheek_l" ? 1046.5 : 1318.5, 0.06, 0.22);
    } else if (zone === "nose") {
      // Resonant acoustic tuning-fork string pluck
      const idx = Math.abs(Math.floor((normalizedY + 1) * 4)) % this.faceMelodyHz.length;
      const f = this.faceMelodyHz[idx] ?? 440;
      this.playPluck(t, f, "sawtooth", 0.11);
      this.playBellTone(t, f * 2, 0.06, 0.28);
    } else {
      // Brow brass synth swell
      const notes = SCALE_MAP[this.scale];
      const f = notes[Math.abs(Math.floor((normalizedX + 1) * 3.5)) % notes.length];
      this.playPadChord(t, [f, f * 1.25, f * 1.5], 0.36);
    }
  }

  /**
   * 432 Hz Anchor FlowTouch Pulse: plays clean harmonic ratios of 432 Hz
   * (432, 576, 720, 864 Hz) mapped vertically across the wireframe relief face.
   */
  async play432Pulse(uvY = 0.5): Promise<void> {
    const nowMs = performance.now();
    if (nowMs - this.lastFlowTouchMs < 60) return;
    this.lastFlowTouchMs = nowMs;

    const ctx = await this.ensureContext();
    if (!this.masterGain) return;
    const t = ctx.currentTime;
    const clampedY = Math.max(0, Math.min(1, uvY));
    const ratio = 1 + Math.round(clampedY * 3) * (1 / 3);
    const freq = 432 * ratio;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.36);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.38);
  }

  /**
   * "BOOKFACE IT" Fanfare: plays a sparkling 4-note holographic chord derived from the user's face!
   */
  async playBookfaceFanfare(): Promise<void> {
    const ctx = await this.ensureContext();
    if (!this.masterGain) return;
    this.lastFlowTouchMs = performance.now();
    const t0 = ctx.currentTime;
    const notes = this.faceMelodyHz.slice(0, 4);
    notes.forEach((f, idx) => {
      this.playBellTone(t0 + idx * 0.08, f, 0.12, 0.42);
      this.playPluck(t0 + idx * 0.08, f * 0.5, "triangle", 0.07);
    });
  }

  /**
   * Dragon 9 Cuckoo Call: authentic two-tone holographic flute call ("Cuck-oo!")
   * paired with crisp clockwork escapement ticks and soft resonant bell tail.
   */
  async playCuckooChime(calls = 2): Promise<void> {
    const ctx = await this.ensureContext();
    if (!this.masterGain) return;
    this.lastFlowTouchMs = performance.now();
    const t0 = ctx.currentTime;

    for (let c = 0; c < calls; c++) {
      const base = t0 + c * 0.62;
      // Mechanical clock door click
      this.playNoiseBurst(base, 0.03, 3200, 0.05);
      // "Cuck" (F#5 ~ 739.99 Hz) -> "oo!" (D5 ~ 587.33 Hz)
      this.playFluteNote(base + 0.03, 739.99, 0.16, 0.15);
      this.playFluteNote(base + 0.22, 587.33, 0.28, 0.17);
      // Warm dragon bell overtone
      this.playBellTone(base + 0.22, 540, 0.06, 0.36);
    }
  }

  /**
   * 18-Minute Apex "Facial Spatial Divine" Harmonic Resonance:
   * Built directly from Dragon 9 multiples of 54 & 18 (216, 324, 432, 540, 648, 864 Hz).
   */
  async playDivineApexChord(): Promise<void> {
    const ctx = await this.ensureContext();
    if (!this.masterGain) return;
    this.lastFlowTouchMs = performance.now();
    const t0 = ctx.currentTime;
    const divineHz = [216, 324, 432, 540, 648, 864];
    divineHz.forEach((freq, idx) => {
      this.playBellTone(t0 + idx * 0.09, freq, 0.1, 0.95);
    });
    this.playPadChord(t0 + 0.12, [216, 324, 432, 540], 1.45);
  }

  private playFluteNote(time: number, freq: number, duration: number, peakGain: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overGain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 1.015, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.035);

    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 2.0, time);
    overGain.gain.value = 0.14;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.025);
    gain.gain.setValueAtTime(peakGain * 0.85, time + duration * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + duration + 0.02);
    overtone.stop(time + duration + 0.02);
  }

  async toggle(enable?: boolean): Promise<boolean> {
    const target = enable !== undefined ? enable : !this.isPlaying;
    if (target) {
      if (this.userSongPlaying) {
        this.stopUserSong(false);
      }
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

    if (this.genre === "facesong") {
      // 3D Holographic Face Song: plays the deterministic melody extracted from the portrait!
      const faceNote = this.faceMelodyHz[s % this.faceMelodyHz.length] ?? 329.63;
      if (s % 2 === 0) {
        this.lastBeatTime = performance.now();
        this.playKick(now, 126, 0.28);
      }
      if (s % 2 === 1) {
        this.playHat(now, 0.04);
      }
      this.playBellTone(now, faceNote, 0.085, 0.26);
      if (s === 0 || s === 4) {
        this.playPadChord(now, [faceNote * 0.5, faceNote * 0.75, faceNote], 0.44);
      }
      if (s === 2 || s === 6) {
        this.playPluck(now, faceNote * 0.5, "sawtooth", 0.055);
      }
    } else if (this.genre === "festive") {
      // Santa's Musical Face — sparkling sleigh bells + warm holiday bass + chime melody
      const bellNotes = SCALE_MAP.festive;
      const melodyPattern = [0, 0, 2, 4, 3, 5, 4, 7];
      if (s % 2 === 0) {
        this.lastBeatTime = performance.now();
        this.playKick(now, 114, 0.26);
      }
      // Crisp jingle-bell shaker on every 8th note
      this.playNoiseBurst(now, 0.055, 6200, s % 2 === 0 ? 0.055 : 0.032);
      const bellFreq = bellNotes[melodyPattern[s] % bellNotes.length];
      this.playBellTone(now, bellFreq, 0.095, 0.3);
      if (s === 0 || s === 4) {
        this.playPadChord(now, [196.0, 246.94, 293.66], 0.45);
      }
    } else if (this.genre === "cyberfunk") {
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
    this.lastFlowTouchMs = performance.now();
    const t0 = ctx.currentTime;

    this.playKick(t0, 185, 0.26);
    this.playKick(t0 + 0.14, 130, 0.28);
    this.playNoiseBurst(t0 + 0.28, 0.24, 4800, 0.11);

    const laughStart = t0 + 0.38;
    const syllables = [0, 0.16, 0.32, 0.49, 0.67, 0.86, 1.08, 1.32];
    syllables.forEach((offset, idx) => {
      const decay = 1 - idx * 0.1;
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
      this.playNoiseBurst(laughStart + offset, 0.11, 1450, 0.035 * Math.max(0.2, decay));
    });
  }

  async playGreetingChime(): Promise<void> {
    const ctx = await this.ensureContext();
    if (!this.masterGain) return;
    this.lastFlowTouchMs = performance.now();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.playPluck(now + i * 0.065, freq, "sine", 0.08);
    });
  }

  async playRosBleep(): Promise<void> {
    const ctx = await this.ensureContext();
    if (!this.masterGain) return;
    this.lastFlowTouchMs = performance.now();
    this.playRosChirpAt(ctx.currentTime, 0.09);
  }

  private playBellTone(time: number, freq: number, peakGain: number, duration: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);
    harmonic.type = "triangle";
    harmonic.frequency.setValueAtTime(freq * 2.01, time);

    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.28;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    osc.connect(gain);
    harmonic.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    harmonic.start(time);
    osc.stop(time + duration + 0.02);
    harmonic.stop(time + duration + 0.02);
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
    this.clearUserSong();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.analyser = null;
    }
  }
}
