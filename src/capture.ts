// The zone preview's frame: the whole open photo rendered small with this
// stage idle (its keys at their defaults), as linear Rec.709 floats, reduced
// to lightness. darktable draws the module's own input; Safelight can't
// capture at a stage's position, so the stages after Zones are in the frame
// too. The output preview is this frame's lightness through the CPU model, so
// it follows a drag without another render.
//
// The sampler takes one frame per settled render (the core histogram's
// identity changing), throttled, one in flight and at most one queued, and
// only while a preview is mounted. A render that only this stage's own keys
// caused would measure the frame already held, so it takes none: a measure
// is identified by its signature (photo, params and the rest of the bag),
// and a render is skipped only when the signature is unchanged and a new bag
// explains it.

import { STAGE_ID, resetPatch } from "./params";
import { lightnessFrame, blurSigma, type LightnessFrame } from "./preview";
import { React, api } from "./rt";
import type { DevelopParams, DevelopState, FloatFrame, StageSpace } from "./safelight";

/** The preview's long edge in pixels. */
export const PREVIEW_EDGE = 320;
export const CAPTURE_THROTTLE_MS = 150;

const LINEAR: StageSpace = { encoding: "linear", primaries: "rec709" };
const STAGE_KEY_PREFIX = `${STAGE_ID}.`;

export interface PreviewSource {
  photoId: string;
  frame: LightnessFrame;
  /** The blur's σ in the frame's pixels. */
  sigma: number;
}

/** What the sampler reads of the develop store. The histogram is only
 *  compared by identity. */
export type SamplerDevelop = Pick<DevelopState, "photoId" | "params" | "previewParams" | "paramBag" | "sourceSize"> & {
  histogram: unknown;
};

export interface DevelopSource {
  getState(): SamplerDevelop;
  subscribe(listener: (state: SamplerDevelop, prev: SamplerDevelop) => void): () => void;
}

interface Signature {
  photoId: string;
  params: DevelopParams;
  bag: Record<string, unknown>;
}

function signatureOf(state: SamplerDevelop): Signature | null {
  if (!state.photoId) return null;
  const bag: Record<string, unknown> = {};
  for (const key of Object.keys(state.paramBag)) if (!key.startsWith(STAGE_KEY_PREFIX)) bag[key] = state.paramBag[key];
  return { photoId: state.photoId, params: state.previewParams ?? state.params, bag };
}

function sameSignature(a: Signature, b: Signature): boolean {
  if (a.photoId !== b.photoId || a.params !== b.params) return false;
  const keys = Object.keys(a.bag);
  return keys.length === Object.keys(b.bag).length && keys.every((key) => Object.hasOwn(b.bag, key) && a.bag[key] === b.bag[key]);
}

const longEdge = (w: number, h: number) => Math.max(w, h);

export function previewSource(photoId: string, frame: FloatFrame, fullLong: number): PreviewSource {
  const lightness = lightnessFrame(frame, PREVIEW_EDGE);
  return { photoId, frame: lightness, sigma: blurSigma(longEdge(lightness.width, lightness.height), fullLong) };
}

function fullLongEdge(state: SamplerDevelop, frame: FloatFrame): number {
  const s = state.sourceSize;
  return longEdge(s.fullWidth, s.fullHeight) || longEdge(s.width, s.height) || longEdge(frame.width, frame.height);
}

export interface SamplerDeps {
  develop: DevelopSource;
  capture(photoId: string, params: DevelopParams): Promise<FloatFrame | null>;
  publish(source: PreviewSource | null): void;
  throttleMs?: number;
}

/** Follow the develop store and publish a fresh preview per settled render.
 *  Returns the stop function. */
export function startSampler(deps: SamplerDeps): () => void {
  const throttle = deps.throttleMs ?? CAPTURE_THROTTLE_MS;
  let stopped = false;
  let inFlight = false;
  let queued = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastStart = -Infinity;
  let published: Signature | null = null;
  let seen = deps.develop.getState();
  let unexplained = false;

  const publish = (source: PreviewSource | null, signature: Signature | null) => {
    published = signature;
    deps.publish(source);
  };

  const explainedByZones = (state: SamplerDevelop) => {
    const now = signatureOf(state);
    const before = signatureOf(seen);
    return state.paramBag !== seen.paramBag && !!now && !!before && sameSignature(now, before);
  };

  const run = () => {
    timer = null;
    const state = deps.develop.getState();
    const signature = signatureOf(state);
    if (stopped || !signature) return;
    if (!unexplained && published && sameSignature(published, signature)) return;
    unexplained = false;
    seen = state;
    const photoId = signature.photoId;
    const current = () => !stopped && deps.develop.getState().photoId === photoId;
    inFlight = true;
    lastStart = Date.now();
    deps
      .capture(photoId, signature.params)
      .then((frame) => {
        if (!current()) return;
        publish(frame ? previewSource(photoId, frame, fullLongEdge(deps.develop.getState(), frame)) : null, signature);
      })
      .catch((err: unknown) => {
        console.warn("[zones] preview capture failed:", err);
        if (current()) publish(null, null);
      })
      .finally(() => {
        inFlight = false;
        if (queued && !stopped) {
          queued = false;
          request();
        }
      });
  };

  const request = () => {
    if (stopped) return;
    if (inFlight) {
      queued = true;
      return;
    }
    if (timer !== null) return;
    timer = setTimeout(run, Math.max(0, throttle - (Date.now() - lastStart)));
  };

  const unsubscribe = deps.develop.subscribe((state, prev) => {
    if (state.photoId !== prev.photoId && !state.photoId) {
      queued = false;
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      publish(null, null);
      return;
    }
    if (state.photoId && (state.histogram !== prev.histogram || state.photoId !== prev.photoId)) {
      if (!explainedByZones(state)) unexplained = true;
      seen = state;
      request();
    }
  });

  request();

  return () => {
    stopped = true;
    unsubscribe();
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
}

/** The photo with this stage idle, small, as linear Rec.709 floats; null
 *  where the host has no float frames. */
function captureIdle(photoId: string, params: DevelopParams): Promise<FloatFrame | null> {
  const render = api.develop.renderPhotoFloatFrame;
  if (!render) return Promise.resolve(null);
  return render(photoId, params, { paramBag: resetPatch(), space: LINEAR, point: "pre-output" });
}

let source: PreviewSource | null = null;
const listeners = new Set<() => void>();

function setSource(next: PreviewSource | null): void {
  source = next;
  for (const l of listeners) l();
}

let holders = 0;
let stopSampler: (() => void) | null = null;

/** The preview source, sampling while at least one component holds it. */
export function usePreviewSource(): PreviewSource | null {
  React.useEffect(() => {
    if (holders++ === 0) {
      stopSampler = startSampler({ develop: api.stores.useDevelopStore, capture: captureIdle, publish: setSource });
    }
    return () => {
      if (--holders > 0) return;
      stopSampler?.();
      stopSampler = null;
      setSource(null);
    };
  }, []);
  return React.useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => void listeners.delete(onChange);
    },
    () => source,
  );
}
