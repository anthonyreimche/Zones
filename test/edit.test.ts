// The zone bar's gestures, as darktable's handlers apply them to the params.

import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS, NO_MARKER, zoneMap, type Params } from "../src/model";
import { dragBorder, handles, hoverZone, nearestBorder, nudgeBorder, pressBorder, removeMarker, setSize, stepSize } from "../src/edit";
import { VECTORS, paramsOf } from "./support/vectors";

const withMarkers = (size: number, markers: Record<number, number>): Params => {
  const zones = [...DEFAULT_PARAMS.zones];
  for (const [k, v] of Object.entries(markers)) zones[Number(k)] = v;
  return { size, zones };
};

describe("the nearest border", () => {
  it.each(VECTORS.cases.map((c) => [c.name, c] as const))("%s: as the press handler finds it", (_name, c) => {
    const p = paramsOf(c);
    const map = zoneMap(p);
    const found = Array.from({ length: 101 }, (_, i) => nearestBorder(map, p.size, Math.fround(i / 100)));
    expect(found).toEqual(c.nearest);
  });
});

describe("press", () => {
  it("places a marker where the nearest border is now, and grabs it", () => {
    const p = withMarkers(10, {});
    const press = pressBorder(p, 0.34);
    expect(press?.border).toBe(3);
    expect(press?.params.zones[3]).toBe(Math.fround(3 / 9));
    expect(press?.changed).toBe(true);
  });

  it("grabs a placed marker without moving it", () => {
    const p = withMarkers(10, { 3: 0.4 });
    const press = pressBorder(p, 0.41);
    expect(press).toEqual({ border: 3, params: p, changed: false });
  });

  it("does nothing at the end borders, which never move", () => {
    expect(pressBorder(withMarkers(10, {}), 0.02)).toBeNull();
    expect(pressBorder(withMarkers(10, {}), 0.98)).toBeNull();
  });
});

describe("drag", () => {
  const p = withMarkers(10, { 3: 0.4 });

  it("moves the border while it stays strictly between its neighbours", () => {
    expect(dragBorder(p, 3, 0.3).zones[3]).toBe(Math.fround(0.3));
  });

  it("leaves it where it was past a neighbour", () => {
    const map = zoneMap(p);
    expect(dragBorder(p, 3, map[2])).toBe(p);
    expect(dragBorder(p, 3, map[4] + 0.01)).toBe(p);
  });

  it("nudges by a step within the same limits", () => {
    expect(nudgeBorder(p, 3, 0.01).zones[3]).toBe(Math.fround(Math.fround(0.4) + 0.01));
    expect(nudgeBorder(withMarkers(10, { 3: 0.4, 4: 0.405 }), 3, 0.01).zones[3]).toBe(0.4);
  });
});

describe("remove", () => {
  it("clears the nearest border's marker", () => {
    const p = withMarkers(10, { 3: 0.4, 6: 0.7 });
    expect(removeMarker(p, 0.42)?.zones).toEqual(withMarkers(10, { 6: 0.7 }).zones);
  });

  it("changes nothing where there is no marker or at an end", () => {
    expect(removeMarker(withMarkers(10, { 3: 0.4 }), 0.75)).toBeNull();
    expect(removeMarker(withMarkers(10, {}), 0)).toBeNull();
  });
});

describe("the number of zones", () => {
  it("steps by one between 4 and 24 and clears the old count's slot, as the wheel does", () => {
    const p = withMarkers(10, { 3: 0.3, 10: 0.95, 11: 0.97 });
    const up = stepSize(p, 1);
    expect(up.size).toBe(11);
    expect(up.zones[10]).toBe(NO_MARKER);
    expect(up.zones[11]).toBe(0.97);
    expect(up.zones[3]).toBe(0.3);
    const down = stepSize(p, -1);
    expect(down.size).toBe(9);
    expect(down.zones[10]).toBe(NO_MARKER);
    expect(stepSize({ ...p, size: 24 }, 1).size).toBe(24);
    expect(stepSize({ ...p, size: 4 }, -1).size).toBe(4);
  });

  it("jumps as that many wheel steps would", () => {
    const p = withMarkers(10, { 3: 0.3, 11: 0.97, 12: 0.98 });
    expect(setSize(p, 13)).toEqual(stepSize(stepSize(stepSize(p, 1), 1), 1));
    expect(setSize(p, 13).zones.slice(10, 13)).toEqual([NO_MARKER, NO_MARKER, NO_MARKER]);
    expect(setSize(p, 2).size).toBe(4);
  });
});

describe("handles", () => {
  const p = withMarkers(10, { 6: 0.75 });
  const map = zoneMap(p);

  it("shows placed markers and the border nearest the pointer", () => {
    const shown = handles(p, map, 0.31 * 200, 200, 7);
    expect(shown.map((h) => h.border)).toEqual([2, 6]);
  });

  it("fills the one within half a handle's width of the pointer", () => {
    const shown = handles(p, map, 0.75 * 200 + 2, 200, 7);
    expect(shown).toEqual([{ border: 6, filled: true }]);
  });
});

describe("the hovered zone", () => {
  const p = withMarkers(10, { 5: 0.8 });
  const map = zoneMap(p);

  it("reads the evenly spaced reference zones in the upper band", () => {
    expect(hoverZone(map, p.size, 0.5, true, 0)).toBe(4);
  });

  it("reads the mapped zones in the lower band", () => {
    expect(hoverZone(map, p.size, 0.78, false, 0)).toBe(4);
    expect(hoverZone(map, p.size, 0.81, false, 0)).toBe(5);
  });

  it("keeps the last zone where the lower band has none", () => {
    expect(hoverZone(map, p.size, 1, false, 3)).toBe(3);
  });
});
