// Reading the photo: an on-image tool armed from the panel. Over the photo it
// reads the zone under the pointer beside it ("Zone V.4", or "Zone III.2 →
// IV.1" once the zones are moved) and hands the pointed lightness to the
// panel, which lights that zone in the preview and on the photo. It reads the
// preview's frame (capture.ts), the photo with Zones idle, so a reading costs
// no render. The tool is zoomable: core hands Ctrl, Cmd and Space to pan and
// zoom, and Esc lets it go.

import type { PointerEvent } from "react";
import { mapLightness, mapping } from "./model";
import { editParams } from "./params";
import { usePreviewSource, type PreviewSource } from "./capture";
import { formatReading, readZone } from "./reading";
import { React, api } from "./rt";
import { useStartSize } from "./settings";
import type { CanvasTool, OverlayPoint, OverlayRect, OverlayRect2 } from "./safelight";

export interface Pointed {
  /** The pointer in the overlay's layout px. */
  at: OverlayPoint;
  /** The photo's lightness there with Zones idle. */
  L: number;
}

let pointed: Pointed | null = null;
const listeners = new Set<() => void>();

function setPointed(next: Pointed | null): void {
  pointed = next;
  for (const l of listeners) l();
}

export function usePointed(): Pointed | null {
  return React.useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => void listeners.delete(onChange);
    },
    () => pointed,
  );
}

/** The preview frame's lightness under `at`, or null off the photo. */
export function lightnessAt(source: PreviewSource, imageRect: OverlayRect, at: OverlayPoint): number | null {
  if (imageRect.w <= 0 || imageRect.h <= 0) return null;
  const u = (at.x - imageRect.x) / imageRect.w;
  const v = (at.y - imageRect.y) / imageRect.h;
  if (!(u >= 0 && u < 1 && v >= 0 && v < 1)) return null;
  const { L, width, height } = source.frame;
  return L[Math.floor(v * height) * width + Math.floor(u * width)];
}

function Readout({ at, L }: Pointed) {
  const t = api.i18n.useT();
  const tokens = api.ui.tokens;
  const p = editParams(api.stores.useDevelopStore((s) => s.paramBag), useStartSize());
  const from = formatReading(readZone(p.size, L));
  const to = formatReading(readZone(p.size, mapLightness(mapping(p), L)));
  const reading = from === to ? from : `${from} → ${to}`;
  return (
    <div
      data-testid="zones-reading"
      style={{
        position: "absolute",
        left: at.x + 14,
        top: at.y + 14,
        padding: "1px 5px",
        borderRadius: 3,
        background: tokens.surface1,
        color: tokens.textPrimary,
        border: `1px solid ${tokens.borderSubtle}`,
        boxShadow: tokens.shadowOverlay,
        pointerEvents: "none",
        whiteSpace: "nowrap",
      }}
    >
      <api.ui.Text size="xs">{t("Zone {reading}", { reading })}</api.ui.Text>
    </div>
  );
}

function PointingOverlay(_props: { rect: OverlayRect2 }) {
  const source = usePreviewSource();
  const { imageRect } = api.develop.useDevelopOverlay();
  const current = usePointed();

  React.useEffect(() => () => setPointed(null), []);

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const at = api.develop.framePoint(e.currentTarget, e.clientX, e.clientY);
    const L = source && imageRect ? lightnessAt(source, imageRect, at) : null;
    setPointed(L === null ? null : { at, L });
  };

  return (
    <div
      style={{ position: "absolute", inset: 0, cursor: api.cursors.resolve("crosshair") }}
      onPointerMove={onPointerMove}
      onPointerLeave={() => setPointed(null)}
    >
      {current ? <Readout {...current} /> : null}
    </div>
  );
}

export const POINTING_TOOL: CanvasTool = {
  overlay: PointingOverlay,
  zoomable: true,
};
