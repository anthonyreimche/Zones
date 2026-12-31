// The panel: the zone preview (the dock's only), the zone bar on core's
// marker strip (press a border to place a marker and drag it, right-click to
// remove it, the wheel and the Zones slider for the count, arrows and Delete
// on a focused marker) and the hovered zone. Every gesture is one undo step;
// drags write the bag live and commit on release.

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { activate } from "../src/index";
import { DEFAULT_PARAMS, NO_MARKER, lightnessOfLinear, mapLightness, mapping, zoneMap, type Params } from "../src/model";
import { ZonesPanel } from "../src/Panel";
import { bagPatch, readParams, resetPatch } from "../src/params";
import { formatReading, readZone, zoneBand } from "../src/reading";
import { React } from "../src/rt";
import type { FloatFrame } from "../src/safelight";
import { BAND_KEY } from "../src/view";
import { BANDS_HEIGHT, BAR_WIDTH, REFERENCE_SPLIT } from "../src/ZoneBar";
import { fakeApi } from "./support/fake-api";

const withMarkers = (size: number, markers: Record<number, number>): Params => {
  const zones = [...DEFAULT_PARAMS.zones];
  for (const [k, v] of Object.entries(markers)) zones[Number(k)] = v;
  return { size, zones };
};

const greyFrame = (): FloatFrame => {
  const width = 48;
  const height = 32;
  const data = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const v = 0.01 + (0.9 * x) / width;
      data.set([v, v, v, 1], 4 * (y * width + x));
    }
  return { data, width, height, space: { encoding: "linear", primaries: "rec709" }, point: "pre-output" };
};

function setup(initial: Params = DEFAULT_PARAMS, mask: string | null = null) {
  const rig = fakeApi(bagPatch(initial));
  rig.setFloatFrame(greyFrame());
  activate(rig.api);
  rig.setMask(mask);
  const view = render(<ZonesPanel />);
  const bands = () => screen.getByLabelText("Zones drawn") as HTMLCanvasElement;
  bands().getBoundingClientRect = () =>
    ({ left: 0, top: 0, right: BAR_WIDTH, bottom: BANDS_HEIGHT, x: 0, y: 0, width: BAR_WIDTH, height: BANDS_HEIGHT, toJSON: () => ({}) }) as DOMRect;
  /** A point on the bands: x across the zones, in the lower (mapped) band unless `upper`. */
  const at = (x: number, upper = false) => ({
    clientX: x * BAR_WIDTH,
    clientY: (upper ? 0.1 : 0.7) * BANDS_HEIGHT,
    pointerId: 1,
  });
  const params = () => readParams(rig.params());
  const bar = () => rig.markerStrip("Lightness zones");
  /** A gesture on a border, as core's marker strip reports it: taken, moved
   *  to each place in turn, let go. */
  const drag = (border: number, ...to: number[]) => {
    act(() => bar().onGrab?.(border - 1));
    for (const x of to)
      act(() => {
        const values = [...bar().values];
        values[border - 1] = x;
        bar().onChange(values, border - 1);
      });
    act(() => bar().onCommit?.());
  };
  const handle = (border: number) => screen.getByRole("slider", { name: `Border ${border}` });
  return { rig, view, bands, at, params, bar, drag, handle };
}

const flush = () => act(() => new Promise((r) => setTimeout(r, 200)));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** The colours the bands' canvas was handed, in order, from a 2D context that
 *  only records; the preview's canvas gets none, as jsdom gives it. */
function recordBands() {
  const styles: string[] = [];
  const ctx = new Proxy(
    {},
    {
      get: () => () => undefined,
      set: (_obj, key, value: unknown) => {
        if ((key === "fillStyle" || key === "strokeStyle") && typeof value === "string") styles.push(value);
        return true;
      },
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    return this.getAttribute("aria-label") === "Zones drawn" ? (ctx as CanvasRenderingContext2D) : null;
  } as unknown as HTMLCanvasElement["getContext"]);
  return { styles };
}

const zoneGreys = (size: number) =>
  Array.from({ length: size - 1 }, (_, i) => {
    const c = Math.round((255 * i) / (size - 2));
    return `rgb(${c}, ${c}, ${c})`;
  });

describe("the zone bar", () => {
  it("is core's marker strip over the zones, a marker on each inner border", () => {
    const { bar } = setup(withMarkers(10, { 4: 0.45 }));
    const map = zoneMap(withMarkers(10, { 4: 0.45 }));
    expect(bar().values).toEqual(map.slice(1, 9));
    expect([bar().min, bar().max]).toEqual([0, 1]);
    expect(bar().handleLabels).toEqual(Array.from({ length: 8 }, (_, i) => `Border ${i + 1}`));
    expect(bar().pressMoves).toBe(false);
    expect(bar().revealOnHover).toBe(true);
    expect(bar().ownKeys?.split(" ")).toEqual(expect.arrayContaining(["Delete", "Backspace"]));
    expect(screen.getByLabelText("Lightness zones").contains(screen.getByLabelText("Zones drawn"))).toBe(true);
  });

  it("draws a handle only on a border with a marker", () => {
    const { bar } = setup(withMarkers(10, { 4: 0.45 }));
    expect(Array.from({ length: 8 }, (_, i) => bar().handleShown?.(i))).toEqual([false, false, false, true, false, false, false, false]);
    expect(screen.getAllByRole("slider").map((h) => h.getAttribute("aria-label"))).toEqual(["Border 4"]);
  });

  it("takes the nearest inner border, and none at the ends, which never move", () => {
    const { bar } = setup();
    expect(bar().pick?.(0.34)).toBe(2);
    expect(bar().pick?.(0.56)).toBe(4);
    expect(bar().pick?.(0.02)).toBeNull();
    expect(bar().pick?.(0.98)).toBeNull();
  });

  it("places a marker on a border and drags it, as one step", () => {
    const { rig, bar, params } = setup();
    act(() => bar().onGrab?.(2));
    expect(params().zones[3]).toBe(Math.fround(3 / 9));
    act(() => bar().onChange(Object.assign([...bar().values], { 2: 0.38 }), 2));
    act(() => bar().onChange(Object.assign([...bar().values], { 2: 0.4 }), 2));
    act(() => bar().onCommit?.());
    expect(params().zones[3]).toBeCloseTo(0.4, 5);
    expect(rig.commits).toEqual(["Zones move border"]);
    expect(rig.details).toEqual(["Border 3 at L* 40"]);
  });

  it("reads a border's position as lightness", () => {
    const { bar } = setup();
    expect(bar().formatValue?.(0.4)).toBe("L* 40");
  });

  it("keeps a placed marker that isn't dragged, as one step", () => {
    const { rig, drag, params } = setup();
    drag(5);
    expect(params().zones[5]).toBe(Math.fround(5 / 9));
    expect(rig.commits).toEqual(["Zones place border"]);
  });

  it("makes no step for a press on a marker that doesn't move it", () => {
    const { rig, drag, params } = setup(withMarkers(10, { 3: 0.3 }));
    drag(3);
    expect(params().zones[3]).toBe(0.3);
    expect(rig.commits).toEqual([]);
  });

  it("stops a drag at the neighbouring borders", () => {
    const { drag, params } = setup(withMarkers(10, { 3: 0.3 }));
    drag(3, 0.35, 0.6);
    expect(params().zones[3]).toBeCloseTo(0.35, 5);
  });

  it("removes a marker on right-click", () => {
    const { rig, params } = setup(withMarkers(10, { 3: 0.3, 6: 0.7 }));
    const menu = fireEvent.contextMenu(screen.getByLabelText("Lightness zones"), { clientX: 31 });
    expect(menu).toBe(false);
    expect(params().zones[3]).toBe(NO_MARKER);
    expect(params().zones[6]).toBe(0.7);
    expect(rig.commits).toEqual(["Zones remove border"]);
    expect(rig.details).toEqual(["Border 3 removed"]);
  });

  it("changes the number of zones with the wheel, keeping the dock still", () => {
    const { rig, params } = setup();
    const el = screen.getByLabelText("Lightness zones");
    expect(fireEvent.wheel(el, { deltaY: -100 })).toBe(false);
    expect(params().size).toBe(11);
    fireEvent.wheel(el, { deltaY: 100 });
    fireEvent.wheel(el, { deltaY: 100 });
    expect(params().size).toBe(9);
    expect(rig.commits).toEqual(["Zones number of zones", "Zones number of zones", "Zones number of zones"]);
  });

  it("nudges a focused marker with the arrows, further with Shift, and removes it with Delete", () => {
    const { rig, handle, params } = setup(withMarkers(10, { 4: 0.45 }));
    fireEvent.keyDown(handle(4), { key: "ArrowRight" });
    expect(params().zones[4]).toBeCloseTo(0.46, 5);
    fireEvent.keyDown(handle(4), { key: "ArrowLeft", shiftKey: true });
    expect(params().zones[4]).toBeCloseTo(0.41, 5);
    fireEvent.keyDown(handle(4), { key: "Delete" });
    expect(params().zones[4]).toBe(NO_MARKER);
    expect(rig.commits).toEqual(["Zones move border", "Zones move border", "Zones remove border"]);
  });

  it("keeps the slider's own keys from stepping a marker it nudges itself", () => {
    const { handle } = setup(withMarkers(10, { 4: 0.45 }));
    expect(fireEvent.keyDown(handle(4), { key: "ArrowRight" })).toBe(false);
    expect(fireEvent.keyDown(handle(4), { key: "Delete" })).toBe(false);
  });

  it("draws only the zones' greys: its frame and handles are core's", () => {
    const drawn = recordBands();
    setup(withMarkers(10, { 4: 0.45 }));
    expect(drawn.styles.length).toBeGreaterThan(0);
    for (const c of drawn.styles) expect(zoneGreys(10)).toContain(c);
  });

  it("says how to use it", () => {
    const { bar } = setup();
    expect(bar().title).toMatch(/scroll/i);
    expect(bar().title).toMatch(/arrow keys/i);
    expect(bar().title).not.toMatch(/darktable/i);
  });
});

describe("the Zones slider", () => {
  it("counts the zones the bar draws", () => {
    const drawn = recordBands();
    const { rig, view } = setup(withMarkers(12, { 4: 0.45 }));
    expect(rig.sliders(view.container)[0].value).toBe(11);
    expect(new Set(drawn.styles).size).toBe(11);
  });

  it("sets the count as that many wheel steps would, and commits on release", () => {
    const { rig, view, params } = setup(withMarkers(10, { 3: 0.3, 11: 0.97 }));
    const slider = rig.sliders(view.container)[0];
    expect(slider).toMatchObject({ label: "Zones", value: 9, min: 3, max: 23, step: 1, defaultValue: 9 });
    act(() => slider.onChange(11));
    expect(params().size).toBe(12);
    expect(params().zones[11]).toBe(NO_MARKER);
    expect(params().zones[3]).toBe(0.3);
    act(() => slider.onCommit?.());
    expect(rig.commits).toEqual(["Zones number of zones"]);
  });
});

describe("the panel's inset", () => {
  const stack = (root: HTMLElement) => root.querySelector<HTMLElement>("[data-stack]");

  it("insets its content as the dock's core panels do", () => {
    const { view } = setup();
    expect(stack(view.container)?.style.padding).toBe("12px");
  });

  it("adds no inset in a mask's card, which insets its body already", () => {
    const { view } = setup(DEFAULT_PARAMS, "mask-1");
    expect(stack(view.container)?.style.padding).toBe("");
  });
});

describe("the preview", () => {
  it("says it is waiting in the kit's muted small text until the photo has rendered", () => {
    const rig = fakeApi(bagPatch(DEFAULT_PARAMS));
    activate(rig.api);
    render(<ZonesPanel />);
    const note = screen.getByText(/once the photo has rendered/);
    expect(note.getAttribute("data-text-tone")).toBe("muted");
    expect(note.getAttribute("data-text-size")).toBe("sm");
  });


  it("renders the photo with this stage idle, as linear floats", async () => {
    const { rig } = setup(withMarkers(10, { 5: 0.7 }));
    await flush();
    expect(rig.floatRenders).toHaveLength(1);
    expect(rig.floatRenders[0].options).toEqual({
      paramBag: resetPatch(),
      space: { encoding: "linear", primaries: "rec709" },
      point: "pre-output",
    });
    expect(screen.getByLabelText("Zone preview")).toBeTruthy();
  });

  it("is not drawn in a mask, where it would measure the whole photo", async () => {
    const { rig } = setup(DEFAULT_PARAMS, "mask-1");
    await flush();
    expect(rig.floatRenders).toHaveLength(0);
    expect(screen.queryByLabelText("Zone preview")).toBeNull();
  });

  it("shows which zones it is drawing while the pointer is over the bar", async () => {
    const { bands, at } = setup(withMarkers(10, { 5: 0.7 }));
    await flush();
    fireEvent.pointerMove(bands(), at(0.5, true));
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zones")).toBe("output");
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zone")).toBe("4");
    fireEvent.pointerMove(bands(), at(0.8));
    const map = zoneMap(withMarkers(10, { 5: 0.7 }));
    const zone = map.findIndex((v, k) => k < 9 && 0.8 >= v && 0.8 < map[k + 1]);
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zones")).toBe("input");
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zone")).toBe(String(zone));
    fireEvent.pointerLeave(bands());
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zone")).toBe("-1");
  });

  it("reads the pointer over the bands through the host's framePoint", async () => {
    const { rig, bands } = setup();
    await flush();
    rig.setFramePoint(() => ({ x: 0.5 * BAR_WIDTH, y: 0.1 * BANDS_HEIGHT }));
    fireEvent.pointerMove(bands(), { clientX: 0, clientY: 0, pointerId: 1 });
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zone")).toBe("4");
  });

  it("uses the reference split for the bands", () => {
    expect(REFERENCE_SPLIT).toBe(0.3);
  });
});

describe("the zone on the photo", () => {
  it("lights the hovered zone on the photo, as the bar's band reads it, and clears it as the pointer leaves", async () => {
    const p = withMarkers(10, { 5: 0.7 });
    const { rig, bands, at } = setup(p);
    await flush();
    fireEvent.pointerMove(bands(), at(0.5, true));
    expect(rig.viewValues.at(-1)).toEqual({ [BAND_KEY]: [...zoneBand(p, 4, true), 1, 0] });
    fireEvent.pointerMove(bands(), at(0.8));
    const map = zoneMap(p);
    const zone = map.findIndex((v, k) => k < 9 && 0.8 >= v && 0.8 < map[k + 1]);
    expect(rig.viewValues.at(-1)).toEqual({ [BAND_KEY]: [...zoneBand(p, zone, false), 1, 0] });
    fireEvent.pointerLeave(bands());
    expect(rig.viewValues.at(-1)).toBeNull();
  });

  it("clears the highlight when the panel closes", async () => {
    const { rig, bands, at, view } = setup();
    await flush();
    fireEvent.pointerMove(bands(), at(0.5, true));
    view.unmount();
    expect(rig.viewValues.at(-1)).toBeNull();
  });

  it("leaves the photo alone from a mask's panel, whose zones are the mask's", () => {
    const { rig, bands, at } = setup(DEFAULT_PARAMS, "mask-1");
    fireEvent.pointerMove(bands(), at(0.5, true));
    expect(rig.viewValues.filter((v) => v !== null)).toEqual([]);
  });
});

describe("reading the photo", () => {
  const button = () => screen.getByRole("button", { name: "Read on image" });

  /** The tool's overlay over a photo laid out at the preview frame's own size,
   *  with the pointer moved to frame pixel (x, y). */
  function point(rig: ReturnType<typeof setup>["rig"], x: number, y: number) {
    const tool = rig.canvasTool();
    if (!tool) throw new Error("no canvas tool held");
    act(() => rig.setImageRect({ x: 0, y: 0, w: 48, h: 32 }));
    const overlay = render(<tool.overlay rect={{ x: 0, y: 0, w: 48, h: 32 }} />);
    const surface = overlay.container.firstElementChild as HTMLElement;
    rig.setFramePoint(() => ({ x: x + 0.5, y: y + 0.5 }));
    fireEvent.pointerMove(surface, { clientX: 0, clientY: 0, pointerId: 1 });
    return { overlay, surface };
  }

  /** The grey frame's lightness at column x. */
  const lightnessAt = (x: number) => {
    const v = 0.01 + (0.9 * x) / 48;
    return lightnessOfLinear(v, v, v);
  };

  it("holds the canvas with a zoomable tool while the button is on, and lets it go when pressed again", () => {
    const { rig } = setup();
    expect(button().getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(button());
    expect(rig.canvasTool()?.zoomable).toBe(true);
    expect(button().getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(button());
    expect(rig.canvasTool()).toBeNull();
  });

  it("is a dock tool only: a mask's panel has no button", () => {
    setup(DEFAULT_PARAMS, "mask-1");
    expect(screen.queryByRole("button", { name: "Read on image" })).toBeNull();
  });

  it("lets the tool go when the panel closes", () => {
    const { rig, view } = setup();
    fireEvent.click(button());
    view.unmount();
    expect(rig.canvasTool()).toBeNull();
  });

  it("reads the zone under the pointer beside it, in numerals with the tenth", async () => {
    const { rig } = setup();
    await flush();
    fireEvent.click(button());
    point(rig, 20, 10);
    const reading = formatReading(readZone(DEFAULT_PARAMS.size, lightnessAt(20)));
    expect(screen.getByTestId("zones-reading").textContent).toBe(`Zone ${reading}`);
  });

  it("reads where the zone lands once the zones are moved", async () => {
    const p = withMarkers(10, { 4: 0.6 });
    const { rig } = setup(p);
    await flush();
    fireEvent.click(button());
    point(rig, 20, 10);
    const L = lightnessAt(20);
    const from = formatReading(readZone(p.size, L));
    const to = formatReading(readZone(p.size, mapLightness(mapping(p), L)));
    expect(screen.getByTestId("zones-reading").textContent).toBe(`Zone ${from} → ${to}`);
  });

  it("lights the pointed zone in the preview and on the photo, and lets it go off the photo", async () => {
    const p = withMarkers(10, { 4: 0.6 });
    const { rig } = setup(p);
    await flush();
    fireEvent.click(button());
    const { surface } = point(rig, 20, 10);
    const zone = readZone(p.size, lightnessAt(20)).zone;
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zone")).toBe(String(zone));
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zones")).toBe("input");
    expect(rig.viewValues.at(-1)).toEqual({ [BAND_KEY]: [...zoneBand(p, zone, false), 1, 0] });
    fireEvent.pointerLeave(surface);
    expect(screen.queryByTestId("zones-reading")).toBeNull();
    expect(screen.getByLabelText("Zone preview").getAttribute("data-zone")).toBe("-1");
    expect(rig.viewValues.at(-1)).toBeNull();
  });

  it("reads nothing off the photo", async () => {
    const { rig } = setup();
    await flush();
    fireEvent.click(button());
    point(rig, 60, 10);
    expect(screen.queryByTestId("zones-reading")).toBeNull();
  });
});
