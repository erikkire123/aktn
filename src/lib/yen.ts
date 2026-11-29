/**
 * Yen pricing.
 * The Yen products in the "yen" category are the SET AMOUNTS (1k, 10k, 100k, 1m, 2.5m).
 * Custom amounts are priced on a sliding scale between those set amounts
 * (linear between neighbours, rounded up to whole Robux), so:
 *  - set amounts always cost exactly their listed price
 *  - more Yen never costs less than fewer Yen
 *  - editing a set amount's price in the dashboard updates the whole scale.
 */
export interface YenPreset {
  amount: number;
  price: number;
}

export const YEN_MIN = 1_000;
export const YEN_MAX = 10_000_000;
export const YEN_STEP = 1_000;

export function snapYen(n: number) {
  if (!Number.isFinite(n)) return YEN_MIN;
  return Math.min(YEN_MAX, Math.max(YEN_MIN, Math.round(n / YEN_STEP) * YEN_STEP));
}

export function yenPrice(amount: number, presets: YenPreset[]): number {
  const list = presets.filter((p) => p.amount > 0 && p.price >= 0).sort((a, b) => a.amount - b.amount);
  if (!list.length || amount <= 0) return 0;
  const exact = list.find((p) => p.amount === amount);
  if (exact) return exact.price;
  const first = list[0];
  const last = list[list.length - 1];
  let raw: number;
  if (amount < first.amount) raw = (amount / first.amount) * first.price;
  else if (amount > last.amount) raw = (amount / last.amount) * last.price;
  else {
    const hi = list.findIndex((p) => p.amount > amount);
    const a = list[hi - 1];
    const b = list[hi];
    raw = a.price + ((amount - a.amount) / (b.amount - a.amount)) * (b.price - a.price);
  }
  return Math.max(1, Math.ceil(raw - 1e-9));
}

/** Parses "150k", "1.5m", "2,500,000", "250000" → number of Yen. */
export function parseYen(input: string): number | null {
  const s = input.trim().toLowerCase().replace(/[,\s¥]/g, "");
  const m = s.match(/^(\d+(?:\.\d+)?)([km]?)$/);
  if (!m) return null;
  const n = parseFloat(m[1]) * (m[2] === "m" ? 1_000_000 : m[2] === "k" ? 1_000 : 1);
  return Number.isFinite(n) ? n : null;
}

/** Log-scale slider helpers (0..1000 ↔ YEN_MIN..YEN_MAX). */
const LMIN = Math.log10(YEN_MIN);
const LMAX = Math.log10(YEN_MAX);
export const sliderToYen = (v: number) => snapYen(10 ** (LMIN + (v / 1000) * (LMAX - LMIN)));
export const yenToSlider = (n: number) => Math.round(((Math.log10(Math.max(YEN_MIN, n)) - LMIN) / (LMAX - LMIN)) * 1000);
