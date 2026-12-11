// Every moving part of the page is a pure function of a time value. These hooks supply that value on the
// interactive page; the film route supplies it from the frame being rendered.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

/** How far `x` is through [from, to], clamped to 0..1. */
export function span(x: number, from: number, to: number): number {
  return to <= from ? (x >= to ? 1 : 0) : clamp01((x - from) / (to - from));
}

export function easeOut(p: number): number {
  return 1 - Math.pow(1 - clamp01(p), 3);
}

export function easeInOut(p: number): number {
  const x = clamp01(p);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function lerp(a: number, b: number, p: number): number {
  return a + (b - a) * p;
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** True once the element has come into view. */
export function useSeen<T extends Element>(threshold = 0.35): [RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || seen) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [seen, threshold]);
  return [ref, seen];
}

export interface Clock {
  /** The position, in the unit `rate` counts per second. */
  value: number;
  playing: boolean;
  play: () => void;
  pause: () => void;
  seek: (value: number) => void;
}

/** A position that advances by `rate` units a second while playing and stops at `end`. */
export function useClock(end: number, rate: number, start = 0): Clock {
  const [value, setValue] = useState(start);
  const [playing, setPlaying] = useState(false);
  const position = useRef(start);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const next = Math.min(end, position.current + ((now - last) / 1000) * rate);
      last = now;
      position.current = next;
      setValue(next);
      if (next >= end) {
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, end, rate]);

  const seek = useCallback(
    (next: number) => {
      const bounded = Math.max(0, Math.min(end, next));
      position.current = bounded;
      setValue(bounded);
    },
    [end],
  );
  const play = useCallback(() => {
    if (position.current >= end) {
      position.current = 0;
      setValue(0);
    }
    setPlaying(true);
  }, [end]);
  const pause = useCallback(() => setPlaying(false), []);
  return { value, playing, play, pause, seek };
}
