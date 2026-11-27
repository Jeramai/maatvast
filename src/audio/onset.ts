export type OnsetOptions = {
  hopMs?: number;
  minGapMs?: number;
  riseDb?: number;
  marginDb?: number;
  highpassHz?: number;
};

/** Streaming energy-rise onset detector; returns onset positions in frames. */
export class OnsetDetector {
  private readonly hop: number;
  private readonly minGap: number;
  private readonly rise: number;
  private readonly margin: number;
  private readonly alpha: number;
  private prevX = 0;
  private prevY = 0;
  private acc = 0;
  private accCount = 0;
  private hopStart = 0;
  private history: number[] = [];
  private floor = -50;
  private lastOnset = Number.NEGATIVE_INFINITY;

  constructor(sampleRate: number, options: OnsetOptions = {}) {
    this.hop = Math.max(1, Math.round(((options.hopMs ?? 5) / 1000) * sampleRate));
    this.minGap = Math.round(((options.minGapMs ?? 70) / 1000) * sampleRate);
    this.rise = options.riseDb ?? 7;
    this.margin = options.marginDb ?? 15;
    const rc = 1 / (2 * Math.PI * (options.highpassHz ?? 150));
    const dt = 1 / sampleRate;
    this.alpha = rc / (rc + dt);
  }

  push(samples: Float32Array, startFrame: number): number[] {
    const found: number[] = [];
    for (let i = 0; i < samples.length; i++) {
      const x = samples[i];
      const y = this.alpha * (this.prevY + x - this.prevX);
      this.prevX = x;
      this.prevY = y;
      if (this.accCount === 0) this.hopStart = startFrame + i;
      this.acc += y * y;
      this.accCount += 1;
      if (this.accCount === this.hop) {
        const db = 10 * Math.log10(this.acc / this.hop + 1e-12);
        this.acc = 0;
        this.accCount = 0;
        if (this.isOnset(db, this.hopStart)) found.push(this.hopStart);
      }
    }
    return found;
  }

  private isOnset(db: number, frame: number): boolean {
    const reference = this.history.length > 0 ? Math.min(...this.history) : db;
    this.history.push(db);
    if (this.history.length > 3) this.history.shift();
    if (db < this.floor) this.floor = db;
    else this.floor += 0.01;
    const onset =
      db - reference >= this.rise &&
      db >= this.floor + this.margin &&
      frame - this.lastOnset >= this.minGap;
    if (onset) this.lastOnset = frame;
    return onset;
  }
}
