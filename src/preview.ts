// The zone preview (zonesystem.c process_common_cleanup and
// dt_iop_zonesystem_preview_draw): the photo's lightness, Gaussian-blurred
// and posterized into the zones, each drawn grey by its index and the hovered
// one yellow. darktable blurs with its recursive Gaussian; this is a sampled
// one, radius 3σ with clamped edges. It only draws the panel's picture.

import { lightnessOfLinear, mapLightness, type Mapping } from "./model";

/** darktable's σ: 2.5 · radius 8, in full-size pixels. */
export const BLUR_SIGMA_FULL = 2.5 * 8;

export interface LightnessFrame {
  L: Float32Array;
  width: number;
  height: number;
}

export interface RgbaFrame {
  data: Float32Array;
  width: number;
  height: number;
}

/** L* per pixel of a linear Rec.709 RGBA frame, box-averaged in linear light
 *  down to at most `maxEdge` on the long side. */
export function lightnessFrame(frame: RgbaFrame, maxEdge: number): LightnessFrame {
  const factor = Math.max(1, Math.ceil(Math.max(frame.width, frame.height) / maxEdge));
  const width = Math.max(1, Math.floor(frame.width / factor));
  const height = Math.max(1, Math.floor(frame.height / factor));
  const L = new Float32Array(width * height);
  const area = factor * factor;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let j = 0; j < factor; j++) {
        const row = (y * factor + j) * frame.width;
        for (let i = 0; i < factor; i++) {
          const at = 4 * (row + x * factor + i);
          r += frame.data[at];
          g += frame.data[at + 1];
          b += frame.data[at + 2];
        }
      }
      L[y * width + x] = lightnessOfLinear(r / area, g / area, b / area);
    }
  }
  return { L, width, height };
}

/** The blur's σ in a frame `frameLong` pixels on its long edge, of a photo
 *  `fullLong` pixels on its own. */
export function blurSigma(frameLong: number, fullLong: number): number {
  return (BLUR_SIGMA_FULL * frameLong) / Math.max(1, fullLong);
}

function kernel(sigma: number): Float32Array {
  const radius = Math.max(1, Math.ceil(3 * sigma));
  const k = new Float32Array(2 * radius + 1);
  let sum = 0;
  for (let i = -radius; i <= radius; i++) {
    const w = Math.exp(-(i * i) / (2 * sigma * sigma));
    k[i + radius] = w;
    sum += w;
  }
  return k.map((w) => w / sum);
}

/** A separable Gaussian with clamped edges, its result clamped to 0..100 as
 *  darktable's blur clamps it to the L range it is given. */
export function gaussianBlur(src: Float32Array, width: number, height: number, sigma: number): Float32Array {
  if (!(sigma > 0.05)) return src.map((v) => Math.min(100, Math.max(0, v)));
  const k = kernel(sigma);
  const radius = (k.length - 1) / 2;
  const tmp = new Float32Array(src.length);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let s = 0;
      for (let i = -radius; i <= radius; i++) s += k[i + radius] * src[row + Math.min(width - 1, Math.max(0, x + i))];
      tmp[row + x] = s;
    }
  }
  const out = new Float32Array(src.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let s = 0;
      for (let i = -radius; i <= radius; i++) s += k[i + radius] * tmp[Math.min(height - 1, Math.max(0, y + i)) * width + x];
      out[y * width + x] = Math.min(100, Math.max(0, s));
    }
  }
  return out;
}

/** Each pixel's zone index, `CLAMPS(L · (n − 1) / 100, 0, n − 2)`. */
export function zoneIndices(L: Float32Array, size: number): Uint8Array {
  const top = size - 2;
  return Uint8Array.from(L, (l) => {
    const v = Math.fround(Math.fround(l * (size - 1)) / 100);
    return Math.trunc(v > 0 ? (v < top ? v : top) : 0);
  });
}

/** RGBA for the preview: grey 255 · index / (n − 1), the zone `highlight`
 *  yellow (−1 for none). */
export function zonePixels(indices: Uint8Array, size: number, highlight: number): Uint8ClampedArray<ArrayBuffer> {
  const px = new Uint8ClampedArray(indices.length * 4);
  indices.forEach((z, k) => {
    const grey = Math.trunc(255 * Math.min(1, Math.max(0, (1 / (size - 1)) * z)));
    const lit = z === highlight;
    px[4 * k] = lit ? 255 : grey;
    px[4 * k + 1] = lit ? 255 : grey;
    px[4 * k + 2] = lit ? 0 : grey;
    px[4 * k + 3] = 255;
  });
  return px;
}

/** The output's lightness: every pixel through the zones. */
export function outputLightness(L: Float32Array, m: Mapping): Float32Array {
  return L.map((l) => mapLightness(m, l));
}
