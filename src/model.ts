// The zone system's maths, in single precision as darktable runs it
// (libre-dt-lab src/iop/zonesystem.c, darktable's module un-deprecated).
// `fround` rounds after every C operation, so the zone map, the per-zone
// scale and offset, and each mapped Lab pixel equal the C's bit for bit
// (test/reference/vectors.json). The RGB ↔ Lab conversions around it are the
// pipe's, not the module's: they follow darktable's formulas in double
// precision, as the shader runs them in its own float.

const fround = Math.fround;

/** darktable's MAX_ZONE_SYSTEM_SIZE: the most zone borders. */
export const MAX_SIZE = 24;
/** The fewest zone borders the wheel allows. */
export const MIN_SIZE = 4;
export const DEFAULT_SIZE = 10;
/** The params' `zone[]` length, MAX_ZONE_SYSTEM_SIZE + 1. */
export const ZONE_SLOTS = MAX_SIZE + 1;
/** A border without a marker. */
export const NO_MARKER = -1;
/** The most zones: one fewer than borders. */
export const MAX_ZONES = MAX_SIZE - 1;

/** The number of zones between `size` borders. Edits and preferences store
 *  borders; the interface shows and takes zones. */
export const zonesOf = (size: number): number => size - 1;
/** The number of borders around `zones` zones. */
export const bordersOf = (zones: number): number => zones + 1;

export interface Params {
  /** The number of zone borders, MIN_SIZE to MAX_SIZE; there is one zone fewer. */
  size: number;
  /** A placed border's position (0 to 1) by border index, NO_MARKER where none
   *  is placed; ZONE_SLOTS long. Only indices 1 to size − 2 are read. */
  zones: readonly number[];
}

export const DEFAULT_PARAMS: Params = {
  size: DEFAULT_SIZE,
  zones: Array.from({ length: ZONE_SLOTS }, () => NO_MARKER),
};

export const isSize = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= MIN_SIZE && v <= MAX_SIZE;

export type Vec3 = [number, number, number];

/** True while no interior border holds a marker: the map is the identity
 *  (to float rounding in darktable; Safelight leaves the pixel alone). */
export function isIdle(p: Params): boolean {
  for (let k = 1; k < p.size - 1; k++) if (p.zones[k] !== NO_MARKER) return false;
  return true;
}

/** _iop_zonesystem_calculate_zonemap: each border's mapped position, 0 to 1. */
export function zoneMap(p: Params): number[] {
  const map = new Array<number>(p.size).fill(NO_MARKER);
  let steps = 0;
  let pk = 0;
  for (let k = 0; k < p.size; k++) {
    if (k > 0 && k < p.size - 1 && p.zones[k] === NO_MARKER) {
      steps++;
      continue;
    }
    map[k] = k === 0 ? 0 : k === p.size - 1 ? 1 : fround(p.zones[k]);
    for (let l = 1; l <= steps; l++) {
      const step = fround(fround(map[k] - map[pk]) / (steps + 1));
      map[pk + l] = fround(map[pk] + fround(step * l));
    }
    pk = k;
    steps = 0;
  }
  return map;
}

/** commit_params' precomputed lookup: `rzscale`, and per zone k the line
 *  L' = scale[k] · L + offset[k]. */
export interface Mapping {
  size: number;
  rzscale: number;
  scale: number[];
  offset: number[];
}

export function mapping(p: Params): Mapping {
  const map = zoneMap(p);
  const n = p.size;
  const scale: number[] = [];
  const offset: number[] = [];
  for (let k = 0; k < n - 1; k++) {
    scale.push(fround(fround(map[k + 1] - map[k]) * (n - 1)));
    offset.push(fround(100 * fround(fround((k + 1) * map[k]) - fround(k * map[k + 1]))));
  }
  return { size: n, rzscale: fround((n - 1) / 100), scale, offset };
}

/** The zone a lightness falls in: `(int) CLAMPS(L · rzscale, 0, size − 2)`.
 *  NaN and negative lightness land in zone 0, lightness past white in the last. */
export function zoneOf(m: Mapping, L: number): number {
  const v = fround(L * m.rzscale);
  const top = m.size - 2;
  return Math.trunc(v > 0 ? (v < top ? v : top) : 0);
}

/** process()'s multiplier for a pixel of lightness L. */
export function multiplier(m: Mapping, L: number): number {
  const rz = zoneOf(m, L);
  return fround((rz > 0 ? fround(m.offset[rz] / L) : 0) + m.scale[rz]);
}

/** process() on one Lab pixel: all three channels times the zone's multiplier. */
export function processLab(m: Mapping, lab: readonly number[]): Vec3 {
  const zs = multiplier(m, fround(lab[0]));
  return [fround(fround(lab[0]) * zs), fround(fround(lab[1]) * zs), fround(fround(lab[2]) * zs)];
}

/** The mapped lightness alone, for the preview. */
export function mapLightness(m: Mapping, L: number): number {
  const l = fround(L);
  return fround(l * multiplier(m, l));
}

// ── the pipe's Lab, D50 (colorspaces_inline_conversions.h) ───────────────────

/** darktable's `d50`. */
export const D50_WHITE: Vec3 = [0.9642, 1.0, 0.8249];

/** `sRGB_to_xyz_transposed` read row-major: linear Rec.709 → XYZ D50. */
export const SRGB_TO_XYZ_D50: readonly number[] = [
  0.4360747, 0.3850649, 0.1430804,
  0.2225045, 0.7168786, 0.0606169,
  0.0139322, 0.0971045, 0.7141733,
];

function invert3(m: readonly number[]): number[] {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    A / det, -(b * i - c * h) / det, (b * f - c * e) / det,
    B / det, (a * i - c * g) / det, -(a * f - c * d) / det,
    C / det, -(a * h - b * g) / det, (a * e - b * d) / det,
  ];
}

/** XYZ D50 → linear Rec.709: the exact inverse of SRGB_TO_XYZ_D50, so an
 *  untouched pixel's round trip is exact rather than through a second
 *  rounded table. */
export const XYZ_D50_TO_SRGB: readonly number[] = invert3(SRGB_TO_XYZ_D50);

export const LAB_EPSILON = 216 / 24389;
export const LAB_KAPPA = 24389 / 27;
/** lab_f_inv's threshold, darktable's 0.20689655172413796f. */
export const LAB_CBRT_EPSILON = Math.cbrt(LAB_EPSILON);

function mul3(m: readonly number[], v: readonly number[]): Vec3 {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

const labF = (t: number): number => (t > LAB_EPSILON ? Math.cbrt(t) : (LAB_KAPPA * t + 16) / 116);
const labFInv = (f: number): number => (f > LAB_CBRT_EPSILON ? f * f * f : (116 * f - 16) / LAB_KAPPA);

export function labFromLinear(rgb: readonly number[]): Vec3 {
  const xyz = mul3(SRGB_TO_XYZ_D50, rgb);
  const fx = labF(xyz[0] / D50_WHITE[0]);
  const fy = labF(xyz[1] / D50_WHITE[1]);
  const fz = labF(xyz[2] / D50_WHITE[2]);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function linearFromLab([L, a, b]: readonly number[]): Vec3 {
  const fy = (L + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;
  return mul3(XYZ_D50_TO_SRGB, [labFInv(fx) * D50_WHITE[0], labFInv(fy) * D50_WHITE[1], labFInv(fz) * D50_WHITE[2]]);
}

/** L* of a linear Rec.709 colour: Y is XYZ D50's, and D50's Y is 1. */
export function lightnessOfLinear(r: number, g: number, b: number): number {
  return 116 * labF(SRGB_TO_XYZ_D50[3] * r + SRGB_TO_XYZ_D50[4] * g + SRGB_TO_XYZ_D50[5] * b) - 16;
}

// ── the display encoding the stage reads (the host's sRGB curve, extended) ───

export function srgbToLinear(v: number): number {
  return v < 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

/** srgbToLinear on |v| with the sign put back and no ceiling. */
export function decodePerceptual(v: number): number {
  return Math.sign(v) * srgbToLinear(Math.abs(v));
}

/** The sRGB encoding on |v| with the sign put back and no ceiling. */
export function encodePerceptual(v: number): number {
  const a = Math.abs(v);
  return Math.sign(v) * (a < 0.0031308 ? a * 12.92 : 1.055 * Math.pow(a, 1 / 2.4) - 0.055);
}

/** The whole per-pixel path the stage runs on a display-encoded pixel. Idle
 *  params return the pixel as it came. */
export function processPixel(p: Params, c: readonly number[]): Vec3 {
  if (isIdle(p)) return [c[0], c[1], c[2]];
  const lab = labFromLinear(c.map(decodePerceptual));
  const zs = multiplier(mapping(p), lab[0]);
  const rgb = linearFromLab([lab[0] * zs, lab[1] * zs, lab[2] * zs]);
  return [encodePerceptual(rgb[0]), encodePerceptual(rgb[1]), encodePerceptual(rgb[2])];
}
