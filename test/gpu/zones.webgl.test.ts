// The stage on the real renderer. Run via `npm run test:gpu` (run.cjs copies
// this file into a SafeLight checkout and runs it under its headless
// Chromium + SwiftShader rig). What the CPU suite cannot check:
//  • the stage passes the host's contract check without a warning;
//  • the GLSL compiles and links with the host's namespacing, under every
//    process version, beside every built-in stage;
//  • an idle edit leaves the frame exactly as it was;
//  • on the GPU's float, the zone lookup and the Lab round trip land on the
//    CPU model, which model.test.ts holds bit for bit to the module's C;
//  • a mask's copy applies its own zones where the mask covers, and nowhere
//    else.

import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS, NO_MARKER, processPixel, type Params } from "@zones/model";
import { bagPatch, resetPatch } from "@zones/params";
import { zonesStage } from "@zones/stage";
import { CURRENT_PROCESS_VERSION } from "@/catalog/process-version";
import { defaultMaskAdjustments, type Mask, type MaskComponent } from "@/catalog/types";
import { checkStageContract } from "@/extensions/stage-validation";
import type { ProcessingStageContribution } from "@/extensions/types";
import { derivedUniformEntries } from "@/rendering/stage-derived-uniforms";
import {
  OPEN_PROBE,
  builtinStages,
  floatImage,
  identityParams,
  rendererBuildError,
  withRenderer,
} from "@/rendering/webgl/webgl.test-support";

const W = 256;
const H = 48;
const AS_DRAWN = { encoding: "perceptual", primaries: "rec709" } as const;

/** Linear Rec.709: six bands of eight rows (grey, warm, cool, saturated red,
 *  green and blue), each a ramp from deep shadow to past white. */
const SCENE = floatImage(W, H, (x, y) => {
  const v = 0.0004 * Math.pow(1.6 / 0.0004, x / (W - 1));
  const tints: [number, number, number][] = [
    [1, 1, 1],
    [1.1, 0.85, 0.6],
    [0.6, 0.85, 1.15],
    [1, 0.12, 0.08],
    [0.1, 0.9, 0.15],
    [0.12, 0.2, 1],
  ];
  const t = tints[Math.floor(y / 8)];
  return [v * t[0], v * t[1], v * t[2]];
});

const marked = (size: number, markers: Record<number, number>): Params => {
  const zones = Array.from(DEFAULT_PARAMS.zones);
  for (const [k, v] of Object.entries(markers)) zones[Number(k)] = Math.fround(v);
  return { size, zones };
};

// The C reference's cases (test/reference/zonesystem_ref.c).
const CASES: [string, Params][] = [
  ["middle border up", marked(10, { 5: 0.65 })],
  ["contrast", marked(10, { 3: 0.2, 7: 0.85 })],
  ["adjacent markers", marked(10, { 1: 0.05, 2: 0.12, 8: 0.95 })],
  ["four borders", marked(4, { 1: 0.5 })],
  ["twenty-four borders", marked(24, { 6: 0.2, 12: 0.6, 20: 0.9 })],
  ["markers past the last border", marked(8, { 3: 0.3, 7: 0.9, 10: 0.99 })],
  ["compressed zone", marked(15, { 4: 0.3, 5: 0.3001 })],
  ["marker at its own place", marked(10, { 4: 4 / 9 })],
  ["big lift", marked(6, { 1: 0.9 })],
  ["deep shadows", marked(12, { 1: 0.002, 10: 0.999 })],
];

type Frames = Record<string, Float32Array>;

function render(bags: Record<string, Record<string, unknown>>, stages: ProcessingStageContribution[] = [zonesStage()], masks: Mask[] = []): Frames {
  const frames: Frames = {};
  withRenderer({ stages: [...builtinStages(), ...stages], pipeline: OPEN_PROBE }, (renderer) => {
    renderer.setImage(SCENE);
    renderer.setParams(identityParams({ processVersion: CURRENT_PROCESS_VERSION, masks }));
    for (const [name, bag] of Object.entries(bags)) {
      renderer.setContributedParams({ ...bag, ...derivedUniformEntries(stages, masks, bag) });
      const frame = renderer.readFloatFrame("pre-output", Infinity, AS_DRAWN);
      if (!frame) throw new Error(`no frame for ${name}`);
      frames[name] = frame.data;
    }
  });
  return frames;
}

/** The worst difference between the GPU's frame and the model run on the
 *  idle frame, over the columns `cols` accepts, relative above 1. */
function worst(identity: Float32Array, frame: Float32Array, p: Params, cols: (x: number) => boolean = () => true): number {
  let out = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!cols(x)) continue;
      const k = 4 * (y * W + x);
      const want = processPixel(p, [identity[k], identity[k + 1], identity[k + 2]]);
      for (let ch = 0; ch < 3; ch++) out = Math.max(out, Math.abs(frame[k + ch] - want[ch]) / Math.max(1, Math.abs(want[ch])));
    }
  }
  return out;
}

const changed = (a: Float32Array, b: Float32Array) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);

describe("Zones on the GPU", () => {
  it("passes the host's stage contract without a warning", () => {
    expect(checkStageContract(zonesStage(), "zones")).toEqual({ error: null, readsIgnored: null, warnings: [] });
  });

  it("builds beside every built-in stage under every process version", () => {
    expect(rendererBuildError({ stages: [...builtinStages(), zonesStage()], pipeline: OPEN_PROBE })).toBeNull();
  });

  const bags: Record<string, Record<string, unknown>> = { identity: resetPatch() };
  for (const [name, p] of CASES) bags[name] = bagPatch(p);
  const frames = render(bags);

  it("leaves the frame exactly as it was while idle", () => {
    const without = render({ identity: {} }, []).identity;
    expect(changed(frames.identity, without)).toBe(0);
  });

  it.each(CASES)("matches the module: %s", (name, p) => {
    const err = worst(frames.identity, frames[name], p);
    console.log(`[zones gpu] ${name}: worst ${err.toExponential(2)}, ${changed(frames.identity, frames[name])} values changed`);
    expect(changed(frames.identity, frames[name])).toBeGreaterThan(W * H);
    expect(err).toBeLessThan(2e-4);
  });

  it("applies a mask's zones where the mask covers, and nowhere else", () => {
    const RIGHT_HALF: MaskComponent = { id: "right", kind: "linear", mode: "add", invert: false, linear: { x0: 0.5, y0: 0, x1: 0.5001, y1: 0 } };
    const lift = marked(10, { 5: 0.75 });
    const mask: Mask = {
      id: "m",
      name: "m",
      visible: true,
      invert: false,
      opacity: 100,
      adj: defaultMaskAdjustments(),
      panels: [],
      components: [RIGHT_HALF],
      bag: bagPatch(lift),
    };
    const masked = render({ masked: resetPatch() }, [zonesStage()], [mask]).masked;
    const plain = render({ plain: resetPatch() }, [zonesStage()], [{ ...mask, bag: {} }]).plain;
    // Columns 128 to 130 sit on the linear mask's coverage ramp.
    const err = worst(plain, masked, lift, (x) => x > W / 2 + 2);
    console.log(`[zones gpu] mask: worst ${err.toExponential(2)} inside`);
    expect(err).toBeLessThan(2e-4);
    let outside = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W / 2 - 2; x++) for (let ch = 0; ch < 3; ch++) {
      const k = 4 * (y * W + x) + ch;
      outside = Math.max(outside, Math.abs(masked[k] - plain[k]));
    }
    expect(outside).toBeLessThan(1e-3);
  });

  it("keeps markers past the count out of the map", () => {
    const p = marked(8, { 3: 0.3 });
    const extra = marked(8, { 3: 0.3, 9: 0.95 });
    const f = render({ p: bagPatch(p), extra: bagPatch(extra) });
    expect(changed(f.p, f.extra)).toBe(0);
    expect(extra.zones[9]).not.toBe(NO_MARKER);
  });
});
