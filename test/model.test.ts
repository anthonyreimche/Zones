// The model against the C reference (darktable's zonesystem.c compiled by
// gcc): the zone map, the precomputed lines and every mapped Lab pixel bit
// for bit; the full RGB path through the pipe's Lab to float rounding.

import { describe, expect, it } from "vitest";
import {
  DEFAULT_PARAMS,
  NO_MARKER,
  decodePerceptual,
  encodePerceptual,
  isIdle,
  labFromLinear,
  lightnessOfLinear,
  linearFromLab,
  mapLightness,
  mapping,
  multiplier,
  processLab,
  processPixel,
  zoneMap,
  zoneOf,
} from "../src/model";
import { VECTORS, paramsOf } from "./support/vectors";

const withMarkers = (size: number, markers: Record<number, number>) => {
  const zones = [...DEFAULT_PARAMS.zones];
  for (const [k, v] of Object.entries(markers)) zones[Number(k)] = v;
  return { size, zones };
};

describe("against the C reference", () => {
  it.each(VECTORS.cases.map((c) => [c.name, c] as const))("%s: zone map, scales and offsets", (_name, c) => {
    const p = paramsOf(c);
    expect(zoneMap(p)).toEqual(c.zonemap);
    const m = mapping(p);
    expect(m.rzscale).toBe(c.rzscale);
    expect(m.scale).toEqual(c.scale);
    expect(m.offset).toEqual(c.offset);
  });

  it.each(VECTORS.cases.map((c) => [c.name, c] as const))("%s: every Lab pixel bit for bit", (_name, c) => {
    const m = mapping(paramsOf(c));
    let mismatches = 0;
    for (let i = 0; i < VECTORS.lab.length; i += 4) {
      const out = processLab(m, VECTORS.lab.slice(i, i + 3));
      for (let ch = 0; ch < 3; ch++) if (!Object.is(out[ch], c.labOut[i + ch])) mismatches++;
    }
    expect(mismatches).toBe(0);
  });

  it.each(VECTORS.cases.map((c) => [c.name, c] as const))("%s: linear Rec.709 through the pipe's Lab", (_name, c) => {
    const p = paramsOf(c);
    const m = mapping(p);
    let worst = 0;
    for (let i = 0; i < VECTORS.rgb.length; i += 4) {
      const lab = labFromLinear(VECTORS.rgb.slice(i, i + 3));
      const zs = multiplier(m, lab[0]);
      const rgb = linearFromLab([lab[0] * zs, lab[1] * zs, lab[2] * zs]);
      for (let ch = 0; ch < 3; ch++) {
        const want = c.rgbOut[i + ch];
        worst = Math.max(worst, Math.abs(rgb[ch] - want) / Math.max(1, Math.abs(want)));
      }
    }
    expect(worst).toBeLessThan(2e-5);
  });
});

describe("the zone map", () => {
  it("spreads unplaced borders evenly between placed ones", () => {
    const map = zoneMap(withMarkers(6, { 3: 0.9 }));
    expect(map.map((v) => +v.toFixed(6))).toEqual([0, 0.3, 0.6, 0.9, 0.95, 1]);
  });

  it("ignores markers at the ends and past the last border", () => {
    const plain = zoneMap(withMarkers(8, {}));
    expect(zoneMap(withMarkers(8, { 0: 0.4, 7: 0.2, 9: 0.5 }))).toEqual(plain);
  });

  it("is idle only while no interior border holds a marker", () => {
    expect(isIdle(DEFAULT_PARAMS)).toBe(true);
    expect(isIdle(withMarkers(10, { 0: 0.3, 9: 0.9, 12: 0.5 }))).toBe(true);
    expect(isIdle(withMarkers(10, { 4: 4 / 9 }))).toBe(false);
  });
});

describe("process", () => {
  const m = mapping(withMarkers(10, { 5: 0.65 }));

  it("maps each zone's input range onto its mapped range", () => {
    const map = zoneMap(withMarkers(10, { 5: 0.65 }));
    for (let k = 1; k < 9; k++) {
      const L = (100 * k) / 9 + 1e-3;
      expect(mapLightness(m, L)).toBeCloseTo(100 * map[k] + (map[k + 1] - map[k]) * 9 * 1e-3, 3);
    }
  });

  it("puts negative and NaN lightness in zone 0 and extrapolates past white", () => {
    expect(zoneOf(m, -5)).toBe(0);
    expect(zoneOf(m, Number.NaN)).toBe(0);
    expect(zoneOf(m, 250)).toBe(8);
    expect(mapLightness(m, -5)).toBeCloseTo(-5 * m.scale[0], 5);
    expect(mapLightness(m, 120)).toBeCloseTo(120 * m.scale[8] + m.offset[8], 3);
    const [L, a, b] = processLab(m, [Number.NaN, 1, 1]);
    expect(L).toBeNaN();
    expect([a, b]).toEqual([m.scale[0], m.scale[0]]);
  });

  it("scales a and b with L, so C*/L* holds", () => {
    const [L, a, b] = processLab(m, [60, 20, -10]);
    expect(a / L).toBeCloseTo(20 / 60, 6);
    expect(b / L).toBeCloseTo(-10 / 60, 6);
  });
});

describe("the display path", () => {
  it("leaves the pixel exactly as it came while idle", () => {
    const c = [0.31, -0.02, 1.4];
    expect(processPixel(DEFAULT_PARAMS, c)).toEqual(c);
  });

  it("round-trips the encoding and the Lab conversion", () => {
    for (const v of [-0.3, 0, 0.002, 0.5, 1, 2.2]) expect(encodePerceptual(decodePerceptual(v))).toBeCloseTo(v, 12);
    const rgb = [0.2, 0.7, 1.3];
    linearFromLab(labFromLinear(rgb)).forEach((v, i) => expect(v).toBeCloseTo(rgb[i], 12));
  });

  it("brightens the middle tones when the middle border goes up", () => {
    const p = withMarkers(10, { 5: 0.65 });
    const grey = 0.45;
    const [r, g, b] = processPixel(p, [grey, grey, grey]);
    expect(r).toBeGreaterThan(grey);
    expect(r).toBeCloseTo(g, 5);
    expect(g).toBeCloseTo(b, 5);
  });

  it("measures L* from linear Rec.709", () => {
    expect(lightnessOfLinear(1, 1, 1)).toBeCloseTo(labFromLinear([1, 1, 1])[0], 9);
    expect(lightnessOfLinear(0.18, 0.18, 0.18)).toBeCloseTo(49.496, 2);
  });

  it("keeps NO_MARKER as darktable's -1", () => {
    expect(NO_MARKER).toBe(-1);
  });
});
