// Preferences ▸ Zones: how many zones a photo or mask starts with. It is kept
// in api.settings and never in an edit; params.ts's editParams shows it only
// where Zones hasn't been used yet, so changing it leaves every edit alone. It
// is stored in borders, as an edit's `size` is, and shown in zones.

import { DEFAULT_SIZE, MAX_SIZE, MIN_SIZE, bordersOf, isSize, zonesOf } from "./model";
import { React, api } from "./rt";
import type { SettingsContribution } from "./safelight";

export const START_SIZE = "startSize";

const TIP =
  "How many zones Zones starts with on a photo or mask you haven't used it on. Photos and masks you have used it on keep the zones they have.";

/** In borders, as Params.size. */
export function startSize(): number {
  const stored = api.settings.get<unknown>(START_SIZE, DEFAULT_SIZE);
  return isSize(stored) ? stored : DEFAULT_SIZE;
}

/** startSize, followed as it changes in this window or another. */
export function useStartSize(): number {
  const [size, setSize] = React.useState(startSize);
  React.useEffect(() => api.settings.onChange(() => setSize(startSize())), []);
  return size;
}

function ZonesPreferences() {
  const { Slider } = api.components;
  const t = api.i18n.useT();
  return (
    <Slider
      label={t("Zones to start with")}
      title={t(TIP)}
      value={zonesOf(useStartSize())}
      min={zonesOf(MIN_SIZE)}
      max={zonesOf(MAX_SIZE)}
      step={1}
      defaultValue={zonesOf(DEFAULT_SIZE)}
      onChange={(zones) => api.settings.set(START_SIZE, bordersOf(zones))}
    />
  );
}

export const SETTINGS: SettingsContribution = {
  title: "Zones",
  fields: [],
  component: ZonesPreferences,
  keywords: ["zones to start with", "number of zones", "default", "zone system"],
};
