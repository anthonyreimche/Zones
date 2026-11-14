// The stage's GLSL (src/stage.ts) transcribed line for line into
// TypeScript, reading only what the shader reads: the bag's uniforms. Unit
// tests can't run GLSL; this checks that what bagPatch writes, evaluated the
// way the shader evaluates it, gives the module's result. Keep it in step
// with the shader.

import { D50_WHITE, LAB_CBRT_EPSILON, LAB_EPSILON, LAB_KAPPA, MAX_SIZE, MIN_SIZE, SRGB_TO_XYZ_D50, XYZ_D50_TO_SRGB, type Vec3 } from "../../src/model";
import { qualified } from "../../src/params";

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
const step = (edge: number, x: number) => (x < edge ? 0 : 1);
const mix = (a: number, b: number, t: number) => a * (1 - t) + b * t;

const decode = (y: number) => {
  const a = Math.abs(y);
  return Math.sign(y) * mix(a / 12.92, Math.pow((a + 0.055) / 1.055, 2.4), step(0.04045, a));
};
const encode = (x: number) => {
  const a = Math.abs(x);
  return Math.sign(x) * mix(a * 12.92, 1.055 * Math.pow(a, 1 / 2.4) - 0.055, step(0.0031308, a));
};
const f = (t: number) => (t > LAB_EPSILON ? Math.pow(t, 1 / 3) : (LAB_KAPPA * t + 16) / 116);
const fInv = (v: number) => (v > LAB_CBRT_EPSILON ? v * v * v : (116 * v - 16) / LAB_KAPPA);

const mul = (m: readonly number[], v: readonly number[]): Vec3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];

function lab(rgb: Vec3): Vec3 {
  const x = mul(SRGB_TO_XYZ_D50, rgb);
  const r = [x[0] / D50_WHITE[0], x[1] / D50_WHITE[1], x[2] / D50_WHITE[2]];
  const fr = r.map(f);
  return [116 * fr[1] - 16, 500 * (fr[0] - fr[1]), 200 * (fr[1] - fr[2])];
}

function rgbOf(p: Vec3): Vec3 {
  const fy = (p[0] + 16) / 116;
  const fx = p[1] / 500 + fy;
  const fz = fy - p[2] / 200;
  return mul(XYZ_D50_TO_SRGB, [fInv(fx) * D50_WHITE[0], fInv(fy) * D50_WHITE[1], fInv(fz) * D50_WHITE[2]]);
}

const num = (bag: Readonly<Record<string, unknown>>, key: "size" | "active" | "rzscale"): number => {
  const v = bag[qualified(key)];
  if (typeof v !== "number") throw new Error(`no ${key} in the bag`);
  return v;
};

/** The inline block on one display-encoded pixel, with the bag's uniforms. */
export function shaderPixel(bag: Readonly<Record<string, unknown>>, c: readonly number[]): Vec3 {
  if (num(bag, "active") === 0) return [c[0], c[1], c[2]];
  const zoneMap = bag[qualified("zoneMap")];
  if (!Array.isArray(zoneMap)) throw new Error("no zoneMap in the bag");
  const pix = lab([decode(c[0]), decode(c[1]), decode(c[2])]);
  const top = clamp(num(bag, "size"), MIN_SIZE, MAX_SIZE) - 2;
  const v = Math.fround(pix[0] * num(bag, "rzscale"));
  const zone = Math.trunc(v > 0 ? (v < top ? v : top) : 0);
  const row = Math.floor(zone / 2);
  const line = (zone & 1) === 0 ? [zoneMap[4 * row], zoneMap[4 * row + 1]] : [zoneMap[4 * row + 2], zoneMap[4 * row + 3]];
  const gain = (zone > 0 ? line[1] / pix[0] : 0) + line[0];
  const out = rgbOf([pix[0] * gain, pix[1] * gain, pix[2] * gain]);
  return [encode(out[0]), encode(out[1]), encode(out[2])];
}
