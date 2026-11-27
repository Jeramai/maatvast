import { useCallback, useEffect, useRef, useState } from 'react';

import { audio, type Playback, peaks, playTake } from '@/audio/engine';
import type { Take } from '@/store/store';

export function usePlayback(take: Take | undefined, bars = 40) {
  const [wave, setWave] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(false);
  const playback = useRef<Playback | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const path = take?.path ?? null;

  useEffect(() => {
    if (!path) return;
    let live = true;
    peaks(path, bars)
      .then((p) => live && setWave(p))
      .catch(() => live && setError(true));
    return () => {
      live = false;
    };
  }, [path, bars]);

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    playback.current?.stop();
    playback.current = null;
    setPlaying(false);
    setProgress(0);
  }, []);

  const toggle = useCallback(async () => {
    if (playback.current) {
      stop();
      return;
    }
    if (!take?.path) return;
    try {
      const p = await playTake(take.path, take.backing, take.backingAt, stop);
      playback.current = p;
      setPlaying(true);
      timer.current = setInterval(() => {
        setProgress(Math.min(1, Math.max(0, (audio().currentTime - p.startedAt) / p.duration)));
      }, 50);
    } catch {
      setError(true);
    }
  }, [take, stop]);

  useEffect(() => stop, [stop]);

  return { wave, playing, progress, error, toggle };
}
