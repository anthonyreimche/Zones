// Readings in the zone system's numbering, and the band of display lightness
// each zone covers, before or after the zones are moved.

import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS, zoneMap, type Params } from "../src/model";
import { OPEN_END, formatReading, readZone, romanNumeral, zoneBand } from "../src/reading";

const withMarkers = (size: number, markers: Record<number, number>): Params => {
  const zones = [...DEFAULT_PARAMS.zones];
  for (const [k, v] of Object.entries(markers)) zones[Number(k)] = v;
  return { size, zones };
};

describe("romanNumeral", () => {
  it("numbers zones 0 to X, and on past X for more zones", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(romanNumeral)).toEqual(["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"]);
    expect([14, 19, 22].map(romanNumeral)).toEqual(["XIV", "XIX", "XXII"]);
  });
});

describe("readZone", () => {
  it("gives the zone and the tenth of it a lightness sits in", () => {
    expect(readZone(12, 50)).toEqual({ zone: 5, tenth: 5, beyond: 0 });
    expect(readZone(12, 54.5)).toEqual({ zone: 5, tenth: 9, beyond: 0 });
    expect(readZone(10, 0)).toEqual({ zone: 0, tenth: 0, beyond: 0 });
  });

  it("keeps the last zone up to white", () => {
    expect(readZone(12, 99.99)).toEqual({ zone: 10, tenth: 9, beyond: 0 });
  });

  it("says when a lightness lies past black or white, as the zones clamp it", () => {
    expect(readZone(12, -3)).toEqual({ zone: 0, tenth: null, beyond: -1 });
    expect(readZone(12, 100)).toEqual({ zone: 10, tenth: null, beyond: 1 });
    expect(readZone(12, 140)).toEqual({ zone: 10, tenth: null, beyond: 1 });
    expect(readZone(12, Number.NaN)).toEqual({ zone: 0, tenth: null, beyond: -1 });
  });
});

describe("formatReading", () => {
  it("writes the zone in numerals with its tenth, and an arrow past either end", () => {
    expect(formatReading({ zone: 5, tenth: 4, beyond: 0 })).toBe("V.4");
    expect(formatReading({ zone: 0, tenth: null, beyond: -1 })).toBe("◀ 0");
    expect(formatReading({ zone: 10, tenth: null, beyond: 1 })).toBe("X ▶");
  });
});

describe("zoneBand", () => {
  it("is a zone's even share of lightness after the zones are moved", () => {
    const p = withMarkers(11, { 3: 0.5 });
    expect(zoneBand(p, 4, true)).toEqual([40, 50]);
  });

  it("is where a zone's tones land, for the zones before they are moved", () => {
    const p = withMarkers(11, { 3: 0.5 });
    const map = zoneMap(p);
    const [lo, hi] = zoneBand(p, 4, false);
    expect(lo).toBeCloseTo(100 * map[4], 4);
    expect(hi).toBeCloseTo(100 * map[5], 4);
  });

  it("leaves the first zone open below black and the last open past white", () => {
    expect(zoneBand(DEFAULT_PARAMS, 0, true)[0]).toBe(-OPEN_END);
    expect(zoneBand(DEFAULT_PARAMS, 0, false)[0]).toBe(-OPEN_END);
    expect(zoneBand(DEFAULT_PARAMS, DEFAULT_PARAMS.size - 2, true)[1]).toBe(OPEN_END);
    expect(zoneBand(DEFAULT_PARAMS, DEFAULT_PARAMS.size - 2, false)[1]).toBe(OPEN_END);
  });
});
