// A stand-in Safelight API for unit tests, over real React and zustand. It has
// only what this extension uses: reading any other member throws, naming it,
// so a test shows what to add here when the extension starts using more.
//
// The photo's edit is a param bag in a zustand store, so a panel re-renders
// when it changes. Reads fall back to the defaults of the registered stages'
// uniforms, as Safelight's do. Core's Slider is a stub that keeps the props it
// was last drawn with, so a test can drive a drag and its release. The
// develop store holds the same bag, with what the header's reset and the
// preview sampler use. `getParams` reads the bag as it is now, as the host's
// does, which a drag faster than React's renders relies on. A test can open
// the panel as a mask's (`maskId`), hand the preview a frame, stand in for
// the host's framePoint, and change the theme's resolved colours.

import * as React from "react";
import { act } from "@testing-library/react";
import { create } from "zustand";
import type { DevelopSource, SamplerDevelop } from "../../src/capture";
import { EXT_ID } from "../../src/params";
import type {
  DevelopParams,
  FloatCaptureOptions,
  FloatFrame,
  PanelContribution,
  ParamScope,
  ProcessingStageContribution,
  ResolvedTokens,
  SafelightAPI,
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
type FakeMembers = Pick<SafelightAPI, "version" | "extensionId" | "react" | "registerPanel" | "registerProcessingStage" | "unregisterProcessingStage"> & {
  components: Pick<SafelightAPI["components"], "Slider">;
  develop: Pick<SafelightAPI["develop"], "useParamScope" | "renderPhotoFloatFrame" | "framePoint">;
  ui: Pick<SafelightAPI["ui"], "Stack" | "Text" | "tokens" | "useResolvedTokens">;
  accessibility: Pick<SafelightAPI["accessibility"], "useKeyboardCanvasEditing">;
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
  /** The latest props of each slider drawn in `root`, in document order. */
  sliders(root: ParentNode): SliderProps[];
  /** The stage ids unregistered, in order. */
  unregistered: string[];
  /** Panels drawn from now on edit this mask's scope (null: the photo's). */
  setMask(maskId: string | null): void;
  /** What renderPhotoFloatFrame answers, and what it was asked. */
  setFloatFrame(frame: FloatFrame | null): void;
  floatRenders: FloatRender[];
  /** Answers framePoint from now on (null: the element's offset, at zoom 1). */
  setFramePoint(point: FramePoint | null): void;
  /** Turns Accessibility ▸ Keyboard canvas editing on or off (off at the start). */
  setKeyboardEditing(on: boolean): void;
  /** Changes the theme's resolved colours, as a theme switch would. */
  setTheme(patch: Partial<Record<keyof ResolvedTokens, string>>): void;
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

/** The default theme's tokens as a browser resolves them. */
export const RESOLVED: ResolvedTokens = {
  surface0: "rgb(82, 82, 82)",
  surface1: "rgb(94, 94, 94)",
  surface2: "rgb(104, 104, 104)",
  surface3: "rgb(116, 116, 116)",
  surface4: "rgb(130, 130, 130)",
  border: "rgb(59, 59, 59)",
  borderSubtle: "rgb(74, 74, 74)",
  textPrimary: "rgb(236, 236, 236)",
  textSecondary: "rgb(208, 208, 208)",
  textMuted: "rgb(156, 156, 156)",
  accent: "rgb(214, 64, 52)",
  accentHover: "rgb(226, 86, 74)",
  sliderFill: "rgb(168, 168, 168)",
  rating: "rgb(230, 190, 60)",
  labelRed: "rgb(220, 70, 70)",
  labelYellow: "rgb(220, 190, 60)",
  labelGreen: "rgb(80, 180, 90)",
  labelBlue: "rgb(70, 130, 220)",
  labelPurple: "rgb(160, 90, 200)",
  white: "rgb(255, 255, 255)",
  fontMono: "monospace",
  fontCode: "monospace",
  text2xs: "9px",
  textXs: "10px",
  textSm: "11px",
  headingCase: "uppercase",
  headingTracking: "0.1em",
  shadowMenu: "rgba(0, 0, 0, 0.4) 0px 4px 12px 0px",
  shadowOverlay: "rgba(0, 0, 0, 0.3) 0px 2px 6px 0px",
  scrim: "rgba(0, 0, 0, 0.5)",
  warning: "rgb(220, 190, 60)",
  danger: "rgb(220, 70, 70)",
  rowSelected: "rgba(214, 64, 52, 0.2)",
  fontFamily: "sans-serif",
};

export function fakeApi(initial: Record<string, unknown> = {}): Rig {
  const panels: PanelContribution[] = [];
  const stages: ProcessingStageContribution[] = [];
  const commits: string[] = [];
  const unregistered: string[] = [];
  const floatRenders: FloatRender[] = [];
  const defaults = new Map<string, unknown>();
  const sliderProps = new Map<number, SliderProps>();
  let floatFrame: FloatFrame | null = null;
  let maskId: string | null = null;
  let framePoint: FramePoint | null = null;
  let nextSlider = 0;
  const theme = create<{ tokens: ResolvedTokens }>()(() => ({ tokens: RESOLVED }));
  const keyboard = create<{ on: boolean }>()(() => ({ on: false }));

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
      commit: (label) => void commits.push(label),
    };
  }

  function Slider(props: SliderProps) {
    const id = React.useRef(nextSlider++).current;
    sliderProps.set(id, props);
    return React.createElement("div", { "data-slider": id }, `${props.label} ${props.value}`);
  }

  const members: FakeMembers = {
    version: 1,
    extensionId: EXT_ID,
    react: React,
    registerPanel: (c) => void panels.push(c),
    registerProcessingStage: (c) => {
      stages.push(c);
      for (const u of c.uniforms) defaults.set(`${c.id}.${u.key}`, u.default);
    },
    unregisterProcessingStage: (id) => void unregistered.push(id),
    components: { Slider },
    develop: {
      useParamScope,
      renderPhotoFloatFrame: async (photoId, _params, options) => {
        floatRenders.push({ photoId, options });
        return floatFrame;
      },
      framePoint: (el, x, y) => (framePoint ?? offsetPoint)(el, x, y),
    },
    ui: {
      Stack: (props: StackProps) => React.createElement("div", { "data-stack": "", style: props.style }, props.children),
      Text: (props: TextProps) =>
        React.createElement("span", { "data-text-tone": props.tone ?? "primary", "data-text-size": props.size ?? "sm" }, props.children),
      tokens: TOKENS,
      useResolvedTokens: () => theme((s) => s.tokens),
    },
    accessibility: { useKeyboardCanvasEditing: () => keyboard((s) => s.on) },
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
    unregistered,
    setMask: (id) => void (maskId = id),
    setFloatFrame: (frame) => void (floatFrame = frame),
    floatRenders,
    setFramePoint: (point) => void (framePoint = point),
    setKeyboardEditing: (on) => act(() => keyboard.setState({ on })),
    setTheme: (patch) => act(() => theme.setState((s) => ({ tokens: { ...s.tokens, ...patch } }))),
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
