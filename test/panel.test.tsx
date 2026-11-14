// The panel: the zone preview (the dock's only), the zone bar's gestures
// (press a border to place a marker and drag it, right-click to remove it,
// the wheel and the Zones slider for the count, arrows and Delete on the
// focused bar) and the hovered zone. Every gesture is one undo step; drags
// write the bag live and commit on release.

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate } from "../src/index";
import { DEFAULT_PARAMS, NO_MARKER, zoneMap, type Params } from "../src/model";
import { ZonesPanel } from "../src/Panel";
import { bagPatch, readParams, resetPatch } from "../src/params";
import { React } from "../src/rt";
import type { FloatFrame } from "../src/safelight";
import { BAR_HEIGHT, BAR_INSET, BAR_WIDTH, REFERENCE_SPLIT } from "../src/ZoneBar";
import { fakeApi } from "./support/fake-api";

const INNER_W = BAR_WIDTH - 2 * BAR_INSET;
const INNER_H = BAR_HEIGHT - 2 * BAR_INSET;

const withMarkers = (size: number, markers: Record<number, number>): Params => {
  const zones = [...DEFAULT_PARAMS.zones];
  for (const [k, v] of Object.entries(markers)) zones[Number(k)] = v;
  return { size, zones };
};

const greyFrame = (): FloatFrame => {
  const width = 48;
  const height = 32;
  const data = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const v = 0.01 + (0.9 * x) / width;
      data.set([v, v, v, 1], 4 * (y * width + x));
    }
  return { data, width, height, space: { encoding: "linear", primaries: "rec709" }, point: "pre-output" };
};

function setup(initial: Params = DEFAULT_PARAMS, mask: string | null = null) {
  const rig = fakeApi(bagPatch(initial));
  rig.setFloatFrame(greyFrame());
  activate(rig.api);
  rig.setMask(mask);
  const view = render(<ZonesPanel />);
  const bar = () => screen.getByLabelText("Lightness zones") as HTMLCanvasElement;
  bar().getBoundingClientRect = () =>
    ({ left: 0, top: 0, right: BAR_WIDTH, bottom: BAR_HEIGHT, x: 0, y: 0, width: BAR_WIDTH, height: BAR_HEIGHT, toJSON: () => ({}) }) as DOMRect;
  /** A point on the bar: x across the zones, in the lower (mapped) band unless `upper`. */
  const at = (x: number, upper = false) => ({
    clientX: BAR_INSET + x * INNER_W,
    clientY: BAR_INSET + (upper ? 0.1 : 0.7) * INNER_H,
    pointerId: 1,
  });
  const params = () => readParams(rig.params());
  return { rig, view, bar, at, params };
}

const flush = () => act(() => new Promise((r) => setTimeout(r, 200)));

afterEach(cleanup);

describe("the zone bar", () => {
  it("places a marker on a border and drags it, as one step", () => {
    const { rig, bar, at, params } = setup();
    fireEvent.pointerMove(bar(), at(0.34));
    fireEvent.pointerDown(bar(), { ...at(0.34), button: 0 });
    expect(params().zones[3]).toBe(Math.fround(3 / 9));
    fireEvent.pointerMove(bar(), { ...at(0.38), buttons: 1 });
    fireEvent.pointerMove(bar(), { ...at(0.4), buttons: 1 });
    fireEvent.pointerUp(bar(), at(0.4));
    expect(params().zones[3]).toBeCloseTo(0.4, 5);
    expect(rig.commits).toEqual(["Zones move border"]);
  });

  it("keeps a placed marker that isn't dragged, as one step", () => {
    const { rig, bar, at, params } = setup();
    fireEvent.pointerDown(bar(), { ...at(0.56), button: 0 });
    fireEvent.pointerUp(bar(), at(0.56));
    expect(params().zones[5]).toBe(Math.fround(5 / 9));
    expect(rig.commits).toEqual(["Zones place border"]);
  });

  it("stops a drag at the neighbouring borders", () => {
    const { bar, at, params } = setup(withMarkers(10, { 3: 0.3 }));
    fireEvent.pointerDown(bar(), { ...at(0.3), button: 0 });
    fireEvent.pointerMove(bar(), { ...at(0.35), buttons: 1 });
    fireEvent.pointerMove(bar(), { ...at(0.6), buttons: 1 });
    fireEvent.pointerUp(bar(), at(0.6));
    expect(params().zones[3]).toBeCloseTo(0.35, 5);
  });

  it("doesn't move the end borders", () => {
    const { rig, bar, at, params } = setup();
    fireEvent.pointerDown(bar(), { ...at(0.01), button: 0 });
    fireEvent.pointerMove(bar(), { ...at(0.05), buttons: 1 });
    fireEvent.pointerUp(bar(), at(0.05));
    expect(params()).toEqual(DEFAULT_PARAMS);
    expect(rig.commits).toEqual([]);
  });

  it("removes a marker on right-click", () => {
    const { rig, bar, at, params } = setup(withMarkers(10, { 3: 0.3, 6: 0.7 }));
    fireEvent.contextMenu(bar(), at(0.31));
    expect(params().zones[3]).toBe(NO_MARKER);
    expect(params().zones[6]).toBe(0.7);
    expect(rig.commits).toEqual(["Zones remove border"]);
  });

  it("changes the number of zones with the wheel", () => {
    const { rig, bar, at, params } = setup();
    fireEvent.wheel(bar(), { ...at(0.5), deltaY: -100 });
    expect(params().size).toBe(11);
    fireEvent.wheel(bar(), { ...at(0.5), deltaY: 100 });
    fireEvent.wheel(bar(), { ...at(0.5), deltaY: 100 });
    expect(params().size).toBe(9);
    expect(rig.commits).toEqual(["Zones number of zones", "Zones number of zones", "Zones number of zones"]);
  });

  it("nudges and removes the grabbed border from the keyboard", () => {
    const { rig, bar, at, params } = setup(withMarkers(10, { 4: 0.45 }));
    fireEvent.pointerDown(bar(), { ...at(0.45), button: 0 });
    fireEvent.pointerUp(bar(), at(0.45));
    fireEvent.keyDown(bar(), { key: "ArrowRight" });
    expect(params().zones[4]).toBeCloseTo(0.46, 5);
    fireEvent.keyDown(bar(), { key: "Delete" });
    expect(params().zones[4]).toBe(NO_MARKER);
    expect(rig.commits).toEqual(["Zones move border", "Zones remove border"]);
  });

  it("says how to use it", () => {
    const { bar } = setup();
    expect(bar().title).toMatch(/scroll/i);
    expect(bar().title).not.toMatch(/darktable/i);
  });
});

describe("the Zones slider", () => {
  it("sets the count as that many wheel steps would, and commits on release", () => {
    const { rig, view, params } = setup(withMarkers(10, { 3: 0.3, 11: 0.97 }));
    const slider = rig.sliders(view.container)[0];
    expect(slider).toMatchObject({ label: "Zones", value: 10, min: 4, max: 24, step: 1, defaultValue: 10 });
    act(() => slider.onChange(12));
    expect(params().size).toBe(12);
    expect(params().zones[11]).toBe(NO_MARKER);
    expect(params().zones[3]).toBe(0.3);
    act(() => slider.onCommit?.());
    expect(rig.commits).toEqual(["Zones number of zones"]);
  });
});

describe("the preview", () => {
  it("renders the photo with this stage idle, as linear floats", async () => {
    const { rig } = setup(withMarkers(10, { 5: 0.7 }));
    await flush();
    expect(rig.floatRenders).toHaveLength(1);
    expect(rig.floatRenders[0].options).toEqual({
      paramBag: resetPatch(),
      space: { encoding: "linear", primaries: "rec709" },
      point: "pre-output",
    });
    expect(screen.getByLabelText("Zone preview")).toBeTruthy();
  });

  it("is not drawn in a mask, where it would measure the whole photo", async () => {
    const { rig } = setup(DEFAULT_PARAMS, "mask-1");
    await flush();
    expect(rig.floatRenders).toHaveLength(0);
    expect(screen.queryByLabelText("Zone preview")).toBeNull();
  });

  it("shows which zones it is drawing while the pointer is over the bar", async () => {
    const { bar, at } = setup(withMarkers(10, { 5: 0.7 }));
    await flush();
    fireEvent.pointerMove(bar(), at(0.5, true));
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zones")).toBe("output");
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zone")).toBe("4");
    fireEvent.pointerMove(bar(), at(0.8));
    const map = zoneMap(withMarkers(10, { 5: 0.7 }));
    const zone = map.findIndex((v, k) => k < 9 && 0.8 >= v && 0.8 < map[k + 1]);
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zones")).toBe("input");
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zone")).toBe(String(zone));
    fireEvent.pointerLeave(bar());
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zone")).toBe("-1");
  });

  it("uses the reference split for the bands", () => {
    expect(REFERENCE_SPLIT).toBe(0.3);
  });
});
