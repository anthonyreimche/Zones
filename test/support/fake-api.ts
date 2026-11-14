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
// the panel as a mask's (`maskId`) and hand the preview a frame.

import * as React from "react";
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
  SafelightAPI,
  SliderProps,
  StackProps,
} from "../../src/safelight";

interface FakeDevelop extends SamplerDevelop {
  setDynParams(patch: Record<string, unknown>): void;
  commitEdit(label: string): Promise<void>;
}

/** The members of SafelightAPI this fake implements, typed against the real
 *  thing; the develop store is the part of it the extension reads. */
type FakeMembers = Pick<SafelightAPI, "version" | "extensionId" | "react" | "registerPanel" | "registerProcessingStage" | "unregisterProcessingStage"> & {
  components: Pick<SafelightAPI["components"], "Slider">;
  develop: Pick<SafelightAPI["develop"], "useParamScope" | "renderPhotoFloatFrame">;
  ui: Pick<SafelightAPI["ui"], "Stack" | "tokens">;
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
}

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
  let nextSlider = 0;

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
    },
    ui: { Stack: (props: StackProps) => React.createElement("div", { style: props.style }, props.children), tokens: TOKENS },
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
