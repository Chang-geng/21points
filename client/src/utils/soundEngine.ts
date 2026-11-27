/**
 * 程序化合成音效引擎（Web Audio API，无任何外部音频文件，离线可用）。
 * 单例模式，内置 AudioContext 首次手势自动唤醒 + 全局静音开关（localStorage 持久化）。
 */

const MUTE_KEY = 'card21.muted';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private _muted = false;
  private customCache = new Map<string, HTMLAudioElement>();
  private activeCustom = new Set<HTMLAudioElement>();

  constructor() {
    try {
      this._muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      /* ignore */
    }
    if (typeof window !== 'undefined') {
      const resume = () => {
        const ctx = this.ensureCtx();
        if (ctx && ctx.state === 'suspended') void ctx.resume();
      };
      window.addEventListener('pointerdown', resume, { once: true, passive: true });
      window.addEventListener('keydown', resume, { once: true, passive: true });
      // 预加载自定义表情音频
      ['/sounds/cry.mp3', '/sounds/laugh.mp3'].forEach((url) => this.ensureCustom(url));
    }
  }

  isMuted(): boolean {
    return this._muted;
  }

  setMuted(muted: boolean): void {
    this._muted = muted;
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      /* ignore */
    }
    if (muted) {
      for (const audio of this.activeCustom) {
        try {
          audio.pause();
        } catch {
          /* ignore */
        }
      }
      this.activeCustom.clear();
    }
  }

  /** 缓存外部音频元素（预加载 + 复用） */
  private ensureCustom(url: string): HTMLAudioElement | null {
    if (typeof Audio === 'undefined') return null;
    const cached = this.customCache.get(url);
    if (cached) return cached;
    const el = new Audio(url);
    el.preload = 'auto';
    el.addEventListener('ended', () => this.activeCustom.delete(el));
    this.customCache.set(url, el);
    return el;
  }

  /** 播放自定义外部音频（如 /sounds/cry.mp3）。受全局静音控制；重置进度防重叠。 */
  playCustomAudio(url: string, volume = 0.85): void {
    if (this.isMuted()) return;
    const audio = this.ensureCustom(url);
    if (!audio) return;
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.currentTime = 0;
    this.activeCustom.add(audio);
    void audio.play().catch(() => {
      this.activeCustom.delete(audio);
    });
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private ready(): { ctx: AudioContext; master: GainNode } | null {
    const ctx = this.ensureCtx();
    if (!ctx || !this.master || this._muted) return null;
    return { ctx, master: this.master };
  }

  private getNoise(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuf) {
      const len = Math.floor(ctx.sampleRate * 0.5);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    }
    return this.noiseBuf;
  }

  /** 增益包络：快速起音 + 指数淡出 */
  private env(gain: GainNode, t: number, peak: number, attack: number, end: number): void {
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + end);
  }

  /** 1. 按钮清脆声：800Hz→300Hz 高频滑落，50ms 轻柔淡出 */
  playClick(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(300, t + 0.05);
    const g = ctx.createGain();
    this.env(g, t, 0.32, 0.004, 0.05);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  /** 1b. 聊天气泡波普声：轻柔清脆的上扬短音 + 细微噪声弹响 */
  playPop(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.05);
    const g = ctx.createGain();
    this.env(g, t, 0.22, 0.004, 0.09);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + 0.1);

    const src = ctx.createBufferSource();
    src.buffer = this.getNoise(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3200;
    const g2 = ctx.createGain();
    this.env(g2, t, 0.08, 0.002, 0.04);
    src.connect(hp).connect(g2).connect(master);
    src.start(t);
    src.stop(t + 0.05);
  }

  /** 2. 发牌摩擦声：带通白噪声 + 低频瞬态冲击 */
  playDeal(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoise(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    bp.Q.value = 0.7;
    const g = ctx.createGain();
    this.env(g, t, 0.38, 0.008, 0.075);
    src.connect(bp).connect(g).connect(master);
    src.start(t);
    src.stop(t + 0.09);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.07);
    const g2 = ctx.createGain();
    this.env(g2, t, 0.22, 0.004, 0.08);
    osc.connect(g2).connect(master);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  /** 3. 暗牌翻转声：更清脆的高频空气切响 */
  playFlip(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoise(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2200;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3400;
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    this.env(g, t, 0.3, 0.004, 0.05);
    src.connect(hp);
    hp.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + 0.07);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(4200, t);
    osc.frequency.exponentialRampToValueAtTime(2600, t + 0.04);
    const g2 = ctx.createGain();
    this.env(g2, t, 0.1, 0.003, 0.045);
    osc.connect(g2).connect(master);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  /** 4. 国王/皇后锁定：金色和弦琶音 C5-E5-G5-B5-D6（正弦+三角泛音，延音） */
  playRoyalLock(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    const start = ctx.currentTime;
    notes.forEach((freq, i) => {
      const t = start + i * 0.08;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = freq * 2;
      const g = ctx.createGain();
      this.env(g, t, 0.2, 0.015, 0.72);
      const g2 = ctx.createGain();
      g2.gain.value = 0.25;
      osc.connect(g);
      osc2.connect(g2).connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.75);
      osc2.start(t);
      osc2.stop(t + 0.75);
    });
  }

  /** 5. 王牌作废碎裂声：D4→G#3 三全音下滑 + 短促滤波噪声 */
  playRoyalVoid(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(293.66, t); // D4
    osc.frequency.exponentialRampToValueAtTime(207.65, t + 0.3); // G#3
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1000, t);
    lp.frequency.exponentialRampToValueAtTime(300, t + 0.3);
    const g = ctx.createGain();
    this.env(g, t, 0.3, 0.02, 0.35);
    osc.connect(lp).connect(g).connect(master);
    osc.start(t);
    osc.stop(t + 0.4);

    const src = ctx.createBufferSource();
    src.buffer = this.getNoise(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1300;
    bp.Q.value = 2.5;
    const g2 = ctx.createGain();
    this.env(g2, t, 0.16, 0.004, 0.07);
    src.connect(bp).connect(g2).connect(master);
    src.start(t);
    src.stop(t + 0.08);
  }

  /** 6. 爆牌出局：锯齿波+三角波 180Hz→45Hz 低通下潜 */
  playBust(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.35);
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(90, t);
    osc2.frequency.exponentialRampToValueAtTime(45, t + 0.35);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(800, t);
    lp.frequency.exponentialRampToValueAtTime(110, t + 0.35);
    const g = ctx.createGain();
    this.env(g, t, 0.45, 0.02, 0.4);
    osc.connect(lp);
    osc2.connect(lp);
    lp.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + 0.42);
    osc2.start(t);
    osc2.stop(t + 0.42);
  }

  /** 7a. 胜利：明亮大三和弦上行号角 */
  playWin(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    const start = ctx.currentTime;
    notes.forEach((freq, i) => {
      const t = start + i * 0.09;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.value = freq * 2;
      const g = ctx.createGain();
      this.env(g, t, 0.18, 0.02, 0.55);
      const g2 = ctx.createGain();
      g2.gain.value = 0.3;
      osc.connect(g);
      osc2.connect(g2).connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.6);
      osc2.start(t);
      osc2.stop(t + 0.6);
    });
  }

  /** 8. 骰子碰撞桌面：短促高亮噪声 + 木质低频落点 */
  playDice(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoise(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    this.env(g, t, 0.35, 0.003, 0.06);
    src.connect(bp).connect(g).connect(master);
    src.start(t);
    src.stop(t + 0.08);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.08);
    const g2 = ctx.createGain();
    this.env(g2, t, 0.28, 0.004, 0.1);
    osc.connect(g2).connect(master);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  /** 9. 幸运点数：上行琶音高亮提示 */
  playLucky(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const notes = [659.25, 783.99, 987.77, 1318.51];
    const start = ctx.currentTime;
    notes.forEach((freq, i) => {
      const t = start + i * 0.07;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      this.env(g, t, 0.22, 0.012, 0.5);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }

  /** 10. 秘仪触发铃音：清亮钟声 + 高频泛音（技能发动播报） */
  playSkill(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const t = ctx.currentTime;
    const freqs = [1046.5, 1567.98, 2093.0];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      this.env(g, t + i * 0.05, 0.22, 0.006, 0.7);
      osc.connect(g).connect(master);
      osc.start(t + i * 0.05);
      osc.stop(t + i * 0.05 + 0.75);
    });
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 523.25;
    const g2 = ctx.createGain();
    this.env(g2, t, 0.12, 0.01, 0.9);
    osc2.connect(g2).connect(master);
    osc2.start(t);
    osc2.stop(t + 0.95);
  }

  /** 7b. 平局：平稳双音提示 */
  playDraw(): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const t = ctx.currentTime;
    [440, 659.25].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      this.env(g, t, 0.2, 0.03, 0.5);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }
}

export const soundEngine = new SoundEngine();
