// Readings in the zone system's own numbering, zone 0 for black up to X for
// white with eleven zones, with the tenth of the zone a tone sits in, as a
// meter reads "V.4". And the band of lightness each zone covers in the
// finished display values, which is what the view's highlight compares.

import { zoneMap, type Params } from "./model";

/** Past black or white: a band end the highlight never reaches. */
export const OPEN_END = 1e4;

const NUMERALS: readonly [number, string][] = [
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Zone k in numerals; zone 0 is "0", as the zone system writes it. */
export function romanNumeral(k: number): string {
  if (k <= 0) return "0";
  let rest = k;
  let out = "";
  for (const [value, numeral] of NUMERALS)
    while (rest >= value) {
      out += numeral;
      rest -= value;
    }
  return out;
}

export interface ZoneReading {
  /** The zone, as the zones clamp it: 0 to size − 2. */
  zone: number;
  /** The tenth of the zone the tone sits in, 0 to 9; null past black or white. */
  tenth: number | null;
  /** −1 past black, 1 past white, else 0. */
  beyond: -1 | 0 | 1;
}

/** Where lightness L sits among `size` borders' zones. NaN reads as past
 *  black, where the zones put it. */
export function readZone(size: number, L: number): ZoneReading {
  const top = size - 2;
  const v = (L * (size - 1)) / 100;
  if (!(v >= 0)) return { zone: 0, tenth: null, beyond: -1 };
  if (v >= top + 1) return { zone: top, tenth: null, beyond: 1 };
  const zone = Math.min(Math.floor(v), top);
  return { zone, tenth: Math.min(9, Math.floor((v - zone) * 10)), beyond: 0 };
}

export function formatReading(r: ZoneReading): string {
  const numeral = romanNumeral(r.zone);
  if (r.beyond < 0) return `◀ ${numeral}`;
  if (r.beyond > 0) return `${numeral} ▶`;
  return `${numeral}.${r.tenth}`;
}

/** The lightness band, low inclusive, that zone `zone` covers in the display
 *  values after the zones: its even share with `output`, else the range its
 *  own tones are moved to. The first zone is open below black and the last
 *  past white, as the zones clamp. */
export function zoneBand(p: Params, zone: number, output: boolean): [number, number] {
  const n = p.size;
  const map = zoneMap(p);
  const lo = zone <= 0 ? -OPEN_END : output ? (100 * zone) / (n - 1) : 100 * map[zone];
  const hi = zone >= n - 2 ? OPEN_END : output ? (100 * (zone + 1)) / (n - 1) : 100 * map[zone + 1];
  return [lo, hi];
}
