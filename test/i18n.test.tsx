// Zones in the interface's language (Safelight 3.2.11, #326). Its text is keyed
// by the English: the panel reads it through api.i18n, and what it registers
// (the panel's title) Safelight translates under the same key. Every locale
// file translates every key the extension shows.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import manifest from "../safelight.json";
import { activate } from "../src/index";
import { DEFAULT_PARAMS } from "../src/model";
import { ZonesPanel } from "../src/Panel";
import { bagPatch } from "../src/params";
import { React } from "../src/rt";
import type { FloatFrame } from "../src/safelight";
import { fakeApi } from "./support/fake-api";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");
const locale = (code: string): Record<string, string> => JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const frame = (): FloatFrame => {
  const width = 16;
  const height = 8;
  const data = new Float32Array(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set([0.2, 0.2, 0.2, 1], 4 * i);
  return { data, width, height, space: { encoding: "linear", primaries: "rec709" }, point: "pre-output" };
};

const flush = () => act(() => new Promise((r) => setTimeout(r, 200)));

afterEach(cleanup);

/** Every key Zones shows: what it registers, and what its panel asks for
 *  before the photo has rendered, after, and as a mask's. */
async function shownKeys(): Promise<Set<string>> {
  const keys = new Set<string>([manifest.name]);
  const marked = bagPatch({ ...DEFAULT_PARAMS, zones: DEFAULT_PARAMS.zones.map((z, i) => (i === 4 ? 0.45 : z)) });

  const idle = fakeApi(marked);
  activate(idle.api);
  for (const p of idle.panels) keys.add(p.title);
  render(<ZonesPanel />);
  for (const { title, component: Section } of idle.sections) {
    if (title) keys.add(title);
    if (Section) render(<Section />);
  }
  cleanup();

  const rendered = fakeApi(marked);
  rendered.setFloatFrame(frame());
  activate(rendered.api);
  render(<ZonesPanel />);
  await flush();
  expect(screen.getByLabelText("Zone preview")).toBeTruthy();
  cleanup();

  const pointing = fakeApi(marked);
  pointing.setFloatFrame(frame());
  activate(pointing.api);
  render(<ZonesPanel />);
  await flush();
  fireEvent.click(screen.getByRole("button"));
  const tool = pointing.canvasTool();
  if (!tool) throw new Error("no canvas tool held");
  act(() => pointing.setImageRect({ x: 0, y: 0, w: 16, h: 8 }));
  const overlay = render(<tool.overlay rect={{ x: 0, y: 0, w: 16, h: 8 }} />);
  pointing.setFramePoint(() => ({ x: 4, y: 4 }));
  fireEvent.pointerMove(overlay.container.firstElementChild as HTMLElement, { clientX: 0, clientY: 0, pointerId: 1 });
  expect(screen.getByTestId("zones-reading")).toBeTruthy();
  cleanup();

  const mask = fakeApi(marked);
  activate(mask.api);
  mask.setMask("mask-1");
  render(<ZonesPanel />);

  for (const rig of [idle, rendered, pointing, mask]) for (const k of rig.asked) keys.add(k);
  return keys;
}

describe("Zones in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", async () => {
    const keys = [...(await shownKeys())].sort();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels the bar, its borders and the slider in the language in use, and keeps Undo's step names in English", () => {
    const de = locale("de");
    const rig = fakeApi(bagPatch(DEFAULT_PARAMS), { language: "de", messages: de });
    activate(rig.api);
    const { container } = render(<ZonesPanel />);
    const bar = rig.markerStrip(de["Lightness zones"]);
    expect(bar.handleLabels?.[2]).toBe(de["Border {number}"].replace("{number}", "3"));
    expect(bar.title?.split("\n")[1]).toBe(de["Scroll to change the number of zones"]);
    expect(screen.getByText(de["The zones appear here once the photo has rendered."])).toBeTruthy();
    const slider = rig.sliders(container)[0];
    expect(slider.label).toBe(de.Zones);
    act(() => slider.onCommit?.());
    expect(rig.commits).toEqual(["Zones number of zones"]);
  });
});
