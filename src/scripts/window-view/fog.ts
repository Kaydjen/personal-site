// Torn patches for the mist: a grey picture that repeats without a seam.
export const FOG_SIZE = 256;

const smooth = (v: number) => v * v * (3 - 2 * v);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const wrap = (v: number, period: number) => ((v % period) + period) % period;

export function makeFog(): Uint8Array {
  const random = new Float32Array(4096).map((_, i) => {
    const v = Math.sin(i * 127.1 + 3.7) * 43758.5453;
    return v - Math.floor(v);
  });
  const cell = (x: number, y: number, period: number, octave: number) =>
    random[(wrap(x, period) * 61 + wrap(y, period) * 509 + octave * 977) & 4095];
  const layer = (x: number, y: number, period: number, octave: number) => {
    const i = Math.floor(x * period);
    const j = Math.floor(y * period);
    const f = smooth(x * period - i);
    const g = smooth(y * period - j);
    return mix(
      mix(cell(i, j, period, octave), cell(i + 1, j, period, octave), f),
      mix(cell(i, j + 1, period, octave), cell(i + 1, j + 1, period, octave), f),
      g,
    );
  };

  const total = FOG_SIZE * FOG_SIZE;
  const values = new Float32Array(total);
  let mean = 0;
  for (let i = 0; i < total; i++) {
    const x0 = (i % FOG_SIZE) / FOG_SIZE;
    const y0 = Math.floor(i / FOG_SIZE) / FOG_SIZE;
    const x = x0 + 0.16 * (layer(x0, y0, 5, 7) - 0.5);
    const y = y0 + 0.16 * (layer(x0, y0, 5, 8) - 0.5);
    for (let octave = 0, period = 4, a = 0.5; octave < 5; octave++, period *= 2, a *= 0.52) {
      values[i] += a * layer(x, y, period, octave);
    }
    mean += values[i] / total;
  }

  // Every row gets the same mean: the wind goes along the rows, a light row would hang in one place
  for (let y = 0; y < FOG_SIZE; y++) {
    const row = values.subarray(y * FOG_SIZE, (y + 1) * FOG_SIZE);
    const extra = row.reduce((a, b) => a + b) / FOG_SIZE - mean;
    for (let x = 0; x < FOG_SIZE; x++) row[x] -= extra;
  }

  let variance = 0;
  for (const v of values) variance += (v - mean) ** 2 / total;
  const deviation = Math.sqrt(variance);
  return Uint8Array.from(values, (v) => Math.min(Math.max(0.5 + ((v - mean) / deviation) * 0.19, 0), 1) * 255);
}
