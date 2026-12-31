// The zone bar, after the module's drawing area: the evenly spaced reference
// zones across the top 30 %, the same greys at their mapped places below, as
// the graph of core's marker strip, with a marker on each placed border and
// on the border nearest the pointer.
//
// Gestures are the module's: a press grabs the nearest border, placing a
// marker where it is if it has none, and a drag moves it between its
// neighbours; right-click removes the nearest marker; the wheel changes the
// number of zones. Arrow keys nudge a focused marker and Delete removes it.
// Drags write the bag live and commit on release, so each gesture is one undo
// step. Each change starts from the bag the scope holds now, as drags outrun
// renders.

import type { KeyboardEvent, MouseEvent, PointerEvent } from "react";
import { dragBorder, grabBorder, hoverZone, nearestBorder, nudgeBorder, placeMarker, removeMarker, stepSize } from "./edit";
import { NO_MARKER, zoneMap, type Params } from "./model";
import { bagPatch, editParams } from "./params";
import { React, api } from "./rt";
import { startSize } from "./settings";

/** The bands' starting width in layout pixels, until it is measured. */
export const BAR_WIDTH = 252;
export const BANDS_HEIGHT = 30;
/** The share of the bands' height the reference zones take. */
export const REFERENCE_SPLIT = 0.3;
const NUDGE = 0.01;
const NUDGE_COARSE = 0.05;
const STEP_KEYS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };

/** A border's position, the lightness it sits at on a scale of 0 to 100. */
const lightness = (x: number): string => `L* ${Math.round(x * 100)}`;

const TIP = [
  "Lightness zones",
  "Scroll to change the number of zones",
  "Click a border to place a marker, then drag it",
  "Right-click a marker to remove it",
  "Arrow keys nudge a focused marker, Shift for a bigger step; Delete removes it",
  "Hover a zone to light it up on the photo",
];

const grey = (v: number) => {
  const c = Math.round(255 * Math.min(1, Math.max(0, v)));
  return `rgb(${c}, ${c}, ${c})`;
};

export interface Hover {
  zone: number;
  /** Over the reference zones (the upper band) rather than the mapped ones. */
  upper: boolean;
}

/** The zones' greys are the zones themselves; the frame around them and the
 *  markers over them are core's. */
function draw(ctx: CanvasRenderingContext2D, width: number, p: Params): void {
  const map = zoneMap(p);
  ctx.clearRect(0, 0, width, BANDS_HEIGHT);
  const s = 1 / (p.size - 2);
  const split = BANDS_HEIGHT * REFERENCE_SPLIT;
  for (let i = 0; i < p.size - 1; i++) {
    ctx.fillStyle = grey(s * i);
    ctx.fillRect((width * i) / (p.size - 1), 0, width / (p.size - 1) + 0.5, split);
    ctx.fillRect(width * map[i], split, width * (map[i + 1] - map[i]) + 0.5, BANDS_HEIGHT - split);
  }
}

/** The two bands, telling the panel which zone the pointer is over. */
function ZoneBands({ params: p, onHover }: { params: Params; onHover(hover: Hover | null): void }) {
  const { useEffect, useRef, useState } = React;
  const t = api.i18n.useT();
  const [width, setWidth] = useState(BAR_WIDTH);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const w = Math.round(entries[0].contentRect.width);
      if (w > 40) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(BANDS_HEIGHT * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, width, p);
  });

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const pt = api.develop.framePoint(e.currentTarget, e.clientX, e.clientY);
    const x = Math.min(1, Math.max(0, pt.x / width));
    const upper = pt.y < BANDS_HEIGHT * REFERENCE_SPLIT;
    onHover({ zone: hoverZone(zoneMap(p), p.size, x, upper, -1), upper });
  };

  return (
    <canvas
      ref={canvasRef}
      aria-label={t("Zones drawn")}
      style={{ display: "block", width: "100%", height: BANDS_HEIGHT }}
      onPointerMove={onPointerMove}
      onPointerLeave={() => onHover(null)}
    />
  );
}

export function ZoneBar(props: { params: Params; onHover(hover: Hover | null): void }) {
  const { useRef } = React;
  const { MarkerStrip } = api.components;
  const { params: p, onHover } = props;
  const scope = api.develop.useParamScope();
  const t = api.i18n.useT();
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const gesture = useRef({ placed: false, moved: false, border: 0 });
  const values = zoneMap(p).slice(1, p.size - 1);

  const live = () => editParams(scopeRef.current.getParams(), startSize());
  const write = (next: Params) => scopeRef.current.setParams(bagPatch(next));
  const commit = (what: string, detail?: string) => scopeRef.current.commit(`Zones ${what}`, detail === undefined ? undefined : { detail });
  const borderAt = (border: number) => `Border ${border} at ${lightness(zoneMap(live())[border])}`;
  const remove = (x: number) => {
    const cur = live();
    const next = removeMarker(cur, x);
    if (!next) return;
    const border = nearestBorder(zoneMap(cur), cur.size, x);
    write(next);
    commit("remove border", `Border ${border} removed`);
  };

  // Handle i is border i + 1: the end borders never move, so they have none.
  return (
    <MarkerStrip
      label={t("Lightness zones")}
      handleLabels={values.map((_, i) => t("Border {number}", { number: i + 1 }))}
      formatValue={lightness}
      values={values}
      min={0}
      max={1}
      keyStep={NUDGE}
      pressMoves={false}
      revealOnHover
      ownKeys="Delete Backspace"
      title={TIP.map((line) => t(line)).join("\n")}
      backdrop={<ZoneBands params={p} onHover={onHover} />}
      pick={(x) => {
        const border = grabBorder(p, x);
        return border === null ? null : border - 1;
      }}
      handleShown={(i) => p.zones[i + 1] !== NO_MARKER}
      onGrab={(i) => {
        const cur = live();
        const next = placeMarker(cur, i + 1);
        gesture.current = { placed: next !== cur, moved: false, border: i + 1 };
        if (next !== cur) write(next);
      }}
      onChange={(next, moved) => {
        if (moved === "span") return;
        const cur = live();
        const dragged = dragBorder(cur, moved + 1, next[moved]);
        if (dragged === cur) return;
        write(dragged);
        gesture.current.moved = true;
      }}
      onCommit={() => {
        const { placed, moved, border } = gesture.current;
        gesture.current = { placed: false, moved: false, border: 0 };
        if (moved) commit("move border", borderAt(border));
        else if (placed) commit("place border", borderAt(border));
      }}
      onHandleKeyDown={(i, e: KeyboardEvent<HTMLElement>) => {
        const dir = STEP_KEYS[e.key];
        if (dir !== undefined) {
          e.preventDefault();
          const cur = live();
          const next = nudgeBorder(cur, i + 1, dir * (e.shiftKey ? NUDGE_COARSE : NUDGE));
          if (next === cur) return;
          write(next);
          commit("move border", borderAt(i + 1));
        } else if (e.key === "Delete" || e.key === "Backspace") {
          e.preventDefault();
          remove(zoneMap(live())[i + 1]);
        }
      }}
      onContextMenu={(x, e: MouseEvent<HTMLElement>) => {
        e.preventDefault();
        remove(x);
      }}
      onWheel={(e) => {
        if (e.deltaY === 0) return;
        e.preventDefault();
        const cur = live();
        const next = stepSize(cur, e.deltaY < 0 ? 1 : -1);
        if (next.size === cur.size) return;
        write(next);
        commit("number of zones");
      }}
    />
  );
}
