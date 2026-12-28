// The road lamp blinks, is out for some seconds and comes on again: soon after the start, then now and then.
import { settings } from './settings';

const { firstTime, pause, out } = settings.lamp;
const between = ([min, max]: readonly [number, number]) => min + Math.random() * (max - min);

/** Returns a function: seconds since the start -> how much the lamp is out, 0..1 */
export function makeLamp() {
  let next = between(firstTime);
  let blinks: { from: number; to: number; dark: number }[] = [];
  let end = 0;

  return (t: number) => {
    if (!blinks.length && t > next) {
      const length = between(out);
      blinks = [
        { from: 0, to: 0.07, dark: 0.8 },
        { from: 0.16, to: 0.22, dark: 0.5 },
        { from: 0.75, to: 0.84, dark: 0.9 },
        { from: 0.95, to: length, dark: 1 },
        { from: length + 0.1, to: length + 0.2, dark: 0.9 },
        { from: length + 0.45, to: length + 0.5, dark: 0.6 },
      ].map(({ from, to, dark }) => ({ from: from + t, to: to + t, dark }));
      end = t + length + 0.5;
    }
    if (blinks.length && t > end) {
      blinks = [];
      next = t + between(pause);
    }
    return blinks.find(({ from, to }) => t >= from && t < to)?.dark ?? 0;
  };
}
