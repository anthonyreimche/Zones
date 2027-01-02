// A stage runs on every photo, so at its defaults it must leave the image as
// it was. Unit tests can't run GLSL (test:gpu does, on the real renderer);
// these hold the parts that make the idle stage a no-op, its place in the
// pipeline, the uniforms the bag binds, its cost per pixel, and the shader's
// arithmetic through a line-for-line transcription.

import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS, MAX_SIZE, NO_MARKER, ZONE_SLOTS, processPixel, type Params } from "../src/model";
import { MAP_ROWS, STAGE_ID, STAGE_KEYS, ZONE_ROWS, bagPatch, qualified, stageValues, type StageKey } from "../src/params";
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

  it("declares one uniform per key, defaulting to the defaults' values", () => {
    expect(stage.uniforms.map((u) => u.key)).toEqual([...STAGE_KEYS]);
    const values = stageValues(DEFAULT_PARAMS);
    for (const u of stage.uniforms) expect(u.default).toEqual(values[qualified(u.key as StageKey)]);
  });

  it("has core derive the lines from the borders on every frame, rather than keep them as the photo's own", () => {
    expect(stage.uniforms.filter((u) => u.derived).map((u) => u.key)).toEqual(["active", "rzscale", "zoneMap"]);
    expect(stage.uniforms.filter((u) => u.computed)).toEqual([]);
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
    expect(stageValues(DEFAULT_PARAMS)[qualified("active")]).toBe(0);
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
    for (const key of STAGE_KEYS) expect(locals).not.toContain(key);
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
    const bag = stageValues(p);
    let worst = 0;
    for (const c of grid) {
      const want = processPixel(p, c);
      const got = shaderPixel(bag, c);
      for (let ch = 0; ch < 3; ch++) worst = Math.max(worst, Math.abs(got[ch] - want[ch]) / Math.max(1, Math.abs(want[ch])));
    }
    expect(worst).toBeLessThan(1e-6);
  });

  it("passes the pixel through while idle", () => {
    const bag = stageValues(DEFAULT_PARAMS);
    expect(shaderPixel(bag, [0.3, 1.2, -0.1])).toEqual([0.3, 1.2, -0.1]);
  });

  it("reads a bag without markers past the count as the same map", () => {
    const zones = [...DEFAULT_PARAMS.zones];
    zones[5] = 0.7;
    const p = { size: 8, zones };
    expect(shaderPixel(stageValues(p), [0.4, 0.4, 0.4])).toEqual(shaderPixel(stageValues({ ...p, zones: zones.map((v, k) => (k >= 7 ? NO_MARKER : v)) }), [0.4, 0.4, 0.4]));
  });
});

describe("what a frame of an edit draws", () => {
  const edit = (border: number, at: number): Params => ({
    ...DEFAULT_PARAMS,
    zones: DEFAULT_PARAMS.zones.map((z, k) => (k === border ? at : z)),
  });

  /** As core binds the stage: the bag's value or the default, the derived ones
   *  worked out from those. */
  function bound(bag: Readonly<Record<string, unknown>>): Record<string, unknown> {
    const values = Object.fromEntries(
      stage.uniforms.filter((u) => !u.derived).map((u) => [u.key, (bag[qualified(u.key as StageKey)] ?? u.default) as number | number[]]),
    );
    return Object.fromEntries(Object.entries({ ...values, ...stage.deriveUniforms?.(values) }).map(([k, v]) => [qualified(k as StageKey), v]));
  }

  /** Core's undo: the step's bag, over the values it was told the photo owns. */
  function undoTo(step: Readonly<Record<string, unknown>>, live: Readonly<Record<string, unknown>>): Record<string, unknown> {
    const owned = stage.uniforms.filter((u) => u.computed).map((u) => qualified(u.key as StageKey));
    return { ...Object.fromEntries(Object.entries(live).filter(([k]) => owned.includes(k))), ...step };
  }

  it("is the edit's lines, from the number of zones and the borders alone", () => {
    const p = edit(1, 0.5);
    expect(bound(bagPatch(p))).toEqual(stageValues(p));
    expect(bound(bagPatch(p))[qualified("active")]).toBe(1);
  });

  it("is the photo as it was once undo takes the last marker away", () => {
    const grey = [0.4, 0.4, 0.4];
    const first = bagPatch(edit(3, 0.2));
    const second = bagPatch({ ...edit(3, 0.2), zones: edit(3, 0.2).zones.map((z, k) => (k === 6 ? 0.8 : z)) });
    const one = undoTo(first, second);
    expect(shaderPixel(bound(one), grey)).toEqual(shaderPixel(stageValues(edit(3, 0.2)), grey));
    expect(shaderPixel(bound(undoTo({}, one)), grey)).toEqual(grey);
  });

  it("is the pasted edit's over another one's lines, and ignores the lines an older edit stored", () => {
    const pasted = { ...stageValues(edit(3, 0.2)), ...bagPatch(edit(6, 0.8)) };
    expect(bound(pasted)).toEqual(stageValues(edit(6, 0.8)));
  });
});
