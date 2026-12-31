// The Zones panel in the module's order: the zone preview, the zone bar, and
// a Zones slider for the number of zones beside the bar's wheel, so the count
// can be found and typed. Under them, the button that reads the photo.
//
// It edits whatever useParamScope hands it: the photo's bag in the dock, a
// mask's in the Masking panel's Adjust tab. The preview, the zone lit on the
// photo and the reading measure the whole photo, so a mask's panel shows none
// of them.
//
// The zone the pointer is on, over the bar or over the photo, lights in the
// preview and on the photo (view.ts). Over the photo it is the pointed
// tone's zone before the zones move it, as the bar's lower band shows it.

import { setSize } from "./edit";
import { MAX_SIZE, MIN_SIZE, bordersOf, zonesOf } from "./model";
import { bagPatch, editParams } from "./params";
import { POINTING_TOOL, usePointed } from "./Pointing";
import { readZone } from "./reading";
import { React, api } from "./rt";
import { startSize, useStartSize } from "./settings";
import { showZone } from "./view";
import { ZoneBar, type Hover } from "./ZoneBar";
import { ZonePreview } from "./ZonePreview";

const READ_TIP = "Point at the photo to read the zone under the pointer and light that zone up. Esc ends it.";

export function ZonesPanel() {
  const { useEffect, useRef, useState } = React;
  const { Slider } = api.components;
  const { Button, Stack } = api.ui;
  const scope = api.develop.useParamScope();
  const t = api.i18n.useT();
  const start = useStartSize();
  const p = editParams(scope.getParams(), start);
  const [hover, setHover] = useState<Hover | null>(null);
  const [output, setOutput] = useState(false);
  const held = api.develop.useCanvasToolHeld();
  const pointed = usePointed();
  const dock = scope.maskId === null;
  const heldRef = useRef(held);
  heldRef.current = held;

  const onHover = (h: Hover | null) => {
    setHover(h);
    if (h) setOutput(h.upper);
  };

  const pointedZone = dock && held && pointed ? readZone(p.size, pointed.L).zone : null;
  const lit = !dock ? null : hover ? { zone: hover.zone, output: hover.upper } : pointedZone !== null ? { zone: pointedZone, output: false } : null;
  const markers = p.zones.join(",");

  useEffect(() => {
    if (dock) showZone(editParams(scope.getParams(), start), lit ? lit.zone : null, lit ? lit.output : false);
  }, [dock, lit?.zone, lit?.output, p.size, markers]);

  useEffect(
    () => () => {
      if (!dock) return;
      api.develop.setViewValues(null);
      if (heldRef.current) api.develop.setCanvasTool(null);
    },
    [dock],
  );

  // A mask's copy sits in the mask card, which insets its body already.
  return (
    <Stack gap={6} style={dock ? { padding: 12 } : undefined}>
      {dock ? <ZonePreview params={p} zone={lit ? lit.zone : -1} output={pointedZone !== null && !hover ? false : output} /> : null}
      <ZoneBar params={p} onHover={onHover} />
      <Slider
        label={t("Zones")}
        value={zonesOf(p.size)}
        min={zonesOf(MIN_SIZE)}
        max={zonesOf(MAX_SIZE)}
        step={1}
        defaultValue={zonesOf(start)}
        onChange={(v) => scope.setParams(bagPatch(setSize(editParams(scope.getParams(), startSize()), bordersOf(v))))}
        onCommit={() => scope.commit("Zones number of zones")}
      />
      {dock ? (
        <Button size="sm" active={held} title={t(READ_TIP)} onClick={() => api.develop.setCanvasTool(held ? null : POINTING_TOOL)}>
          {t("Read on image")}
        </Button>
      ) : null}
    </Stack>
  );
}
