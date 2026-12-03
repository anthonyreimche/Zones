// The zone bar, after the module's drawing area: the evenly spaced reference
// zones across the top 30 %, the same greys at their mapped places below, a
// triangle under each placed border and under the border nearest the pointer
// (filled within half a handle of it).
//
// Gestures are the module's: a press grabs the nearest border, placing a
// marker where it is if it has none, and a drag moves it between its
// neighbours; right-click removes the nearest marker; the wheel changes the
// number of zones. With Accessibility > Keyboard canvas editing on, arrow
// keys nudge the grabbed border and Delete removes it; off, the bar takes no
// focus or keys and core's shortcuts keep theirs. Drags write the bag live
// and commit on release, so each gesture is one undo step. Each change starts
// from the bag the scope holds now, as drags outrun renders.

import type { KeyboardEvent, MouseEvent, PointerEvent } from "react";
import { dragBorder, handles, hoverZone, nudgeBorder, pressBorder, removeMarker, stepSize } from "./edit";
import { zoneMap, type Params } from "./model";
import { bagPatch, readParams } from "./params";
import { React, api } from "./rt";
import type { ResolvedTokens } from "./safelight";

/** The bar's starting width in layout pixels, until it is measured. */
export const BAR_WIDTH = 252;
export const BAR_HEIGHT = 40;
export const BAR_INSET = 5;
/** The share of the bar's height the reference zones take. */
export const REFERENCE_SPLIT = 0.3;
const HANDLE = 7;
const NUDGE = 0.01;
const NUDGE_COARSE = 0.05;

const TIP =
  "Lightness zones\n" +
  "Scroll to change the number of zones\n" +
  "Click a border to place a marker, then drag it\n" +
  "Right-click a marker to remove it";
const KEYS_TIP = "Arrow keys nudge the grabbed border, Shift for a bigger step\nDelete removes its marker";

const grey = (v: number) => {
  const c = Math.round(255 * Math.min(1, Math.max(0, v)));
  return `rgb(${c}, ${c}, ${c})`;
};

export interface Hover {
  zone: number;
  /** Over the reference zones (the upper band) rather than the mapped ones. */
  upper: boolean;
}

interface Drag {
  border: number;
  placed: boolean;
  moved: boolean;
}

/** The bar's chrome sits on the panel's own surface, so it takes the theme's
 *  colours; the zones' greys are the zones themselves. */
function draw(ctx: CanvasRenderingContext2D, width: number, p: Params, pointer: number | null, ink: ResolvedTokens): void {
  const w = width - 2 * BAR_INSET;
  const h = BAR_HEIGHT - 2 * BAR_INSET;
  const map = zoneMap(p);
  ctx.clearRect(0, 0, width, BAR_HEIGHT);

  const s = 1 / (p.size - 2);
  const split = h * REFERENCE_SPLIT;
  for (let i = 0; i < p.size - 1; i++) {
    ctx.fillStyle = grey(s * i);
    ctx.fillRect(BAR_INSET + (w * i) / (p.size - 1), BAR_INSET, w / (p.size - 1) + 0.5, split);
    ctx.fillRect(BAR_INSET + w * map[i], BAR_INSET + split, w * (map[i + 1] - map[i]) + 0.5, h - split);
  }
  ctx.lineWidth = 1;
  ctx.strokeStyle = ink.border;
  ctx.strokeRect(BAR_INSET + 0.5, BAR_INSET + 0.5, w - 1, h - 1);

  ctx.fillStyle = ink.textMuted;
  ctx.strokeStyle = ink.textMuted;
  for (const handle of handles(p, map, pointer, w, HANDLE)) {
    const x = BAR_INSET + w * map[handle.border];
    const base = BAR_HEIGHT - 1;
    ctx.beginPath();
    ctx.moveTo(x - HANDLE / 2, base);
    ctx.lineTo(x, base - HANDLE);
    ctx.lineTo(x + HANDLE / 2, base);
    ctx.closePath();
    if (handle.filled) ctx.fill();
    else ctx.stroke();
  }
}

export function ZoneBar(props: { params: Params; onHover(hover: Hover | null): void }) {
  const { useEffect, useRef, useState } = React;
  const { params: p, onHover } = props;
  const scope = api.develop.useParamScope();
  const ink = api.ui.useResolvedTokens();
  const kbd = api.accessibility.useKeyboardCanvasEditing();
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const [width, setWidth] = useState(BAR_WIDTH);
  const [pointer, setPointer] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const selectedRef = useRef(-1);
  const inner = width - 2 * BAR_INSET;

  useEffect(() => {
    const el = wrapRef.current;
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
    canvas.height = Math.round(BAR_HEIGHT * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, width, p, pointer, ink);
  });

  const live = () => readParams(scopeRef.current.getParams());
  const write = (next: Params) => scopeRef.current.setParams(bagPatch(next));
  const commit = (what: string) => scopeRef.current.commit(`Zones ${what}`);

  // The wheel changes the number of zones. It is attached natively
  // (non-passive) so the dock doesn't scroll underneath; React's onWheel
  // can't preventDefault.
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      e.preventDefault();
      const cur = live();
      const next = stepSize(cur, e.deltaY < 0 ? 1 : -1);
      if (next.size === cur.size) return;
      write(next);
      commit("number of zones");
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const local = (e: { clientX: number; clientY: number; currentTarget: HTMLCanvasElement }) => {
    const pt = api.develop.framePoint(e.currentTarget, e.clientX, e.clientY);
    const px = Math.min(inner, Math.max(0, pt.x - BAR_INSET));
    const py = pt.y - BAR_INSET;
    return { px, x: px / inner, upper: py < (BAR_HEIGHT - 2 * BAR_INSET) * REFERENCE_SPLIT };
  };

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    const { x } = local(e);
    const press = pressBorder(live(), x);
    if (!press) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (press.changed) write(press.params);
    selectedRef.current = press.border;
    dragRef.current = { border: press.border, placed: press.changed, moved: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const { px, x, upper } = local(e);
    const drag = dragRef.current;
    if (drag) {
      const cur = live();
      const next = dragBorder(cur, drag.border, x);
      if (next === cur) return;
      write(next);
      drag.moved = true;
      return;
    }
    setPointer(px);
    const cur = live();
    onHover({ zone: hoverZone(zoneMap(cur), cur.size, x, upper, -1), upper });
  };

  const onPointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    if (drag?.moved) commit("move border");
    else if (drag?.placed) commit("place border");
  };

  const onContextMenu = (e: MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const next = removeMarker(live(), local(e).x);
    if (!next) return;
    write(next);
    commit("remove border");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (!kbd) return;
    const border = selectedRef.current;
    const cur = live();
    if (border <= 0 || border >= cur.size - 1) return;
    const step = e.shiftKey ? NUDGE_COARSE : NUDGE;
    const dx = e.key === "ArrowRight" || e.key === "ArrowUp" ? step : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -step : 0;
    if (dx !== 0) {
      e.preventDefault();
      const next = nudgeBorder(cur, border, dx);
      if (next === cur) return;
      write(next);
      commit("move border");
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      const map = zoneMap(cur);
      const next = removeMarker(cur, map[border]);
      if (!next) return;
      write(next);
      commit("remove border");
    }
  };

  return (
    <div ref={wrapRef} style={{ width: "100%" }}>
      <canvas
        ref={canvasRef}
        aria-label="Lightness zones"
        title={kbd ? `${TIP}\n${KEYS_TIP}` : TIP}
        tabIndex={kbd ? 0 : undefined}
        // Core's window shortcuts (photo stepping, Delete) defer their bare keys to a focused target with it.
        data-keyboard-capture={kbd ? "" : undefined}
        style={{ display: "block", width: "100%", height: BAR_HEIGHT, touchAction: "none" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => {
          if (dragRef.current) return;
          setPointer(null);
          onHover(null);
        }}
        onContextMenu={onContextMenu}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}
