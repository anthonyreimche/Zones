// The zone on the photo: a view aid right after the zones that tints every
// pixel whose lightness falls in one band of the display values, the band a
// zone covers after the zones (reading.ts zoneBand). Its one value comes from
// api.develop.setViewValues alone, so it never reaches the edit, exports,
// thumbnails or the histogram. While off, its block stays in the live view's
// program behind one uniform: no dormantWhen, which would rebuild the program
// the first time a zone is hovered.

import { SRGB_TO_XYZ_D50, LAB_EPSILON, LAB_KAPPA, decodePerceptual, type Params } from "./model";
import { EXT_ID, STAGE_ID } from "./params";
import { zoneBand } from "./reading";
import { api } from "./rt";
import type { ProcessingStageContribution } from "./safelight";
import { glslLiteral } from "./stage";

export const VIEW_STAGE_ID = `${EXT_ID}.view`;
export const BAND_KEY = `${VIEW_STAGE_ID}.band`;

/** The panel preview's yellow, mixed this far into a lit pixel. */
export const HIGHLIGHT = { colour: [1, 1, 0], amount: 0.6 } as const;

const Y_ROW = SRGB_TO_XYZ_D50.slice(3, 6);

// Named apart from the zones stage's helpers: that stage leaves the program
// while it is idle, and its helpers with it.
const HELPERS = `
vec3 zvDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
float zvLightness(vec3 rgb) {
  float t = dot(vec3(${Y_ROW.map(glslLiteral).join(", ")}), rgb);
  return 116.0 * (t > ${glslLiteral(LAB_EPSILON)} ? pow(t, 1.0 / 3.0) : (${glslLiteral(LAB_KAPPA)} * t + 16.0) / 116.0) - 16.0;
}
`;

const INLINE = `
{
  if (band.z > 0.5) {
    float zvL = zvLightness(zvDecode(c));
    if (zvL >= band.x && zvL < band.y) c = mix(c, vec3(${HIGHLIGHT.colour.map(glslLiteral).join(", ")}), ${glslLiteral(HIGHLIGHT.amount)});
  }
}
`;

export function viewStage(): ProcessingStageContribution {
  return {
    id: VIEW_STAGE_ID,
    name: "Zones highlight",
    phase: "display-adjust",
    priority: 99,
    after: [STAGE_ID],
    space: { encoding: "perceptual" },
    viewOnly: true,
    presetScope: "per-image",
    glsl: INLINE,
    helpers: HELPERS,
    uniforms: [{ key: "band", glslType: "vec4", default: [0, 0, 0, 0] }],
  };
}

const lightnessOf = (c: readonly number[]): number => {
  const t = c.reduce((sum, v, i) => sum + Y_ROW[i] * decodePerceptual(v), 0);
  return 116 * (t > LAB_EPSILON ? Math.cbrt(t) : (LAB_KAPPA * t + 16) / 116) - 16;
};

/** The shader's work on one display-encoded pixel. */
export function highlightPixel(band: readonly number[], c: readonly number[]): number[] {
  if (!(band[2] > 0.5)) return [...c];
  const L = lightnessOf(c);
  if (!(L >= band[0] && L < band[1])) return [...c];
  return c.map((v, i) => v + HIGHLIGHT.amount * (HIGHLIGHT.colour[i] - v));
}

/** Light zone `zone` of `p` on the photo, or with null none. */
export function showZone(p: Params, zone: number | null, output: boolean): void {
  api.develop.setViewValues(zone === null ? null : { [BAND_KEY]: [...zoneBand(p, zone, output), 1, 0] });
}
