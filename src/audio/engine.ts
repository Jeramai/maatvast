import {
  type AudioBuffer,
  type AudioBufferSourceNode,
  AudioContext,
  AudioManager,
  AudioRecorder,
  decodeAudioData,
  FileDirectory,
  FileFormat,
  FilePreset,
} from 'react-native-audio-api';

import { beatById } from './beats';
import { isHeadphones } from './devices';
import { OnsetDetector } from './onset';
import { barSeconds, clickHits, type Hit, renderBar } from './synth';

export type Backing = {
  beatId: string;
  bpm: number;
  tick: boolean;
  countIn: boolean;
  /** Bars after the count-in; 0 loops until stopped. */
  bars: number;
  /** Plays only clicks, for calibration. */
  clicksOnly?: boolean;
  /** Keeps the clock but plays nothing, for practice without headphones. */
  muted?: boolean;
};

let context: AudioContext | null = null;
const buffers = new Map<string, AudioBuffer>();

export function audio(): AudioContext {
  if (!context) context = new AudioContext();
  return context;
}

function barBuffer(key: string, hits: Hit[], bpm: number): AudioBuffer {
  const cached = buffers.get(key);
  if (cached) return cached;
  const ctx = audio();
  const samples = renderBar(hits, bpm, ctx.sampleRate);
  const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buffer.copyToChannel(samples, 0);
  if (buffers.size > 12) buffers.clear();
  buffers.set(key, buffer);
  return buffer;
}

function loopHits(b: Backing): { key: string; hits: Hit[] } {
  if (b.clicksOnly) return { key: `clicks:${b.bpm}`, hits: clickHits() };
  const beat = beatById(b.beatId);
  const hits = b.tick ? [...beat.hits, ...clickHits()] : beat.hits;
  return { key: `${beat.id}:${b.bpm}:${b.tick}`, hits };
}

/** The beat with clicks on top, so the groove is already there before the first scored bar. */
function countInHits(b: Backing): { key: string; hits: Hit[] } {
  if (b.clicksOnly) return { key: `clicks:${b.bpm}`, hits: clickHits() };
  const beat = beatById(b.beatId);
  return { key: `count:${beat.id}:${b.bpm}`, hits: [...beat.hits, ...clickHits()] };
}

export type Scheduled = { start: number; end: number; stop: () => void };

/** Schedules the count-in at `at` and the loop right after it. */
export function playBacking(b: Backing, at: number): Scheduled {
  const ctx = audio();
  const bar = barSeconds(b.bpm);
  const sources: AudioBufferSourceNode[] = [];
  const start = b.countIn ? at + bar : at;
  const end = b.bars > 0 ? start + b.bars * bar : Number.POSITIVE_INFINITY;
  if (b.muted) return { start, end, stop: () => {} };
  if (b.countIn) {
    const count = ctx.createBufferSource();
    const intro = countInHits(b);
    count.buffer = barBuffer(intro.key, intro.hits, b.bpm);
    count.connect(ctx.destination);
    count.start(at);
    sources.push(count);
  }
  const { key, hits } = loopHits(b);
  const loop = ctx.createBufferSource();
  loop.buffer = barBuffer(key, hits, b.bpm);
  loop.loop = true;
  loop.connect(ctx.destination);
  loop.start(start);
  if (b.bars > 0) loop.stop(end);
  sources.push(loop);
  return {
    start,
    end,
    stop: () => {
      sources.forEach((s) => {
        try {
          s.stop();
        } catch {
          // A source that already ended throws on stop.
        }
      });
    },
  };
}

export async function headphonesConnected(): Promise<boolean> {
  try {
    const { availableOutputs } = await AudioManager.getDevicesInfo();
    return availableOutputs.some((d) => isHeadphones(d.category));
  } catch {
    return true;
  }
}

export async function micAllowed(): Promise<boolean> {
  const status = await AudioManager.checkRecordingPermissions();
  if (status === 'Granted') return true;
  return (await AudioManager.requestRecordingPermissions()) === 'Granted';
}

export type SessionResult = {
  /** Onset times on the context clock, already corrected for latency. */
  onsets: number[];
  start: number;
  path: string | null;
  duration: number;
  /** Seconds into the recording where the backing (count-in included) starts. */
  backingAt: number;
};

export type SessionOptions = {
  backing: Backing;
  latency: number;
  fileName?: string;
  /** False takes timing from taps instead of the mic. */
  listen?: boolean;
  onOnset?: (time: number) => void;
};

/** Plays the backing and listens to the mic or to taps on one clock. */
export class Session {
  private readonly recorder: AudioRecorder | null;
  private taps: number[] = [];
  private detector: OnsetDetector | null = null;
  private frames = 0;
  private offset = Number.POSITIVE_INFINITY;
  private frameOnsets: number[] = [];
  private sampleRate = 48000;
  private scheduled: Scheduled | null = null;
  private at = 0;

  constructor(private readonly options: SessionOptions) {
    this.recorder = options.listen === false ? null : new AudioRecorder();
  }

  /** `touchedAt` is the native touch timestamp in ms, on the same clock as performance.now(). */
  tap(touchedAt?: number) {
    if (!this.scheduled) return;
    const lag = touchedAt === undefined ? 0 : (performance.now() - touchedAt) / 1000;
    const handlerDelay = lag > 0 && lag < 0.5 ? lag : 0;
    const time = audio().currentTime - handlerDelay - this.options.latency;
    this.taps.push(time);
    this.options.onOnset?.(time);
  }

  get start(): number {
    return this.scheduled?.start ?? 0;
  }

  /** Onsets so far, on the same clock as the final result. */
  get onsets(): number[] {
    if (!this.recorder) return this.taps;
    const offset = Number.isFinite(this.offset) ? this.offset : 0;
    return this.frameOnsets.map((f) => offset + f / this.sampleRate - this.options.latency);
  }

  get end(): number {
    return this.scheduled?.end ?? 0;
  }

  async begin(): Promise<void> {
    const ctx = audio();
    await ctx.resume();
    if (this.recorder) await this.listen(ctx);
    this.at = ctx.currentTime + 0.3;
    this.scheduled = playBacking(this.options.backing, this.at);
  }

  private async listen(ctx: AudioContext): Promise<void> {
    const recorder = this.recorder;
    if (!recorder) return;
    if (this.options.fileName) {
      recorder.enableFileOutput({
        format: FileFormat.Wav,
        preset: FilePreset.High,
        directory: FileDirectory.Document,
        subDirectory: 'takes',
        fileName: this.options.fileName,
        channelCount: 1,
      });
    }
    recorder.onAudioReady({ sampleRate: ctx.sampleRate, bufferLength: 960, channelCount: 1 }, (event) => {
      const sr = event.buffer.sampleRate;
      if (!this.detector) {
        this.sampleRate = sr;
        this.detector = new OnsetDetector(sr);
      }
      const end = this.frames + event.numFrames;
      this.offset = Math.min(this.offset, ctx.currentTime - end / sr);
      const found = this.detector.push(event.buffer.getChannelData(0).subarray(0, event.numFrames), this.frames);
      this.frames = end;
      found.forEach((f) => {
        this.frameOnsets.push(f);
        this.options.onOnset?.(this.offset + f / sr - this.options.latency);
      });
    });
    const started = await recorder.start();
    if (started.status === 'error') throw new Error(started.message);
  }

  async finish(): Promise<SessionResult> {
    this.scheduled?.stop();
    if (!this.recorder) {
      return { onsets: this.taps, start: this.start, path: null, duration: audio().currentTime - this.at, backingAt: 0 };
    }
    const stopped = await this.recorder.stop();
    this.recorder.clearOnAudioReady();
    const path = stopped.status === 'success' ? (stopped.paths[0] ?? null) : null;
    const duration = stopped.status === 'success' ? stopped.duration : this.frames / this.sampleRate;
    const offset = Number.isFinite(this.offset) ? this.offset : 0;
    return {
      onsets: this.onsets,
      start: this.start,
      path,
      duration,
      backingAt: this.at - offset + this.options.latency,
    };
  }

  async cancel(): Promise<void> {
    this.scheduled?.stop();
    if (!this.recorder) return;
    if (this.recorder.isRecording()) await this.recorder.stop();
    this.recorder.clearOnAudioReady();
  }
}

function fileUri(path: string): string {
  return path.startsWith('file://') ? path : `file://${path}`;
}

export type Playback = { duration: number; startedAt: number; stop: () => void };

/** Plays a take with its backing lined up the way the rapper heard it. */
export async function playTake(path: string, backing: Backing, backingAt: number, onEnd: () => void): Promise<Playback> {
  const ctx = audio();
  await ctx.resume();
  const voiceBuffer = await decodeAudioData(fileUri(path), ctx.sampleRate);
  const at = ctx.currentTime + 0.15;
  const voice = ctx.createBufferSource();
  voice.buffer = voiceBuffer;
  voice.connect(ctx.destination);
  voice.onended = () => onEnd();
  voice.start(at);
  const scheduled = playBacking(backing, at + Math.max(0, backingAt));
  return {
    duration: voiceBuffer.duration,
    startedAt: at,
    stop: () => {
      voice.onended = null;
      try {
        voice.stop();
      } catch {
        // Already ended.
      }
      scheduled.stop();
    },
  };
}

export async function peaks(path: string, count: number): Promise<number[]> {
  const buffer = await decodeAudioData(fileUri(path), 8000);
  const data = buffer.getChannelData(0);
  const size = Math.max(1, Math.floor(data.length / count));
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    let peak = 0;
    for (let j = i * size; j < (i + 1) * size && j < data.length; j++) peak = Math.max(peak, Math.abs(data[j]));
    out.push(peak);
  }
  const max = Math.max(...out, 1e-6);
  return out.map((p) => p / max);
}
