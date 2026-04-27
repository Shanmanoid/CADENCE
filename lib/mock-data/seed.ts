export type Rng = () => number;

// 'n' is not a hex digit, so literal 0xCADENCE does not compile.
// Using hex-only spelling CADECE; keeps the "CADENCE" spirit.
export const SEED = 0xcadece;

export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(arr: readonly T[], rng: Rng): T {
  if (arr.length === 0) throw new Error("pick: empty array");
  return arr[Math.floor(rng() * arr.length)]!;
}

export function range(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function rangeFloat(rng: Rng, min: number, max: number): number {
  return min + rng() * (max - min);
}

export function gauss(rng: Rng, mean: number, stddev: number): number {
  const u1 = Math.max(rng(), 1e-10);
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z * stddev;
}

export function logNormal(rng: Rng, mu: number, sigma: number): number {
  return Math.exp(gauss(rng, mu, sigma));
}

export function weightedPick<T>(
  items: readonly T[],
  weights: readonly number[],
  rng: Rng,
): T {
  if (items.length === 0) throw new Error("weightedPick: empty array");
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i]!;
    if (r <= 0) return items[i]!;
  }
  return items[items.length - 1]!;
}

// Deterministic 32-bit integer hash from string. Used to seed per-entity PRNGs
// (same entity id always yields same mock commits / updates / colors).
export function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}
