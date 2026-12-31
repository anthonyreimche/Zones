// A stand-in Safelight API for unit tests, over real React and zustand. It has
// only what this extension uses: reading any other member throws, naming it,
// so a test shows what to add here when the extension starts using more.
//
// The photo's edit is a param bag in a zustand store, so a panel re-renders
// when it changes. Reads fall back to the defaults of the registered stages'
// uniforms, as Safelight's do. Core's Slider and MarkerStrip are stubs that
// keep the props they were last drawn with, so a test can drive a drag and
// its release; the MarkerStrip draws the handles it is told to show and hands
// their keys, a right-click and the wheel to its props as core does. The
// develop store holds the same bag, with what the header's reset and the
// preview sampler use. `getParams` reads the bag as it is now, as the host's
// does, which a drag faster than React's renders relies on. A test can open
// the panel as a mask's (`maskId`), hand the preview a frame, stand in for
// the host's framePoint. The view values, the canvas tool and the canvas's
// geometry are recorded and settable, for the zone highlight and the pointer.

import * as React from "react";
import { create } from "zustand";
import type { DevelopSource, SamplerDevelop } from "../../src/capture";
import { EXT_ID } from "../../src/params";
import type {
  DevelopParams,
  ButtonProps,
  CanvasTool,
  DevelopOverlayState,
  FloatCaptureOptions,
  FloatFrame,
  PanelContribution,
  ParamScope,
  ProcessingStageContribution,
  MarkerStripProps,
  SafelightAPI,
  SettingsContribution,
  SliderProps,
  StackProps,
  TextProps,
} from "../../src/safelight";

interface FakeDevelop extends SamplerDevelop {
  setDynParams(patch: Record<string, unknown>): void;
  commitEdit(label: string): Promise<void>;
}

/** The members of SafelightAPI this fake implements, typed against the real
 *  thing; the develop store is the part of it the extension reads. */
type FakeMembers = Pick<SafelightAPI, "version" | "extensionId" | "react" | "registerPanel" | "registerProcessingStage" | "unregisterProcessingStage" | "registerSettings" | "settings" | "i18n"> & {
  components: Pick<SafelightAPI["components"], "Slider" | "MarkerStrip">;
  develop: Pick<
    SafelightAPI["develop"],
    "useParamScope" | "renderPhotoFloatFrame" | "framePoint" | "setViewValues" | "setCanvasTool" | "useCanvasToolHeld" | "useDevelopOverlay"
  >;
  ui: Pick<SafelightAPI["ui"], "Stack" | "Text" | "Button" | "tokens">;
  cursors: Pick<SafelightAPI["cursors"], "resolve">;
  stores: { useDevelopStore: DevelopSource & { getState(): FakeDevelop } };
};

export interface FloatRender {
  photoId: string;
  options: FloatCaptureOptions | undefined;
}

export interface Rig {
  api: SafelightAPI;
  panels: PanelContribution[];
  stages: ProcessingStageContribution[];
  /** The photo's param bag, by qualified key, without defaults. */
  params(): Readonly<Record<string, unknown>>;
  /** The labels of the undo steps the extension made, in order. */
  commits: string[];
  /** The one-line details those steps carried, in order. */
  details: string[];
  /** The latest props of each slider drawn in `root`, in document order. */
  sliders(root: ParentNode): SliderProps[];
  /** The props the marker strip named `label` last rendered with. */
  markerStrip(label: string): MarkerStripProps;
  /** The stage ids unregistered, in order. */
  unregistered: string[];
  /** Panels drawn from now on edit this mask's scope (null: the photo's). */
  setMask(maskId: string | null): void;
  /** What renderPhotoFloatFrame answers, and what it was asked. */
  setFloatFrame(frame: FloatFrame | null): void;
  floatRenders: FloatRender[];
  /** Answers framePoint from now on (null: the element's offset, at zoom 1). */
  setFramePoint(point: FramePoint | null): void;
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
  /** Each setViewValues call's values, in order. */
  viewValues: (Record<string, unknown> | null)[];
  /** The canvas tool the extension holds, or null. */
  canvasTool(): CanvasTool | null;
  /** The Preferences sections registered. */
  sections: SettingsContribution[];
  /** Stores a preference, as Preferences does. */
  setPref(key: string, value: unknown): void;
  /** Adds the panel to a mask, or resets it there: core writes each owned
   *  value's registered default into the scope's bag. */
  seedMask(): void;
  /** Where useDevelopOverlay says the photo sits. */
  setImageRect(rect: DevelopOverlayState["imageRect"]): void;
}

export type FramePoint = SafelightAPI["develop"]["framePoint"];

const TOKENS: SafelightAPI["ui"]["tokens"] = {
  surface0: "var(--color-surface-0)",
  surface1: "var(--color-surface-1)",
  surface2: "var(--color-surface-2)",
  surface3: "var(--color-surface-3)",
  surface4: "var(--color-surface-4)",
  border: "var(--color-border)",
  borderSubtle: "var(--color-border-subtle)",
  textPrimary: "var(--color-text-primary)",
  textSecondary: "var(--color-text-secondary)",
  textMuted: "var(--color-text-muted)",
  accent: "var(--color-accent)",
  accentHover: "var(--color-accent-hover)",
  sliderFill: "var(--color-slider-fill)",
  rating: "var(--color-rating)",
  labelRed: "var(--color-label-red)",
  labelYellow: "var(--color-label-yellow)",
  labelGreen: "var(--color-label-green)",
  labelBlue: "var(--color-label-blue)",
  labelPurple: "var(--color-label-purple)",
  white: "var(--color-white)",
  fontMono: "var(--font-mono)",
  fontCode: "var(--font-code)",
  text2xs: "var(--sl-text-2xs)",
  textXs: "var(--sl-text-xs)",
  textSm: "var(--sl-text-sm)",
  headingCase: "var(--sl-heading-case)",
  headingTracking: "var(--sl-heading-tracking)",
  shadowMenu: "var(--shadow-menu)",
  shadowOverlay: "var(--shadow-overlay)",
  scrim: "var(--color-scrim)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)",
  rowSelected: "var(--sl-row-selected)",
};

/** Fills `{name}` placeholders the way core does; plural forms aren't needed here. */
const fill = (text: string, values?: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));

/** `language` and `messages` stand in for the interface's language and the
 *  extension's locale file for it. */
export function fakeApi(
  initial: Record<string, unknown> = {},
  { language = "en", messages = {} as Record<string, string>, prefs = {} as Record<string, unknown> } = {},
): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return fill(messages[key] ?? key, values);
  };
  const panels: PanelContribution[] = [];
  const stages: ProcessingStageContribution[] = [];
  const commits: string[] = [];
  const details: string[] = [];
  const unregistered: string[] = [];
  const sections: SettingsContribution[] = [];
  const stored: Record<string, unknown> = { ...prefs };
  const settingsListeners = new Set<(key: string, value: unknown) => void>();
  const setPref = (key: string, value: unknown) => {
    stored[key] = value;
    for (const listener of settingsListeners) listener(key, value);
  };
  const floatRenders: FloatRender[] = [];
  const defaults = new Map<string, unknown>();
  const sliderProps = new Map<number, SliderProps>();
  const markerStripProps = new Map<string, MarkerStripProps>();
  let floatFrame: FloatFrame | null = null;
  let maskId: string | null = null;
  let framePoint: FramePoint | null = null;
  let nextSlider = 0;
  const viewValues: (Record<string, unknown> | null)[] = [];
  const canvas = create<{ tool: CanvasTool | null; imageRect: DevelopOverlayState["imageRect"] }>()(() => ({ tool: null, imageRect: null }));

  const offsetPoint: FramePoint = (el, x, y) => {
    const r = el.getBoundingClientRect();
    return { x: x - r.left, y: y - r.top };
  };

  const setBag = (patch: Record<string, unknown>) =>
    develop.setState((s) => {
      const next = { ...s.paramBag, ...patch };
      for (const [key, value] of Object.entries(patch)) if (value === undefined) delete next[key];
      return { paramBag: next, histogram: {} };
    });

  const develop = create<FakeDevelop>()(() => ({
    photoId: "photo-1",
    params: {} as DevelopParams,
    previewParams: null,
    paramBag: { ...initial },
    histogram: {},
    sourceSize: { width: 4096, height: 2731, fullWidth: 6000, fullHeight: 4000, native: true },
    setDynParams: (patch) => setBag(patch),
    commitEdit: async (label) => void commits.push(label),
  }));

  function useParamScope(): ParamScope {
    develop((s) => s.paramBag);
    return {
      maskId,
      getParam: (key) => {
        const bag = develop.getState().paramBag;
        return key in bag ? bag[key] : defaults.get(key);
      },
      getParams: () => develop.getState().paramBag,
      setParams: setBag,
      commit: (label, options) => {
        commits.push(label);
        if (options?.detail !== undefined) details.push(options.detail);
      },
    };
  }

  function Slider(props: SliderProps) {
    const id = React.useRef(nextSlider++).current;
    sliderProps.set(id, props);
    return React.createElement("div", { "data-slider": id }, `${props.label} ${props.value}`);
  }

  // Its track is 100 px wide from the origin, so a right-click's clientX is
  // the value in hundredths.
  function MarkerStrip(props: MarkerStripProps) {
    markerStripProps.set(props.label, props);
    const root = React.useRef<HTMLDivElement | null>(null);
    const latest = React.useRef(props);
    latest.current = props;
    React.useEffect(() => {
      const el = root.current;
      if (!el) return;
      const onWheel = (e: WheelEvent) => latest.current.onWheel?.(e);
      el.addEventListener("wheel", onWheel, { passive: false });
      return () => el.removeEventListener("wheel", onWheel);
    }, []);
    return React.createElement(
      "div",
      {
        ref: root,
        role: "group",
        "aria-label": props.label,
        title: props.title,
        onContextMenu: (e: React.MouseEvent<HTMLElement>) => props.onContextMenu?.(e.clientX / 100, e),
      },
      props.backdrop,
      ...props.values.map((v, i) =>
        props.handleShown && !props.handleShown(i)
          ? null
          : React.createElement("span", {
              key: i,
              role: "slider",
              tabIndex: 0,
              "aria-label": props.handleLabels?.[i],
              "data-handle": i,
              "data-pos": v,
              onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => props.onHandleKeyDown?.(i, e),
            }),
      ),
    );
  }

  const members: FakeMembers = {
    version: 1,
    extensionId: EXT_ID,
    react: React,
    registerPanel: (c) => void panels.push(c),
    registerProcessingStage: (c) => {
      stages.push(c);
      for (const u of c.uniforms) defaults.set(`${c.id}.${u.key}`, u.default);
      for (const d of c.dataKeys ?? []) if (typeof d !== "string") defaults.set(d.key.startsWith(`${c.id}.`) ? d.key : `${c.id}.${d.key}`, d.default);
    },
    unregisterProcessingStage: (id) => void unregistered.push(id),
    registerSettings: (c) => void sections.push(c),
    settings: {
      get: <T,>(key: string, fallback: T) => (key in stored ? (stored[key] as T) : fallback),
      set: setPref,
      onChange: (listener) => {
        settingsListeners.add(listener);
        return () => void settingsListeners.delete(listener);
      },
    },
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
    components: { Slider, MarkerStrip },
    develop: {
      useParamScope,
      renderPhotoFloatFrame: async (photoId, _params, options) => {
        floatRenders.push({ photoId, options });
        return floatFrame;
      },
      framePoint: (el, x, y) => (framePoint ?? offsetPoint)(el, x, y),
      setViewValues: (values) => void viewValues.push(values),
      setCanvasTool: (tool) => canvas.setState({ tool }),
      useCanvasToolHeld: () => canvas((s) => s.tool !== null),
      useDevelopOverlay: () => {
        const imageRect = canvas((s) => s.imageRect);
        const state: DevelopOverlayState = {
          rect: imageRect,
          imageRect,
          nonce: 0,
          toScreen: null,
          toImage: null,
          radiusToScreen: null,
          radiusToImage: null,
          region: null,
          imageAspect: 1.5,
          zoomScale: 1,
        };
        return state;
      },
    },
    cursors: { resolve: (token) => token },
    ui: {
      Stack: (props: StackProps) => React.createElement("div", { "data-stack": "", style: props.style }, props.children),
      Text: (props: TextProps) =>
        React.createElement("span", { "data-text-tone": props.tone ?? "primary", "data-text-size": props.size ?? "sm" }, props.children),
      Button: ({ active, variant, size, full, ...rest }: ButtonProps) =>
        React.createElement("button", { ...rest, "data-kit": "Button", "data-variant": variant ?? "secondary", "data-size": size ?? "md", "data-full": full ? "" : undefined, "aria-pressed": active }),
      tokens: TOKENS,
    },
    stores: { useDevelopStore: develop },
  };

  return {
    // The fake holds a part of the API; strict() makes reading any other part
    // fail loudly, so treating it as the whole is safe in these tests.
    api: strict(members as SafelightAPI, "api"),
    panels,
    stages,
    params: () => develop.getState().paramBag,
    commits,
    details,
    unregistered,
    setMask: (id) => void (maskId = id),
    setFloatFrame: (frame) => void (floatFrame = frame),
    floatRenders,
    setFramePoint: (point) => void (framePoint = point),
    sections,
    setPref,
    seedMask: () => setBag(Object.fromEntries((panels[0].mask?.owns ?? []).map((key) => [key, defaults.get(key)]))),
    asked,
    viewValues,
    canvasTool: () => canvas.getState().tool,
    setImageRect: (imageRect) => canvas.setState({ imageRect }),
    markerStrip: (label) => {
      const props = markerStripProps.get(label);
      if (!props) throw new Error(`no marker strip "${label}"`);
      return props;
    },
    sliders: (root) =>
      [...root.querySelectorAll("[data-slider]")].map((el) => {
        const props = sliderProps.get(Number(el.getAttribute("data-slider")));
        if (!props) throw new Error("a slider without props");
        return props;
      }),
  };
}

/** Wraps a plain object so reading a member it lacks throws, naming the member. */
function strict<T extends object>(target: T, path: string): T {
  return new Proxy(target, {
    get(obj, key, receiver) {
      if (typeof key === "symbol" || key === "then" || key === "toJSON") return Reflect.get(obj, key, receiver);
      if (!(key in obj)) throw new Error(`The fake API has no ${path}.${key}. Add it to test/support/fake-api.ts.`);
      const value: unknown = Reflect.get(obj, key, receiver);
      const isPlainObject = typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
      return isPlainObject && key !== "react" ? strict(value, `${path}.${key}`) : value;
    },
  });
}
