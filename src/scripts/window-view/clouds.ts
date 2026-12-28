// How much of the moonlight the clouds take: the same clouds as in clouds.glsl, counted over the disc of the
// moon without asking the graphics card. A change of the clouds there must be repeated here.
import { settings } from './settings';

const { moon, cloudPace, moonlightLoss } = settings;

const fract = (v: number) => v - Math.floor(v);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const smoothstep = (a: number, b: number, v: number) => {
  const k = Math.min(Math.max((v - a) / (b - a), 0), 1);
  return k * k * (3 - 2 * k);
};

// Rounded like in the shader, or the clouds differ
const f32 = Math.fround;
const K = f32(0.1031);
const G = f32(33.33);

function hash(x: number, y: number) {
  let a = f32(fract(f32(x * K)));
  let b = f32(fract(f32(y * K)));
  const d = f32(f32(f32(a * f32(b + G)) + f32(b * f32(a + G))) + f32(a * f32(a + G)));
  a = f32(a + d);
  b = f32(b + d);
  return fract(f32(f32(a + b) * a));
}

function noise(x: number, y: number) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const f = smoothstep(0, 1, x - i);
  const g = smoothstep(0, 1, y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), f), mix(hash(i, j + 1), hash(i + 1, j + 1), f), g);
}

const fbm = (x: number, y: number) =>
  0.57 * noise(x, y) + 0.28 * noise(x * 2.1 + 17, y * 2.1 + 17) + 0.15 * noise(x * 4.3 + 31, y * 4.3 + 31);

function fine(x: number, y: number) {
  let v = 0;
  let a = 0.5;
  for (let i = 0; i < 6; i++) {
    v += a * noise(x, y);
    [x, y] = [1.6 * x - y + 7.3, x + 1.6 * y + 7.3];
    a *= 0.52;
  }
  return v;
}

function haze(x: number, y: number, t: number) {
  return 0.1 + 0.55 * smoothstep(0.36, 0.8, fbm((x + 1.1 * t) / 46, (y + 0.1 * x) / 15 + t * 0.006));
}

function torn(x: number, y: number, t: number) {
  const p = (x + 4.2 * t) / 21;
  const q = (y + 0.14 * x) / 9;
  const bendX = noise(p * 1.7 - 0.05 * t, q * 1.7 + 0.03 * t) - 0.5;
  const bendY = noise(p * 1.7 + 5.2, q * 1.7 + 1.3 - 0.04 * t) - 0.5;
  const big = noise(p * 0.42 + 40, q * 0.38 + 0.015 * t);
  const s = fine(p + 0.55 * bendX, q + 0.55 * bendY) + 0.55 * (big - 0.5);
  return 2.6 * smoothstep(0.44, 1.02, s) ** 1.35;
}

function scraps(x: number, y: number, t: number) {
  const p = (x + 7.5 * t) / 17;
  const q = (y + 0.08 * x) / 6.5 + 60;
  const bend = 0.5 * (noise(p * 2 + 0.06 * t, q * 2 + 0.06 * t) - 0.5);
  const s = fine(p + bend, q + bend) + 0.75 * (noise(p * 0.3 + 9, q * 0.35 + 9) - 0.5);
  return 1.2 * smoothstep(0.64, 1.12, s) ** 1.2;
}

function veil(time: number) {
  const t = time * cloudPace;
  const above = 358 - moon.y;
  let v = 0;
  for (let i = 0; i < 7; i++) {
    const r = i < 6 ? 0.62 * moon.radius : 0;
    const k = (above - r * Math.sin(i * 1.0472)) / above;
    const x = moon.x + (r * Math.cos(i * 1.0472)) / k;
    const y = moon.y - above * Math.log(k);
    v += (haze(x, y, t) + torn(x, y, t) + 0.8 * scraps(x, y, t)) / 7;
  }
  return v;
}

/** 0..moonlightLoss; the mean of 2.6 s, so that the room never flickers */
export function moonlightLost(t: number) {
  let v = 0;
  for (let i = -2; i <= 2; i++) v += veil(t + i * 0.65) / 5;
  return moonlightLoss * smoothstep(0.35, 1.5, v);
}
