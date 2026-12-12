// The Zones panel in the module's order: the zone preview, the zone bar, and
// a Zones slider for the number of zones beside the bar's wheel, so the count
// can be found and typed.
//
// It edits whatever useParamScope hands it: the photo's bag in the dock, a
// mask's in the Masking panel's Adjust tab. The preview measures the whole
// photo, so a mask's panel doesn't show it.

import { setSize } from "./edit";
import { DEFAULT_SIZE, MAX_SIZE, MIN_SIZE } from "./model";
import { bagPatch, readParams } from "./params";
import { React, api } from "./rt";
import { ZoneBar, type Hover } from "./ZoneBar";
import { ZonePreview } from "./ZonePreview";

export function ZonesPanel() {
  const { useState } = React;
  const { Slider } = api.components;
  const { Stack } = api.ui;
  const scope = api.develop.useParamScope();
  const t = api.i18n.useT();
  const p = readParams(scope.getParams());
  const [hover, setHover] = useState<Hover | null>(null);
  const [output, setOutput] = useState(false);

  const onHover = (h: Hover | null) => {
    setHover(h);
    if (h) setOutput(h.upper);
  };

  // A mask's copy sits in the mask card, which insets its body already.
  return (
    <Stack gap={6} style={scope.maskId === null ? { padding: 12 } : undefined}>
      {scope.maskId !== null ? null : <ZonePreview params={p} zone={hover ? hover.zone : -1} output={output} />}
      <ZoneBar params={p} onHover={onHover} />
      <Slider
        label={t("Zones")}
        value={p.size}
        min={MIN_SIZE}
        max={MAX_SIZE}
        step={1}
        defaultValue={DEFAULT_SIZE}
        onChange={(v) => scope.setParams(bagPatch(setSize(readParams(scope.getParams()), v)))}
        onCommit={() => scope.commit("Zones number of zones")}
      />
    </Stack>
  );
}
