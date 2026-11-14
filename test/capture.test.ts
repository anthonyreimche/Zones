// The preview's frame: the whole photo with this stage idle, taken once per
// settled render that this stage's own keys don't explain.

import { describe, expect, it, vi } from "vitest";
import { create } from "zustand";
import { PREVIEW_EDGE, previewSource, startSampler, type SamplerDevelop } from "../src/capture";
import { qualified } from "../src/params";
import type { DevelopParams, FloatFrame } from "../src/safelight";

const frame = (width: number, height: number, v = 0.18): FloatFrame => ({
  data: new Float32Array(width * height * 4).map((_, i) => (i % 4 === 3 ? 1 : v)),
  width,
  height,
  space: { encoding: "linear", primaries: "rec709" },
  point: "pre-output",
});

const params = {} as DevelopParams;

function rig() {
  const develop = create<SamplerDevelop>()(() => ({
    photoId: "a",
    params,
    previewParams: null,
    paramBag: {},
    histogram: {},
    sourceSize: { width: 4000, height: 3000, fullWidth: 6000, fullHeight: 4000, native: true },
  }));
  const capture = vi.fn(async (_photoId: string, _params: DevelopParams) => frame(60, 40));
  const published: (ReturnType<typeof previewSource> | null)[] = [];
  const stop = startSampler({ develop, capture, publish: (s) => published.push(s), throttleMs: 0 });
  return { develop, capture, published, stop };
}

const settle = () => new Promise((r) => setTimeout(r, 5));

describe("the preview sampler", () => {
  it("takes a frame of the open photo at once and publishes its lightness", async () => {
    const r = rig();
    await settle();
    expect(r.capture).toHaveBeenCalledTimes(1);
    expect(r.capture.mock.calls[0][0]).toBe("a");
    const s = r.published.at(-1);
    expect(s?.photoId).toBe("a");
    expect([s?.frame.width, s?.frame.height]).toEqual([60, 40]);
    expect(s?.sigma).toBeCloseTo((20 * 60) / 6000, 9);
    r.stop();
  });

  it("takes none when only this stage's keys explain the render", async () => {
    const r = rig();
    await settle();
    r.develop.setState({ paramBag: { [qualified("size")]: 12 }, histogram: {} });
    await settle();
    expect(r.capture).toHaveBeenCalledTimes(1);
    r.stop();
  });

  it("takes another when anything else changed", async () => {
    const r = rig();
    await settle();
    r.develop.setState({ paramBag: { "colour-zones.lab.strength": 30 }, histogram: {} });
    await settle();
    expect(r.capture).toHaveBeenCalledTimes(2);
    r.develop.setState({ params: { ...params }, histogram: {} });
    await settle();
    expect(r.capture).toHaveBeenCalledTimes(3);
    r.stop();
  });

  it("takes another when the render changed with nothing in the edit changed (a decode landed)", async () => {
    const r = rig();
    await settle();
    r.develop.setState({ histogram: {} });
    await settle();
    expect(r.capture).toHaveBeenCalledTimes(2);
    r.stop();
  });

  it("publishes nothing once the photo closes, and stops when asked", async () => {
    const r = rig();
    await settle();
    r.develop.setState({ photoId: null, histogram: {} });
    await settle();
    expect(r.published.at(-1)).toBeNull();
    r.stop();
    r.develop.setState({ photoId: "b", histogram: {} });
    await settle();
    expect(r.capture).toHaveBeenCalledTimes(1);
  });
});

describe("previewSource", () => {
  it("shrinks the frame to the preview's edge and scales the blur to it", () => {
    const s = previewSource("a", frame(1280, 853), 6000);
    expect(Math.max(s.frame.width, s.frame.height)).toBeLessThanOrEqual(PREVIEW_EDGE);
    expect(s.sigma).toBeCloseTo((20 * s.frame.width) / 6000, 9);
  });
});
