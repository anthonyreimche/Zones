// The zone highlight on the photo: a view aid that tints the pixels whose
// lightness, after the zones, falls in one band. It never reaches the edit,
// so it is driven by view values alone and stays in the live view only.

import { describe, expect, it } from "vitest";
import { SRGB_TO_XYZ_D50, encodePerceptual, lightnessOfLinear } from "../src/model";
import { STAGE_ID } from "../src/params";
import { glslLiteral } from "../src/stage";
import { BAND_KEY, HIGHLIGHT, VIEW_STAGE_ID, highlightPixel, viewStage } from "../src/view";

const stage = viewStage();
const glsl = `${stage.helpers ?? ""}\n${stage.glsl}`;

describe("viewStage", () => {
  it("is a view aid right after the zones, in the same display values", () => {
    expect(stage.id).toBe(VIEW_STAGE_ID);
    expect(VIEW_STAGE_ID.startsWith("zones.")).toBe(true);
    expect(stage.viewOnly).toBe(true);
    expect(stage.phase).toBe("display-adjust");
    expect(stage.after).toEqual([STAGE_ID]);
    expect(stage.priority).toBe(99);
    expect(stage.space).toEqual({ encoding: "perceptual" });
    expect(stage.mask).toBeUndefined();
  });

  it("is off at its default, without dormancy, so turning it on builds no program", () => {
    expect(stage.uniforms).toEqual([{ key: "band", glslType: "vec4", default: [0, 0, 0, 0] }]);
    expect(BAND_KEY).toBe(`${VIEW_STAGE_ID}.band`);
    expect(stage.dormantWhen).toBeUndefined();
    expect(stage.glsl).toMatch(/if \(band\.z > 0\.5\)/);
  });

  it("measures lightness with the zones' own Y row, and reads no texture", () => {
    for (const v of SRGB_TO_XYZ_D50.slice(3, 6)) expect(glsl).toContain(glslLiteral(v));
    expect(glsl).not.toMatch(/texture/);
    expect(glsl).not.toMatch(/clamp|saturate|min\(/);
  });

  it("uses helper names of its own, apart from the zones stage's", () => {
    const names = [...(stage.helpers ?? "").matchAll(/^\w+ (\w+)\(/gm)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name.startsWith("zv")).toBe(true);
  });
});

describe("highlightPixel", () => {
  const grey = (L: number): number[] => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (lightnessOfLinear(mid, mid, mid) < L) lo = mid;
      else hi = mid;
    }
    return [0, 0, 0].map(() => encodePerceptual(lo));
  };

  it("tints a pixel inside the band and leaves one outside it as it was", () => {
    const inside = grey(45);
    const outside = grey(55);
    const band = [40, 50, 1, 0];
    expect(highlightPixel(band, outside)).toEqual(outside);
    const lit = highlightPixel(band, inside);
    lit.forEach((v, i) => expect(v).toBeCloseTo(inside[i] + HIGHLIGHT.amount * (HIGHLIGHT.colour[i] - inside[i]), 6));
  });

  it("does nothing while off", () => {
    const px = grey(45);
    expect(highlightPixel([40, 50, 0, 0], px)).toEqual(px);
  });

  it("keeps values past white unclipped", () => {
    const bright = [1.4, 1.4, 1.4];
    const lit = highlightPixel([90, 1e4, 1, 0], bright);
    expect(lit[0]).toBeGreaterThan(1);
  });
});
