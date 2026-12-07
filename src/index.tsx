// Zones, a Safelight extension (GPL-3.0-or-later).
//
// The zone system: lightness divided into zones whose borders you move, each
// zone's range of L* mapped linearly onto its new range. Registers the
// display-adjust stage (stage.ts) and the Develop panel (Panel.tsx), which
// also edits a mask's zones in the Masking panel.

import { ZonesPanel } from "./Panel";
import { EXT_ID, PARAM_KEYS, STAGE_ID, qualified, resetPatch } from "./params";
import { api, initRuntime } from "./rt";
import type { SafelightAPI } from "./safelight";
import { zonesStage } from "./stage";

export const PANEL_ID = `${EXT_ID}.panel`;

// Null until activate() runs.
let activeHost: SafelightAPI | null = null;

function reset(): void {
  const dev = api.stores.useDevelopStore.getState();
  dev.setDynParams(resetPatch());
  void dev.commitEdit("Zones reset", { detail: "All settings" });
}

export function activate(host: SafelightAPI): void {
  initRuntime(host);
  activeHost = host;
  // While no border holds a marker `active` is 0: the renderer leaves the
  // stage out, so an untouched photo renders bit for bit unchanged.
  host.registerProcessingStage(zonesStage());
  host.registerPanel({
    id: PANEL_ID,
    title: "Zones",
    component: ZonesPanel,
    defaultDock: { module: "develop", direction: "right", width: 268 },
    modules: ["develop"],
    onReset: reset,
    mask: { component: ZonesPanel, owns: PARAM_KEYS.map(qualified) },
  });
}

export function deactivate(): void {
  const host = activeHost;
  if (!host) return;
  activeHost = null;
  // A throw here would skip the host's sweep of this extension's
  // registrations, so a failure is logged instead.
  try {
    host.unregisterProcessingStage(STAGE_ID);
  } catch (err) {
    console.warn("[zones] deactivate failed:", err);
  }
}
