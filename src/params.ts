// The param-bag contract: an edit writes the zone system's params under the
// stage's qualified keys. The lines commit_params derives from them, which are
// what the shader reads, aren't written: the stage has them worked out from
// the params on every frame, so an undo, a paste or a mask can't leave lines
// behind that belong to other markers. `active` is 0 while no interior border
// holds a marker, which lets the renderer leave the stage out of the program.
//
// A value of the wrong type or out of range reads as its default, key by key,
// as the GPU binds it.
//
// The number of zones a photo or mask starts with is a preference
// (settings.tsx), which only editParams applies. The registered default stays
// DEFAULT_SIZE: it is what an edit that stores borders without a number means,
// and what everything that renders reads.

import {
  DEFAULT_PARAMS,
  MAX_ZONES,
  NO_MARKER,
  ZONE_SLOTS,
  isIdle,
  isSize,
  mapping,
  type Params,
} from "./model";

export const EXT_ID = "zones";
export const STAGE_ID = `${EXT_ID}.lab`;

export const PARAM_KEYS = ["size", "zones"] as const;
export const DERIVED_KEYS = ["active", "rzscale", "zoneMap"] as const;
/** Every uniform of the stage. */
export const STAGE_KEYS = [...PARAM_KEYS, ...DERIVED_KEYS] as const;
export type StageKey = (typeof STAGE_KEYS)[number];

export const qualified = (key: StageKey): string => `${STAGE_ID}.${key}`;

/** True in a scope Zones was only added to or reset in, so far. Core writes it
 *  into a mask with the other defaults; the first edit clears it. A photo or
 *  mask saved before 1.4.0 never holds it. */
export const UNTOUCHED = `${STAGE_ID}.untouched`;

type BagValue = number | number[];

/** The vec4 rows the params' zone[] takes, padded with NO_MARKER. Uniforms
 *  are budgeted by the row, and every mask using the stage adds a copy, so
 *  the arrays are packed four floats a row rather than one. */
export const ZONE_ROWS = Math.ceil(ZONE_SLOTS / 4);
/** The vec4 rows of the zone lines: two zones' (scale, offset) a row. */
export const MAP_ROWS = Math.ceil(MAX_ZONES / 2);

/** Each zone's (scale, offset); past the last zone the identity line, which
 *  the shader never reaches. */
export function zoneMapArray(p: Params): number[] {
  const m = mapping(p);
  return Array.from({ length: 2 * MAP_ROWS }, (_, k) => (k < m.scale.length ? [m.scale[k], m.offset[k]] : [1, 0])).flat();
}

const zoneArray = (p: Params): number[] =>
  Array.from({ length: 4 * ZONE_ROWS }, (_, k) => (k < ZONE_SLOTS ? p.zones[k] : NO_MARKER));

const paramValues = (p: Params): Record<string, BagValue> => ({
  [qualified("size")]: p.size,
  [qualified("zones")]: zoneArray(p),
});

/** The params with the lines the shader reads. */
export function stageValues(p: Params): Record<string, BagValue> {
  return {
    ...paramValues(p),
    [qualified("active")]: isIdle(p) ? 0 : 1,
    [qualified("rzscale")]: mapping(p).rzscale,
    [qualified("zoneMap")]: zoneMapArray(p),
  };
}

const isMarker = (v: unknown): v is number => v === NO_MARKER || (typeof v === "number" && v >= 0 && v <= 1);

const readSize = (v: unknown): number => (isSize(v) ? v : DEFAULT_PARAMS.size);

function readZones(v: unknown): number[] {
  return Array.isArray(v) && v.length === 4 * ZONE_ROWS && v.every(isMarker) ? v.slice(0, ZONE_SLOTS) : [...DEFAULT_PARAMS.zones];
}

/** The params as they render. `bag` is the host's untyped per-photo bag (any
 *  extension writes to it). */
export function readParams(bag: Readonly<Record<string, unknown>>): Params {
  return { size: readSize(bag[qualified("size")]), zones: readZones(bag[qualified("zones")]) };
}

/** A look pasted over an untouched scope can leave its flag standing, so the
 *  flag counts only beside the defaults it was written with. */
function isUntouched(bag: Readonly<Record<string, unknown>>): boolean {
  if (bag[qualified("size")] === undefined && bag[qualified("zones")] === undefined) return true;
  const p = readParams(bag);
  return bag[UNTOUCHED] === true && p.size === DEFAULT_PARAMS.size && p.zones.every((z) => z === NO_MARKER);
}

/** The params as the panel shows and edits them: `start` zones, none moved,
 *  where Zones hasn't been used, else as they render. */
export function editParams(bag: Readonly<Record<string, unknown>>, start: number): Params {
  return isUntouched(bag) ? { ...DEFAULT_PARAMS, size: start } : readParams(bag);
}

/** What an edit writes. */
export const bagPatch = (p: Params): Record<string, unknown> => ({ ...paramValues(p), [UNTOUCHED]: undefined });

export const resetPatch = (): Record<string, BagValue | true> => ({ ...paramValues(DEFAULT_PARAMS), [UNTOUCHED]: true });
