// The C reference's output (test/reference/vectors.json, from
// zonesystem_ref.c). Read with JSON.parse rather than imported: Vite's JSON
// import turns -0 into 0.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { NO_MARKER, ZONE_SLOTS, type Params } from "../../src/model";

export interface RefCase {
  name: string;
  size: number;
  zone: number[];
  zonemap: number[];
  rzscale: number;
  scale: number[];
  offset: number[];
  nearest: number[];
  labOut: number[];
  rgbOut: number[];
}

export interface Vectors {
  lab: number[];
  rgb: number[];
  cases: RefCase[];
}

const FILE = join(dirname(fileURLToPath(import.meta.url)), "..", "reference", "vectors.json");

// The C printed each float with nine significant digits, enough to name it
// exactly; rounding the parsed double to single precision recovers it.
export const VECTORS: Vectors = JSON.parse(readFileSync(FILE, "utf8"), (_key, value: unknown) =>
  typeof value === "number" ? Math.fround(value) : value,
);

export function paramsOf(c: RefCase): Params {
  const zones = Array.from({ length: ZONE_SLOTS }, (_, k) => c.zone[k] ?? NO_MARKER);
  return { size: c.size, zones };
}
