// The number of zones Zones starts with (Preferences ▸ Zones): it shows on a
// photo or mask Zones hasn't been used on, and never reaches one it has.
// Preferences and edits store borders; every number shown is zones, one fewer.

import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate } from "../src/index";
import { DEFAULT_PARAMS, NO_MARKER, processPixel, type Params } from "../src/model";
import { ZonesPanel } from "../src/Panel";
import { DERIVED_KEYS, UNTOUCHED, bagPatch, editParams, qualified, readParams, resetPatch, stageValues } from "../src/params";
import { START_SIZE, startSize } from "../src/settings";
import { React } from "../src/rt";
import { fakeApi } from "./support/fake-api";
import { shaderPixel } from "./support/shader-mirror";

const lifted: Params = { size: 10, zones: DEFAULT_PARAMS.zones.map((v, k) => (k === 5 ? 0.65 : v)) };
/** The patch as a saved edit holds it: a cleared key isn't there. */
const saved = (bag: Record<string, unknown>): Record<string, unknown> => JSON.parse(JSON.stringify(bag));
/** What 1.3.0 stored: the keys without the untouched flag. */
const storedBy130 = (p: Params) => {
  const { [UNTOUCHED]: _, ...bag } = bagPatch(p);
  return saved(bag);
};

function open(bag: Record<string, unknown>, prefs: Record<string, unknown> = {}, mask: string | null = null) {
  const rig = fakeApi(bag, { prefs });
  activate(rig.api);
  rig.setMask(mask);
  return rig;
}

const draw = (rig: ReturnType<typeof fakeApi>) => {
  const { container } = render(<ZonesPanel />);
  return () => rig.sliders(container)[0];
};

afterEach(cleanup);

describe("a photo Zones hasn't been used on", () => {
  it("shows nine zones until the preference is set, the ten borders it always had", () => {
    const rig = open({});
    const slider = draw(rig);
    expect(slider().value).toBe(9);
    expect(slider().defaultValue).toBe(9);
    expect(rig.markerStrip("Lightness zones").values).toHaveLength(8);
  });

  it("keeps the zones a preference set in 1.4.0 gave, zones 0 to X for its 12, and reads them as eleven", () => {
    const rig = open({}, { [START_SIZE]: 12 });
    const slider = draw(rig);
    expect(slider().value).toBe(11);
    expect(slider().defaultValue).toBe(11);
    expect(rig.markerStrip("Lightness zones").values).toHaveLength(10);
    expect(rig.params()).toEqual({});
  });

  it("follows the preference while the panel is open", () => {
    const rig = open({});
    const slider = draw(rig);
    act(() => rig.setPref(START_SIZE, 14));
    expect(slider().value).toBe(13);
  });

  it("counts lines an earlier version stored with the photo as no use", () => {
    const lines = saved(Object.fromEntries(DERIVED_KEYS.map((k) => [qualified(k), stageValues(DEFAULT_PARAMS)[qualified(k)]])));
    expect(editParams(lines, 12).size).toBe(12);
  });

  it("stores the number with the first border placed, so a later preference leaves it", () => {
    const rig = open({}, { [START_SIZE]: 12 });
    const slider = draw(rig);
    act(() => rig.markerStrip("Lightness zones").onGrab?.(4));
    act(() => rig.markerStrip("Lightness zones").onCommit?.());
    expect(rig.params()[qualified("size")]).toBe(12);
    act(() => rig.setPref(START_SIZE, 7));
    expect(slider().value).toBe(11);
  });

  it("goes back to the preferred number on a double-click, which sets the slider's default", () => {
    const rig = open({}, { [START_SIZE]: 12 });
    const slider = draw(rig);
    act(() => slider().onChange(5));
    act(() => slider().onChange(slider().defaultValue ?? Number.NaN));
    expect(slider().value).toBe(11);
    expect(rig.params()[qualified("size")]).toBe(12);
  });

  it("steps the wheel from the preferred number", () => {
    const rig = open({}, { [START_SIZE]: 12 });
    const slider = draw(rig);
    act(() => rig.markerStrip("Lightness zones").onWheel?.(new WheelEvent("wheel", { deltaY: -1 })));
    expect(rig.params()[qualified("size")]).toBe(13);
    expect(slider().value).toBe(12);
  });
});

describe("a photo with zones", () => {
  it("keeps nine zones where ten borders were stored, whatever the preference", () => {
    for (const bag of [saved(bagPatch(lifted)), storedBy130(lifted), storedBy130(DEFAULT_PARAMS)]) {
      const rig = open(bag, { [START_SIZE]: 16 });
      const slider = draw(rig);
      expect(slider().value).toBe(9);
      cleanup();
    }
  });

  it("reads borders stored without a number as nine zones, as they render", () => {
    const { [qualified("size")]: _, ...bag } = storedBy130(lifted);
    expect(editParams(bag, 16)).toEqual(lifted);
  });

  it("keeps a number set and set back to nine", () => {
    const rig = open({}, { [START_SIZE]: 12 });
    const slider = draw(rig);
    act(() => slider().onChange(9));
    expect(slider().value).toBe(9);
    expect(rig.params()[qualified("size")]).toBe(10);
  });

  it("renders the same pixels under every preference", () => {
    const c = [0.4, 0.42, 0.38];
    const rig = open(storedBy130(lifted), { [START_SIZE]: 20 });
    draw(rig);
    const rendered = shaderPixel(stageValues(readParams(rig.params())), c);
    processPixel(lifted, c).forEach((v, i) => expect(rendered[i]).toBeCloseTo(v, 5));
    expect(rig.stages[0].uniforms.find((u) => u.key === "size")?.default).toBe(10);
  });

  it("starts over at the preferred number after a reset", () => {
    const rig = open(saved(bagPatch(lifted)), { [START_SIZE]: 12 });
    const slider = draw(rig);
    act(() => rig.panels[0].onReset?.());
    expect(slider().value).toBe(11);
    expect(readParams(rig.params())).toEqual(DEFAULT_PARAMS);
  });

  it("takes a look pasted over a reset photo, from a preset made before the preference", () => {
    const pasted = { ...saved(resetPatch()), ...storedBy130(lifted) };
    expect(editParams(pasted, 12)).toEqual(lifted);
    const twelve = { ...saved(resetPatch()), ...storedBy130({ ...DEFAULT_PARAMS, size: 14 }) };
    expect(editParams(twelve, 12).size).toBe(14);
  });
});

describe("a mask", () => {
  it("starts at the preferred number when Zones is added to it", () => {
    const rig = open({}, { [START_SIZE]: 12 }, "mask-1");
    rig.seedMask();
    expect(draw(rig)().value).toBe(11);
  });

  it("stores the number with its first change and keeps it", () => {
    const rig = open({}, { [START_SIZE]: 12 }, "mask-1");
    rig.seedMask();
    const slider = draw(rig);
    act(() => rig.markerStrip("Lightness zones").onGrab?.(4));
    act(() => rig.setPref(START_SIZE, 7));
    expect(rig.params()[qualified("size")]).toBe(12);
    expect(rig.params()[UNTOUCHED]).toBeUndefined();
    expect(slider().value).toBe(11);
  });

  it("keeps nine where a mask saved before the preference holds ten borders", () => {
    expect(draw(open(storedBy130(DEFAULT_PARAMS), { [START_SIZE]: 12 }, "mask-1"))().value).toBe(9);
  });
});

describe("the preference", () => {
  const section = (rig: ReturnType<typeof fakeApi>) => {
    expect(rig.sections).toHaveLength(1);
    const Component = rig.sections[0].component;
    if (!Component) throw new Error("no preferences component");
    const { container } = render(<Component />);
    return () => rig.sliders(container)[0];
  };

  it("is a slider in the panel slider's terms, with its limits, explained by its tooltip", () => {
    const rig = open({});
    const slider = section(rig);
    const panel = draw(rig)();
    const { min, max, step, value } = panel;
    expect(slider()).toMatchObject({ min, max, step, value, defaultValue: 9 });
    expect([min, max]).toEqual([3, 23]);
    expect(slider().title).toMatch(/keep/);
    expect(slider().title).not.toMatch(/\d/);
  });

  it("stores borders, as 1.4.0 did, and shows zones", () => {
    const rig = open({}, { [START_SIZE]: 14 });
    const slider = section(rig);
    expect(slider().value).toBe(13);
    act(() => slider().onChange(11));
    expect(startSize()).toBe(12);
    expect(slider().value).toBe(11);
  });

  it("reads a stored value that can't be a number of borders as ten", () => {
    for (const bad of [3, 25, 7.5, "12", null, Number.NaN]) {
      open({}, { [START_SIZE]: bad });
      expect(startSize()).toBe(10);
    }
  });

  it("leaves no marker behind in what it starts with", () => {
    expect(editParams({}, 24).zones.every((z) => z === NO_MARKER)).toBe(true);
  });
});
