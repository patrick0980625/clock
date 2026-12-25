import {type SoundId, SOUNDS} from "../config/schedule";

export type AlarmSoundType = SoundId | "beep" | "digital" | "soft" | "custom";

class SoundManager {
  private bellAudio = new Audio();
  private effectAudio = new Audio();
  private audioCtx: AudioContext | null = null;
  private customUrl = "";
  private alarmLoopId: number | null = null;
  private activeAlarmSound: AlarmSoundType | null = null;
  private volume = 0.7;

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.bellAudio.volume = this.volume;
    this.effectAudio.volume = this.volume;
  }

  setCustomFile(file: File | undefined) {
    if (!file) return;
    if (this.customUrl) {
      URL.revokeObjectURL(this.customUrl);
    }
    this.customUrl = URL.createObjectURL(file);
  }

  private getAudioContext(): AudioContext {
    if (!this.audioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === "suspended") {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  private playSynthSound(type: "beep" | "digital" | "soft") {
    if (this.volume <= 0) return;
    const ctx = this.getAudioContext();
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.setValueAtTime(Math.min(1, this.volume * 0.9), now);
    master.connect(ctx.destination);

    if (type === "beep") {
      [0, 0.22].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, now + offset);
        gain.gain.setValueAtTime(1, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.15);
        osc.connect(gain);
        gain.connect(master);
        osc.start(now + offset);
        osc.stop(now + offset + 0.16);
      });
      return;
    }

    if (type === "digital") {
      [0, 0.14, 0.28].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(1046.5, now + offset);
        gain.gain.setValueAtTime(0.85, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.1);
        osc.connect(gain);
        gain.connect(master);
        osc.start(now + offset);
        osc.stop(now + offset + 0.11);
      });
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(523.25, now);
    gain.gain.setValueAtTime(1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.95);
  }

  play(name: AlarmSoundType) {
    if (name === "custom" && this.customUrl) {
      this.effectAudio.src = this.customUrl;
      this.effectAudio.volume = this.volume;
      this.effectAudio.currentTime = 0;
      void this.effectAudio.play().catch((err) => console.warn("無法播放自訂音檔：", err));
      return;
    }

    if (name in SOUNDS) {
      const file = SOUNDS[name as SoundId];
      const player = name === "bell" ? this.bellAudio : this.effectAudio;
      player.src = file;
      player.volume = this.volume;
      player.currentTime = 0;
      void player.play().catch((err) => console.warn(`無法播放鐘聲（${file}）：`, err));
      return;
    }

    if (name === "beep" || name === "digital" || name === "soft") {
      this.playSynthSound(name);
    }
  }

  stopAlarmLoop() {
    if (this.alarmLoopId !== null) {
      window.clearInterval(this.alarmLoopId);
      this.alarmLoopId = null;
    }
    this.activeAlarmSound = null;
    this.bellAudio.pause();
    this.bellAudio.currentTime = 0;
    this.effectAudio.pause();
    this.effectAudio.currentTime = 0;

    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }

  startAlarmLoop(name: AlarmSoundType) {
    this.stopAlarmLoop();
    const soundName = name || "digital";

    if (soundName === "bell2") {
      this.play("bell2");
      return;
    }

    this.activeAlarmSound = soundName;
    this.play(soundName);

    const intervalMs = soundName in SOUNDS ? 2600 : 1100;
    this.alarmLoopId = window.setInterval(() => {
      if (!this.activeAlarmSound) return;
      this.play(this.activeAlarmSound);
    }, intervalMs);
  }
}

export const soundManager = new SoundManager();