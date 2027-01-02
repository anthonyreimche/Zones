// What activate() registers: the stage, the view's zone highlight and the
// panel (with its mask sub-panel), named under the manifest's id;
// deactivate() takes the stages out.

import { describe, expect, it } from "vitest";
import manifest from "../safelight.json";
import pkg from "../package.json";
import { PANEL_ID, activate, deactivate } from "../src/index";
import { ZonesPanel } from "../src/Panel";
import { DEFAULT_PARAMS } from "../src/model";
import { EXT_ID, PARAM_KEYS, STAGE_ID, UNTOUCHED, bagPatch, qualified, readParams } from "../src/params";
import { VIEW_STAGE_ID } from "../src/view";
import { fakeApi } from "./support/fake-api";

describe("activate", () => {
  it("registers the stage and the zone highlight", () => {
    const rig = fakeApi();
    activate(rig.api);
    expect(rig.stages.map((s) => s.id)).toEqual([STAGE_ID, VIEW_STAGE_ID]);
  });

  it("registers the panel in Develop, and for masks over every param", () => {
    const rig = fakeApi();
    activate(rig.api);
    expect(rig.panels).toHaveLength(1);
    expect(rig.panels[0]).toMatchObject({
      id: PANEL_ID,
      title: "Zones",
      component: ZonesPanel,
      defaultDock: { module: "develop", direction: "right" },
      mask: { component: ZonesPanel, owns: [...PARAM_KEYS.map(qualified), UNTOUCHED] },
    });
  });

  it("names its contributions under the manifest's id", () => {
    expect(EXT_ID).toBe(manifest.id);
    expect(PANEL_ID.startsWith(`${manifest.id}.`)).toBe(true);
    expect(STAGE_ID.startsWith(`${manifest.id}.`)).toBe(true);
    expect(VIEW_STAGE_ID.startsWith(`${manifest.id}.`)).toBe(true);
  });

  it("resets to the defaults from the panel header, as one step", () => {
    const zones = [...DEFAULT_PARAMS.zones];
    zones[4] = 0.5;
    const rig = fakeApi(bagPatch({ size: 12, zones }));
    activate(rig.api);
    rig.panels[0].onReset?.();
    expect(rig.params()[qualified("size")]).toBe(10);
    expect(readParams(rig.params())).toEqual(DEFAULT_PARAMS);
    expect(rig.commits).toEqual(["Zones reset"]);
  });

  it("unregisters the stages on deactivate, once", () => {
    const rig = fakeApi();
    activate(rig.api);
    deactivate();
    deactivate();
    expect(rig.unregistered).toEqual([STAGE_ID, VIEW_STAGE_ID]);
  });
});

describe("the manifest", () => {
  it("has one version in both files, GPL-3.0-or-later, from its own repository", () => {
    expect(manifest.version).toBe("1.4.3");
    expect(pkg.version).toBe("1.4.3");
    expect(manifest.license).toBe("GPL-3.0-or-later");
    expect(pkg.license).toBe("GPL-3.0-or-later");
    expect(manifest.repository).toBe("anthonyreimche/Zones");
    expect(manifest.main).toBe("dist/index.js");
  });

  it("needs Safelight 3.2.11, for its languages", () => {
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("names no other program", () => {
    const text = JSON.stringify(manifest).toLowerCase();
    for (const name of ["darktable", "libre-dt-lab", "ansel", "lightroom"]) expect(text).not.toContain(name);
  });
});
