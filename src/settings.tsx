// Preferences ▸ Zones: how many zones a photo or mask starts with. It is kept
// in api.settings and never in an edit; params.ts's editParams shows it only
// where Zones hasn't been used yet, so changing it leaves every edit alone. It
// counts as the panel's Zones slider does.

import { DEFAULT_SIZE, MAX_SIZE, MIN_SIZE, isSize } from "./model";
import { React, api } from "./rt";
import type { SettingsContribution } from "./safelight";

export const START_SIZE = "startSize";

const TIP =
  "How many zones Zones starts with on a photo or mask you haven't used it on, counted as its Zones slider counts them: 12 gives zones 0 to X. Photos and masks you have used it on keep the zones they have.";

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
      value={useStartSize()}
      min={MIN_SIZE}
      max={MAX_SIZE}
      step={1}
      defaultValue={DEFAULT_SIZE}
      onChange={(size) => api.settings.set(START_SIZE, size)}
    />
  );
}

export const SETTINGS: SettingsContribution = {
  title: "Zones",
  fields: [],
  component: ZonesPreferences,
  keywords: ["zones to start with", "number of zones", "default", "zone system"],
};
