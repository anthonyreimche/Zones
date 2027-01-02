// The GPU side: the zone system as one inline fragment in the host's
// display-adjust phase, the point in Safelight's pipeline that matches the
// module's place in darktable (display-referred Lab, after the tone curve and
// levels, ahead of colour correction and colour zones). There is no prepass
// and no texture read; the work is per pixel.
//
// The display colour `c` arrives sRGB-encoded and, through the declared
// space, unclipped on process version 2. The branch decodes it with the
// host's curve extended both ways, takes it to D50 Lab through darktable's
// matrix and Lab functions, finds the pixel's zone and multiplies the whole
// Lab pixel by that zone's line, as process() does, and encodes it back the
// same way. Version 1 photos hand `c` clipped, which the same path reads as
// it is.
//
// The zone lines depend on the params alone: stageValues solves them on the CPU
// in single precision, as commit_params does, and the shader only looks its
// zone up. While no border holds a marker `active` is 0: the renderer leaves
// the stage out, and where it is in the program (a mask's copy, a build
// without dormancy) the branch is not taken, so the stage is a bit-exact
// no-op. Every constant is formatted from the model's numbers, so the shader
// and the CPU reference cannot drift.

import type { ProcessingStageContribution, UniformDeclaration, UniformValue } from "./safelight";
import {
  D50_WHITE,
  DEFAULT_PARAMS,
  LAB_CBRT_EPSILON,
  LAB_EPSILON,
  LAB_KAPPA,
  MAX_SIZE,
  MIN_SIZE,
  SRGB_TO_XYZ_D50,
  XYZ_D50_TO_SRGB,
  zonesOf,
} from "./model";
import { DERIVED_KEYS, MAP_ROWS, PARAM_KEYS, STAGE_ID, STAGE_KEYS, UNTOUCHED, ZONE_ROWS, qualified, readParams, stageValues, type StageKey } from "./params";

/** A GLSL float literal at full single precision, always with a decimal point
 *  (GLSL ES never promotes an integer literal to float). */
export function glslLiteral(v: number): string {
  const s = v.toPrecision(10);
  return s.includes("e") ? v.toFixed(12) : s;
}

/** A row-major 3×3 as a GLSL mat3 constructor (column-major arguments). */
function glslMat3(rowMajor: readonly number[]): string {
  const cols = [0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => glslLiteral(rowMajor[i]));
  return `mat3(${cols.join(", ")})`;
}

const EPS = glslLiteral(LAB_EPSILON);
const CBRT_EPS = glslLiteral(LAB_CBRT_EPSILON);
const KAPPA = glslLiteral(LAB_KAPPA);
const WHITE = `vec3(${D50_WHITE.map(glslLiteral).join(", ")})`;

// Helpers take everything as arguments, so a mask's copy of the stage shares
// them. The host rewrites the uniform keys (size, zones, active, rzscale,
// zoneMap) at identifier boundaries here and in the inline block, so no local
// or parameter uses one of those names.
const HELPERS = `
vec3 zsDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
vec3 zsEncode(vec3 x) {
  vec3 a = abs(x);
  return sign(x) * mix(a * 12.92, 1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, a));
}
float zsF(float t) {
  return t > ${EPS} ? pow(t, 1.0 / 3.0) : (${KAPPA} * t + 16.0) / 116.0;
}
float zsFInv(float f) {
  return f > ${CBRT_EPS} ? f * f * f : (116.0 * f - 16.0) / ${KAPPA};
}
vec3 zsLab(vec3 rgb) {
  const mat3 toXyz = ${glslMat3(SRGB_TO_XYZ_D50)};
  vec3 r = (toXyz * rgb) / ${WHITE};
  vec3 f = vec3(zsF(r.x), zsF(r.y), zsF(r.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 zsRgb(vec3 lab) {
  const mat3 toRgb = ${glslMat3(XYZ_D50_TO_SRGB)};
  float fy = (lab.x + 16.0) / 116.0;
  float fx = lab.y / 500.0 + fy;
  float fz = fy - lab.z / 200.0;
  return toRgb * (vec3(zsFInv(fx), zsFInv(fy), zsFInv(fz)) * ${WHITE});
}
`;

// process(): rz = (int) CLAMPS(L · rzscale, 0, n − 2), written with the same
// comparisons so NaN and negative lightness land in zone 0; then
// zs = (rz > 0 ? offset / L : 0) + scale. Zone k's line is half of row k / 2.
const INLINE = `
{
  if (active != 0) {
    vec3 zsPix = zsLab(zsDecode(c));
    float zsTop = float(clamp(size, ${MIN_SIZE}, ${MAX_SIZE}) - 2);
    float zsV = zsPix.x * rzscale;
    int zsZone = int(zsV > 0.0 ? (zsV < zsTop ? zsV : zsTop) : 0.0);
    vec4 zsRow = zoneMap[zsZone / 2];
    vec2 zsLine = (zsZone & 1) == 0 ? zsRow.xy : zsRow.zw;
    float zsGain = (zsZone > 0 ? zsLine.y / zsPix.x : 0.0) + zsLine.x;
    c = zsEncode(zsRgb(zsPix * zsGain));
  }
}
`;

type Scalar = Required<Pick<UniformDeclaration, "range">> & Pick<UniformDeclaration, "glslType" | "display">;

const SCALARS: Partial<Record<StageKey, Scalar>> = {
  size: { glslType: "int", range: { min: MIN_SIZE, max: MAX_SIZE, step: 1 }, display: { offset: zonesOf(0) } },
  active: { glslType: "int", range: { min: 0, max: 1, step: 1 } },
  rzscale: { glslType: "float", range: { min: 0, max: 1 } },
};

const isDerived = (key: StageKey): boolean => DERIVED_KEYS.some((k) => k === key);

const LABELS: Record<StageKey, string> = {
  size: "zones",
  zones: "zone borders",
  active: "active",
  rzscale: "zone scale",
  zoneMap: "zone lines",
};

function uniforms(): UniformDeclaration[] {
  const defaults = stageValues(DEFAULT_PARAMS);
  return STAGE_KEYS.map((key): UniformDeclaration => {
    const value = defaults[qualified(key)];
    const label = LABELS[key];
    const derived = isDerived(key);
    const scalar = SCALARS[key];
    if (scalar) return { key, ...scalar, default: value, label, ...(derived && { derived }) };
    return { key, glslType: "vec4", length: key === "zones" ? ZONE_ROWS : MAP_ROWS, default: value, label, ...(derived && { derived }) };
  });
}

function deriveUniforms(values: Readonly<Record<string, UniformValue>>): Record<string, UniformValue> {
  const p = readParams(Object.fromEntries(PARAM_KEYS.map((key) => [qualified(key), values[key]])));
  const all = stageValues(p);
  return Object.fromEntries(DERIVED_KEYS.map((key) => [key, all[qualified(key)]]));
}

export function zonesStage(): ProcessingStageContribution {
  return {
    id: STAGE_ID,
    name: "Zones",
    phase: "display-adjust",
    priority: 99,
    space: { encoding: "perceptual" },
    glsl: INLINE,
    helpers: HELPERS,
    uniforms: uniforms(),
    // Described with a default so core writes it into a mask Zones is added to.
    dataKeys: [{ key: UNTOUCHED, glslType: "bool", default: true, label: "untouched" }],
    presetScope: "global",
    // A mask's copy runs at the defaults until one of its borders gets a
    // marker, so the gate keeps an untouched mask bit-exact too.
    mask: { maskable: true },
    deriveUniforms,
    dormantWhen: { active: 0 },
    after: ["tone-levels.levels"],
  };
}
