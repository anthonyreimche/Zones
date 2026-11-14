// The zone preview: the photo's lightness, blurred and posterized into zones,
// with the hovered zone in yellow.

import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS, lightnessOfLinear, mapLightness, mapping, type Params } from "../src/model";
import {
  BLUR_SIGMA_FULL,
  blurSigma,
  gaussianBlur,
  lightnessFrame,
  outputLightness,
  zoneIndices,
  zonePixels,
} from "../src/preview";

const frameOf = (width: number, height: number, rgb: (x: number, y: number) => number): { data: Float32Array; width: number; height: number } => {
  const data = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const v = rgb(x, y);
      data.set([v, v, v, 1], 4 * (y * width + x));
    }
  return { data, width, height };
};

describe("lightnessFrame", () => {
  it("measures L* per pixel at or below the long edge it is asked for", () => {
    const f = lightnessFrame(frameOf(8, 4, (x) => (x < 4 ? 0.18 : 1)), 8);
    expect([f.width, f.height]).toEqual([8, 4]);
    expect(f.L[0]).toBeCloseTo(lightnessOfLinear(0.18, 0.18, 0.18), 5);
    expect(f.L[7]).toBeCloseTo(100, 4);
  });

  it("averages linear light into a smaller frame", () => {
    const f = lightnessFrame(frameOf(8, 4, (x) => (x % 2 ? 0.5 : 0.1)), 4);
    expect([f.width, f.height]).toEqual([4, 2]);
    expect(f.L[0]).toBeCloseTo(lightnessOfLinear(0.3, 0.3, 0.3), 4);
  });
});

describe("blur", () => {
  it("is 20 pixels of the full-size photo, scaled to the frame", () => {
    expect(BLUR_SIGMA_FULL).toBe(20);
    expect(blurSigma(300, 6000)).toBeCloseTo(1, 9);
  });

  it("keeps a flat field and clamps to 0..100", () => {
    const flat = new Float32Array(30).fill(42);
    expect([...gaussianBlur(flat, 6, 5, 2)].every((v) => Math.abs(v - 42) < 1e-4)).toBe(true);
    const over = new Float32Array(30).fill(130);
    expect([...gaussianBlur(over, 6, 5, 2)].every((v) => v === 100)).toBe(true);
  });

  it("spreads an edge, preserving the mean", () => {
    const edge = new Float32Array(40).map((_, i) => (i % 40 < 20 ? 0 : 80));
    const out = gaussianBlur(edge, 40, 1, 3);
    expect(out[19]).toBeGreaterThan(0);
    expect(out[20]).toBeLessThan(80);
    expect(out.reduce((a, b) => a + b, 0) / 40).toBeCloseTo(40, 3);
  });
});

describe("zones", () => {
  it("posterizes lightness into the zone indices, the top zone holding white and above", () => {
    const L = new Float32Array([-3, 0, 11.2, 50, 99.9, 100, 140]);
    expect([...zoneIndices(L, 10)]).toEqual([0, 0, 1, 4, 8, 8, 8]);
  });

  it("draws each zone grey 255·index/(n−1), and the hovered one yellow", () => {
    const idx = new Uint8Array([0, 4, 8]);
    const px = zonePixels(idx, 10, 4);
    expect([...px.slice(0, 4)]).toEqual([0, 0, 0, 255]);
    expect([...px.slice(4, 8)]).toEqual([255, 255, 0, 255]);
    expect([...px.slice(8, 12)]).toEqual([226, 226, 226, 255]);
    expect([...zonePixels(idx, 10, -1).slice(4, 8)]).toEqual([113, 113, 113, 255]);
  });

  it("maps each pixel's lightness through the zones for the output", () => {
    const p: Params = { size: 10, zones: DEFAULT_PARAMS.zones.map((v, k) => (k === 5 ? 0.65 : v)) };
    const m = mapping(p);
    const L = new Float32Array([10, 40, 70]);
    expect([...outputLightness(L, m)]).toEqual([...L].map((l) => mapLightness(m, l)));
  });
});
