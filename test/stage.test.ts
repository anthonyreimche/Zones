// A stage runs on every photo, so at its defaults it must leave the image as
// it was. Unit tests can't run GLSL (test:gpu does, on the real renderer);
// these hold the parts that make the idle stage a no-op, its place in the
// pipeline, the uniforms the bag binds, its cost per pixel, and the shader's
// arithmetic through a line-for-line transcription.

import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS, MAX_SIZE, NO_MARKER, ZONE_SLOTS, processPixel, type Params } from "../src/model";
import { MAP_ROWS, PARAM_KEYS, STAGE_ID, ZONE_ROWS, bagPatch, qualified } from "../src/params";
import { glslLiteral, zonesStage } from "../src/stage";
import { shaderPixel } from "./support/shader-mirror";
import { VECTORS, paramsOf } from "./support/vectors";

const stage = zonesStage();
const glsl = `${stage.helpers ?? ""}\n${stage.glsl}`;

/** core shader-compiler.ts hashStageId: a stage's uniform namespace. */
function hashStageId(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = ((h << 5) - h + id.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36).slice(0, 4);
}

describe("zonesStage", () => {
  it("sits in the display-referred section, after Tone Levels and ahead of the default-priority stages", () => {
    expect(stage.id).toBe(STAGE_ID);
    expect(stage.phase).toBe("display-adjust");
    expect(stage.after).toEqual(["tone-levels.levels"]);
    expect(stage.priority).toBe(99);
  });

  it("asks for the display values unclipped", () => {
    expect(stage.space).toEqual({ encoding: "perceptual" });
  });

  it("runs in masks and is a look in presets", () => {
    expect(stage.mask).toEqual({ maskable: true });
    expect(stage.presetScope).toBe("global");
  });

  it("declares one uniform per param, defaulting to the defaults' bag values", () => {
    expect(stage.uniforms.map((u) => u.key)).toEqual([...PARAM_KEYS]);
    const patch = bagPatch(DEFAULT_PARAMS);
    for (const u of stage.uniforms) expect(u.default).toEqual(patch[qualified(u.key as (typeof PARAM_KEYS)[number])]);
  });

  it("flags the lines worked out from the borders, so History ignores them", () => {
    const flagged = stage.uniforms.filter((u) => u.computed).map((u) => u.key);
    expect(flagged).toEqual(["active", "rzscale", "zoneMap"]);
  });

  it("lists the number of zones, one fewer than the borders it stores, where History and other tools show it", () => {
    const size = stage.uniforms.find((u) => u.key === "size");
    expect(size).toMatchObject({ label: "zones", default: 10, range: { min: 4, max: 24, step: 1 }, display: { offset: -1 } });
  });

  it("types the uniforms as the shader reads them, packed four floats a row", () => {
    const types = Object.fromEntries(stage.uniforms.map((u) => [u.key, [u.glslType, u.length]]));
    expect(types).toEqual({
      size: ["int", undefined],
      zones: ["vec4", ZONE_ROWS],
      active: ["int", undefined],
      rzscale: ["float", undefined],
      zoneMap: ["vec4", MAP_ROWS],
    });
    expect(4 * ZONE_ROWS).toBeGreaterThanOrEqual(ZONE_SLOTS);
    expect(2 * MAP_ROWS).toBeGreaterThanOrEqual(MAX_SIZE - 1);
  });

  // Every develop-program uniform shares one budget (MAX_FRAGMENT_UNIFORM_VECTORS,
  // 224 at WebGL 2's minimum), and each mask that uses the stage adds a copy.
  it("takes 22 uniform rows", () => {
    expect(stage.uniforms.reduce((sum, u) => sum + (u.length ?? 1), 0)).toBe(22);
  });

  it("is dormant, left out of the program, while no border holds a marker", () => {
    expect(stage.dormantWhen).toEqual({ active: 0 });
    expect(bagPatch(DEFAULT_PARAMS)[qualified("active")]).toBe(0);
    expect(glsl).toMatch(/if \(active != 0\)/);
  });

  // Per-draw texture fetches are what GPU hang watchdogs see. The zone system
  // is a per-pixel map: no prepass, no neighbour, no texture.
  it("reads no texture: no passes and no fetch in its GLSL", () => {
    expect(stage.passes ?? []).toEqual([]);
    expect(stage.textures ?? []).toEqual([]);
    expect(glsl).not.toMatch(/\btexture\s*\(|\btexelFetch\s*\(|\btextureLod\s*\(|\breadPrev|\bstageResult\b/);
  });

  it("writes no float literal without a decimal point", () => {
    for (const v of [1, 0, -2, 1e-7, 116, 24389 / 27]) expect(glslLiteral(v)).toMatch(/[.]/);
    expect(glsl).not.toMatch(/const float \w+ = -?\d+;/);
  });

  it("keeps the uniform keys clear of every local name", () => {
    const locals = [...glsl.matchAll(/\b(?:float|int|vec2|vec3|vec4|bool)\s+(\w+)\s*[=;(,)]/g)].map((m) => m[1]);
    for (const key of PARAM_KEYS) expect(locals).not.toContain(key);
  });

  it("has a uniform namespace no sibling stage shares", () => {
    const siblings = [
      "colour-zones.lab",
      "colour-correction.lab",
      "tone-levels.levels",
      "tone-equalizer.correction",
      "tone-equalizer.mask-view",
      "contrast-texture.detail",
      "safelight.tone-curve.curve",
    ];
    for (const id of siblings) expect(hashStageId(STAGE_ID)).not.toBe(hashStageId(id));
  });
});

describe("the shader's arithmetic, transcribed", () => {
  const grid: number[][] = [];
  for (const r of [-0.05, 0, 0.003, 0.2, 0.5, 0.8, 1, 1.3])
    for (const g of [0, 0.04, 0.45, 0.9, 1.1])
      for (const b of [-0.01, 0.1, 0.6, 1, 1.6]) grid.push([r, g, b]);

  it.each(VECTORS.cases.map((c) => [c.name, paramsOf(c)] as const))("%s: matches the model", (_name, p: Params) => {
    const bag = bagPatch(p);
    let worst = 0;
    for (const c of grid) {
      const want = processPixel(p, c);
      const got = shaderPixel(bag, c);
      for (let ch = 0; ch < 3; ch++) worst = Math.max(worst, Math.abs(got[ch] - want[ch]) / Math.max(1, Math.abs(want[ch])));
    }
    expect(worst).toBeLessThan(1e-6);
  });

  it("passes the pixel through while idle", () => {
    const bag = bagPatch(DEFAULT_PARAMS);
    expect(shaderPixel(bag, [0.3, 1.2, -0.1])).toEqual([0.3, 1.2, -0.1]);
  });

  it("reads a bag without markers past the count as the same map", () => {
    const zones = [...DEFAULT_PARAMS.zones];
    zones[5] = 0.7;
    const p = { size: 8, zones };
    expect(shaderPixel(bagPatch(p), [0.4, 0.4, 0.4])).toEqual(shaderPixel(bagPatch({ ...p, zones: zones.map((v, k) => (k >= 7 ? NO_MARKER : v)) }), [0.4, 0.4, 0.4]));
  });
});

describe("computed values for a photo never opened in Develop", () => {
  it("works the switch, scale and lines out from the size and borders alone", async () => {
    const zones = [...DEFAULT_PARAMS.zones];
    zones[1] = 0.5;
    const p: Params = { ...DEFAULT_PARAMS, zones };
    const full = bagPatch(p);
    const paramBag = { [qualified("size")]: full[qualified("size")], [qualified("zones")]: full[qualified("zones")] };
    const input = { photo: {} as never, paramBag, sourceSize: { width: 1, height: 1 }, readSourceSample: async () => null };
    expect(await stage.computeUniforms?.(input)).toEqual({
      active: full[qualified("active")],
      rzscale: full[qualified("rzscale")],
      zoneMap: full[qualified("zoneMap")],
    });
    expect(full[qualified("active")]).toBe(1);
    expect(await stage.computeUniforms?.({ ...input, paramBag: {} })).toMatchObject({ active: 0 });
  });
});
