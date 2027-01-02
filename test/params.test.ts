// The bag contract: an edit writes the params alone; the lines the shader reads
// follow from them.

import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS, MAX_ZONES, NO_MARKER, ZONE_SLOTS, mapping, type Params } from "../src/model";
import { EXT_ID, MAP_ROWS, PARAM_KEYS, STAGE_ID, UNTOUCHED, ZONE_ROWS, bagPatch, qualified, readParams, resetPatch, stageValues } from "../src/params";

const lifted: Params = { size: 10, zones: DEFAULT_PARAMS.zones.map((v, k) => (k === 5 ? 0.65 : v)) };

describe("bagPatch", () => {
  it("writes the params under the stage's id, and none of the lines worked out from them", () => {
    expect(STAGE_ID).toBe(`${EXT_ID}.lab`);
    expect(Object.keys(bagPatch(lifted)).sort()).toEqual([...PARAM_KEYS.map(qualified), UNTOUCHED].sort());
  });

  it("resets to the defaults", () => {
    expect(resetPatch()).toEqual({ ...bagPatch(DEFAULT_PARAMS), [UNTOUCHED]: true });
  });
});

describe("stageValues", () => {
  it("holds the params and commit_params' precomputed lines", () => {
    const bag = stageValues(lifted);
    const m = mapping(lifted);
    expect(bag[qualified("size")]).toBe(10);
    const zones = bag[qualified("zones")];
    expect(zones).toEqual([...lifted.zones, ...Array.from({ length: 4 * ZONE_ROWS - ZONE_SLOTS }, () => NO_MARKER)]);
    expect(bag[qualified("rzscale")]).toBe(m.rzscale);
    const map = bag[qualified("zoneMap")];
    expect(Array.isArray(map) && map.length).toBe(4 * MAP_ROWS);
    expect(2 * MAP_ROWS).toBeGreaterThanOrEqual(MAX_ZONES);
    for (let k = 0; k < 9; k++) {
      expect(Array.isArray(map) && map[2 * k]).toBe(m.scale[k]);
      expect(Array.isArray(map) && map[2 * k + 1]).toBe(m.offset[k]);
    }
    expect(Array.isArray(map) && map.slice(18)).toEqual(Array.from({ length: 4 * MAP_ROWS - 18 }, (_, i) => (i % 2 ? 0 : 1)));
  });

  it("marks the stage active only while an interior border holds a marker", () => {
    expect(stageValues(DEFAULT_PARAMS)[qualified("active")]).toBe(0);
    expect(stageValues(lifted)[qualified("active")]).toBe(1);
    const endsOnly = { size: 10, zones: DEFAULT_PARAMS.zones.map((v, k) => (k === 0 || k === 9 || k === 14 ? 0.5 : v)) };
    expect(stageValues(endsOnly)[qualified("active")]).toBe(0);
  });
});

describe("readParams", () => {
  it("reads back what bagPatch wrote", () => {
    expect(readParams(bagPatch(lifted))).toEqual(lifted);
  });

  it("reads the defaults from an empty bag", () => {
    expect(readParams({})).toEqual(DEFAULT_PARAMS);
  });

  it("reads a value of the wrong type or range as its default, key by key", () => {
    const bag = { ...bagPatch(lifted), [qualified("size")]: 30 };
    expect(readParams(bag)).toEqual({ ...lifted, size: 10 });
    expect(readParams({ ...bagPatch(lifted), [qualified("size")]: 7.5 }).size).toBe(10);
    expect(readParams({ ...bagPatch(lifted), [qualified("zones")]: [0.5] }).zones).toEqual(DEFAULT_PARAMS.zones);
    const outOfRange = Array.from({ length: 4 * ZONE_ROWS }, (_, k) => (k === 3 ? 1.5 : NO_MARKER));
    expect(readParams({ [qualified("zones")]: outOfRange }).zones).toEqual(DEFAULT_PARAMS.zones);
  });
});
