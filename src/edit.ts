// The zone bar's gestures on the params, as darktable's handlers apply them
// (zonesystem.c dt_iop_zonesystem_bar_*). Positions are fractions of the
// bar's width, 0 to 1. Each function returns new params, or the same object
// (or null) when nothing changes, so a gesture that changes nothing makes no
// undo step.

import { MAX_SIZE, MIN_SIZE, NO_MARKER, zoneMap, type Params } from "./model";

const fround = Math.fround;

/** _iop_zonesystem_zone_index_from_lightness, then one on past the zone's
 *  middle: the border nearest x. */
export function nearestBorder(map: readonly number[], size: number, x: number): number {
  let k = size - 1;
  for (let i = 0; i < size - 1; i++) {
    if (map[i + 1] >= x) {
      k = i;
      break;
    }
  }
  if (k < size - 1 && x > fround(map[k] + fround(fround(map[k + 1] - map[k]) / 2))) k++;
  return k;
}

const isEnd = (p: Params, border: number) => border <= 0 || border >= p.size - 1;

function withMarker(p: Params, border: number, value: number): Params {
  const zones = [...p.zones];
  zones[border] = value;
  return { ...p, zones };
}

/** The border a left press at x grabs: the nearest. The end borders never
 *  move, so a press there grabs nothing (darktable would write one, and a
 *  later step up in zones then collapses the top zone). */
export function grabBorder(p: Params, x: number): number | null {
  const border = nearestBorder(zoneMap(p), p.size, x);
  return isEnd(p, border) ? null : border;
}

/** A grabbed border keeps its marker, or gets one where it is now; the same
 *  params when it had one already. */
export function placeMarker(p: Params, border: number): Params {
  if (isEnd(p, border) || p.zones[border] !== NO_MARKER) return p;
  return withMarker(p, border, zoneMap(p)[border]);
}

/** A drag of a grabbed border to x: taken only while x stays strictly
 *  between the neighbouring borders. */
export function dragBorder(p: Params, border: number, x: number): Params {
  if (isEnd(p, border)) return p;
  const map = zoneMap(p);
  const v = fround(x);
  if (!(v > map[border - 1] && v < map[border + 1])) return p;
  return v === p.zones[border] ? p : withMarker(p, border, v);
}

/** A keyboard step of a border, within the same limits as a drag. */
export function nudgeBorder(p: Params, border: number, dx: number): Params {
  if (isEnd(p, border)) return p;
  return dragBorder(p, border, zoneMap(p)[border] + dx);
}

/** A right click: clears the nearest border's marker; null when it has none. */
export function removeMarker(p: Params, x: number): Params | null {
  const border = nearestBorder(zoneMap(p), p.size, x);
  if (isEnd(p, border) || p.zones[border] === NO_MARKER) return null;
  return withMarker(p, border, NO_MARKER);
}

const clampSize = (n: number) => Math.min(MAX_SIZE, Math.max(MIN_SIZE, n));

/** One wheel step: `delta` more borders (−1 or 1), clamped to 4..24, and
 *  `zone[old count]` cleared. Markers keep their index and position. */
export function stepSize(p: Params, delta: number): Params {
  const zones = [...p.zones];
  zones[clampSize(p.size)] = NO_MARKER;
  return { size: clampSize(p.size + delta), zones };
}

/** The count set to `target` as that many wheel steps would set it. */
export function setSize(p: Params, target: number): Params {
  const goal = clampSize(Math.round(target));
  let next = p;
  while (next.size !== goal) next = stepSize(next, Math.sign(goal - next.size));
  return next;
}

/** The zone under the pointer: in the upper band the evenly spaced reference
 *  zones, in the lower the mapped ones; where the lower band has none (at
 *  its right end) the last one stays. */
export function hoverZone(map: readonly number[], size: number, x: number, upper: boolean, last: number): number {
  if (upper) return Math.trunc(x / (1 / (size - 1)));
  for (let z = 0; z < size - 1; z++) if (x >= map[z] && x < map[z + 1]) return z;
  return last;
}
