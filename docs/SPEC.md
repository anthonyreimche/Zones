# Zones: specification

A port of the **zone system** module from Christian Bouhon's libre-dt-lab, a
darktable fork (`src/iop/zonesystem.c`, read at `dcfcc2b51`, 2026-11-12). The
module is darktable's own zone system (darktable 0.9 onwards, deprecated in
darktable 3.4 in favour of the tone equalizer). The fork's history for the file
shows three commits by Christian:

| commit | date | change |
| --- | --- | --- |
| `df77c53ed` | 2026-05-14 | "Refurbishment of obsolete modules": drops `IOP_FLAGS_DEPRECATED` and the deprecation message, adds a `description()` ("adjust the lighting in certain zones of the image"; corrective and creative; input linear or non-linear Lab display-referred; process non-linear Lab; output non-linear Lab display-referred). |
| `6841dec18` | 2026-06-03 | file mode 0644 → 0755 only. |
| `46e56909b` | 2026-06-12 | one blank line. |

Nothing else in the file differs from darktable master: the maths, the
parameters (introspection version 1), the OpenCL kernel (`data/kernels/basic.cl`
`zonesystem`) and the GUI are darktable's. So darktable 5.6.1, which still
ships the deprecated module (`libzonesystem.dll`) and still runs it from a
history, is a valid reference for the real module.

## What it does

The zone system divides lightness L* (0 to 100) into equal **zones** (Ansel
Adams' zones, 9 by default, between 10 borders), and lets you move the borders
between them. Each zone's range of L* is then mapped linearly onto its new
range: moving a border up stretches the zone below it and compresses the zone
above, which brightens the tones around it; moving it down darkens them.
Borders you haven't placed stay spread evenly between the ones you have. The
first border (black, L* 0) and the last (white, L* 100) never move.

It is a piecewise-linear tone curve on L* with movable knots, applied as a
multiplier to the whole Lab pixel, so chroma scales with lightness and the
pixel's saturation C*/L* is kept.

## Parameters

`dt_iop_zonesystem_params_t` (introspection v1):

| field | type | default | meaning |
| --- | --- | --- | --- |
| `size` | int | 10 | the number of zones' borders *n* (4 to 24, `MAX_ZONE_SYSTEM_SIZE`); there are *n − 1* zones |
| `zone[25]` | float | −1 | a placed border's position, 0 to 1, by border index; −1 where none is placed |

Only `zone[1 … n−2]` are read; `zone[0]` and `zone[n−1]` are forced to 0 and 1.

## Maths

`_iop_zonesystem_calculate_zonemap` builds `zonemap[0 … n−1]`: 0 at 0, 1 at
n−1, the placed value at each placed interior border, and between two placed
borders `pk < k` the borders evenly spaced:

    zonemap[pk + l] = zonemap[pk] + ((zonemap[k] − zonemap[pk]) / (steps + 1)) · l

`commit_params` precomputes, for each zone `k` in 0 … n−2:

    rzscale  = (n − 1) / 100
    scale[k] = (zonemap[k+1] − zonemap[k]) · (n − 1)
    offset[k] = 100 · ((k+1) · zonemap[k] − k · zonemap[k+1])

and `process` maps each Lab pixel:

    rz = (int) CLAMPS(L · rzscale, 0, n − 2)
    zs = (rz > 0 ? offset[rz] / L : 0) + scale[rz]
    Lab' = Lab · zs

so `L' = scale[rz] · L + offset[rz]`, which takes zone `k`'s input range
`[100k/(n−1), 100(k+1)/(n−1)]` onto `[100 · zonemap[k], 100 · zonemap[k+1]]`.
Everything is single precision. `CLAMPS(A, L, H)` is
`A > L ? (A < H ? A : H) : L`, so NaN and negative L land in zone 0, and the
float is truncated to int. L above 100 lands in the last zone and is
extrapolated along its line; L below 0 is scaled by `scale[0]`. Zone 0 never
divides by L (its offset is `100 · zonemap[0] = 0`). With no border placed the
map is the identity up to float rounding (about 1e-7).

## Colour space

darktable runs it in Lab (`default_colorspace` → `IOP_CS_LAB`), D50, on
display-referred data: in every pipe order it sits after the tone mapper
(filmic, sigmoid), the tone curve and levels, and before colour correction and
colour zones (v5.0 order: tonecurve 48, levels 49, zonesystem 51,
colorcorrection 55, colorzones 60). The pipe converts the working RGB to Lab
before it with darktable's `dt_XYZ_to_Lab` (cube root above ε = 216/24389, the
linear segment below, D50 white 0.9642, 1, 0.8249) and back after it with
`dt_Lab_to_XYZ`.

## The GUI

- **Preview.** A small image of the preview pipe's lightness, Gaussian-blurred
  (σ = 2.5 · 8 = 20 full-resolution pixels, darktable's `dt_gaussian`, output
  clamped to 0–100) and posterized into the zones: each pixel's zone index
  `CLAMPS(L · (n−1)/100, 0, n−2)` drawn as grey `255 · index/(n−1)`. It shows
  the module's **input** zones while the pointer is over the lower band of the
  zone bar and its **output** zones while it is over the upper band; the zone
  under the pointer is drawn yellow.
- **Zone bar.** Upper 30 %: the reference zones, evenly spaced, grey
  `i/(n−2)`. Lower 70 %: the same greys at their mapped positions
  (`zonemap`). Triangles under the bar mark the placed borders, and the border
  nearest the pointer; the one within half a handle's width of the pointer is
  filled.
- **Gestures.** Left press finds the nearest border (the zone the pointer is
  in, plus one past its midpoint); if no border is placed there it places one
  at its current position, then dragging moves it, accepted only while it
  stays strictly between its neighbours. Right click removes the nearest
  border's marker. The mouse wheel changes *n* by one (4 to 24) and clears
  `zone[old n]`; placed borders keep their index and position.

## How it maps onto Safelight

One stage, `zones.lab`, in the **display-adjust** phase (Safelight's
display-referred section, after the display transform and Tone Curve), declared
`space: { encoding: "perceptual" }` so it sees unclipped display values on
process version 2 and later. It orders itself after Tone Levels
(`after: ["tone-levels.levels"]`, darktable's levels → zone system) and at
priority 99, ahead of the default-priority display stages such as Colour
Correction and Colour Zones, which darktable runs after it.

Per pixel the inline decodes `c` with the sRGB curve extended both ways, takes
linear Rec.709 to D50 Lab through the matrix Colour Zones uses
(`sRGB_to_xyz_transposed`) and darktable's Lab functions, applies the zone map,
and goes back the same way. It reads no texture: no prepass, no neighbours,
zero fetches per pixel.

The zone map depends on the params alone, so it is solved on the CPU in
single precision (`Math.fround` at every C operation) and handed to the shader
ready to use, as darktable's `commit_params` hands it to `process`:

| bag key (`zones.lab.*`) | uniform | |
| --- | --- | --- |
| `size` | `int` | *n*, 4 to 24, default 10 |
| `zones` | `float[25]` | the params' `zone[]`, −1 = no marker |
| `active` | `int` | 1 while an interior border is placed, else 0 |
| `rzscale` | `float` | `(n − 1) / 100` in float |
| `zoneMap` | `vec2[23]` | `(scale[k], offset[k])` per zone |

`active` drives `dormantWhen: { active: 0 }`: with no border placed the live
view leaves the stage out, and elsewhere the inline's `if (active != 0)` skips
it, so an untouched photo is bit-exact. This is the one deliberate departure:
darktable switched on with no markers rounds by ~1e-7; Safelight leaves the
pixel alone.

One more bag key isn't a uniform: `untouched` (`bool`, default true, a
described data key), which marks a scope Zones was only added to or reset in.
Core writes it into a mask with the other defaults, a reset writes it, and
every edit clears it. The preference for the number of zones to start with
(`startSize`, stored in borders as `size` is) shows only where the bag holds
neither `size` nor `zones`, or holds `untouched` beside the default ones. Such
a scope has no border placed, so the preference never reaches a render; the
first edit stores the number it started from. The registered default of `size`
stays 10 whatever the preference, which is what an edit without a stored number
means.

`size` and `startSize` count borders, as the original's param does. Every
number shown or typed counts zones, *n − 1*: the Zones slider, the preference
and, through the uniform's `display`, History and other tools that list it.

Every writer goes through `bagPatch(params)`, so the derived values always
match the markers beside them. A bag value of the wrong type or range reads as
its default, as the GPU binds it.

The stage is maskable (`mask: { maskable: true }`): the panel also serves as a
mask's sub-panel, where the zone bar edits the mask's own zones. The preview,
which measures the whole photo, is hidden there.

`presetScope` is global: zones are a look that applies to any photo.

### The panel

- The zone **preview**, from a whole-photo float frame
  (`api.develop.renderPhotoFloatFrame`, linear Rec.709, at most 640 px) drawn
  with this stage idle, i.e. the stage's input followed by the stages after
  it. darktable's preview is the module's own input and output in the preview
  pipe; Safelight has no capture at a stage's position, so stages after Zones
  (Colour Correction, Colour Zones, Effects) are in the frame. The **output**
  zones are that frame's L* through the CPU model, not a second render, so the
  preview follows a drag at once. The frame is re-taken (throttled) when the
  render settles for a reason other than this stage's own keys.
  The blur is a sampled Gaussian (radius 3σ, clamped edges, output clamped to
  0–100) rather than darktable's recursive Deriche filter; σ is 20 pixels of
  the full-size photo scaled to the frame.
- The **zone bar**, darktable's drawing and gestures as above. Drags write
  live and commit on release, so a gesture is one undo step. Pressing an end
  border does nothing (see below).
- A **Zones** slider for the number of zones, *n − 1* (3 to 23), besides the
  wheel on the bar, so the count can be found and typed. It changes *n* exactly
  as one wheel step at a time would (`zone[old n]` cleared at each step).
- Reset from the panel header's menu.

UI text has no other program's name, in Canadian spelling.

## Not ported, and why

- **darktable's blending** (blend modes, opacity, drawn and parametric
  masks): Safelight's own masks cover local use, through the maskable stage.
- **The end-border quirk.** In darktable a left press nearest the first or
  last border writes `zone[0] = 0` or `zone[n−1] = 1`; a later wheel step up
  makes that stored 1 an interior border and collapses the top zone, and a
  drag of border 0 reads `zonemap[−1]` (out of bounds). Pressing an end border
  does nothing here; the ends stay fixed as the module intends.
- **The darktable logo** drawn when there is no preview: the panel shows a
  plain message instead.
- **The preview at the module's exact position in the pipe**, and
  darktable's recursive Gaussian: approximations described above. They change
  only the GUI's picture, never the rendered image.

## Neighbours

- **Tone Equalizer** relights by exposure octaves through an edge-aware
  exposure mask, scene-referred, before the display transform. Zones is a
  global, display-referred remap of L*: no mask, no smoothing, nothing
  spatial.
- **Tone Curve** draws smooth curves on RGB (master and per channel). Zones
  remaps lightness in Lab with straight segments between zone borders and
  scales a, b with L, so hue and saturation hold; its handles are the zone
  borders, read against the posterized preview.
- **Colour Zones** remaps by lightness, chroma or hue with smooth curves; its
  "lightness by lightness" curve multiplies L by `2^(4·(y − 0.5))` and leaves
  chroma, so it is a different operation with a different control.
- **Tone Levels** sets black, grey and white points per channel.

None of them offers the zone bar, the posterized zone preview or the
piecewise-linear L* map, so Zones does not duplicate them.

## Testing

- `test/reference/zonesystem_ref.c`: the module's `_iop_zonesystem_calculate_zonemap`,
  `commit_params` and `process` verbatim, with darktable's Lab conversions,
  compiled by gcc (`npm run reference`) into `vectors.json`: zone maps,
  precomputed scales and offsets, and pixels in Lab and in linear Rec.709. The
  CPU model is held to it bit for bit in Lab.
- `test/support/shader-mirror.ts` transcribes the GLSL and is held to the
  model; `stage.test.ts` checks the GLSL's literals and that it reads no
  texture.
- `npm run test:gpu` runs the real GLSL through Safelight's WebGL harness and
  compares it with the reference.
- The reference rig (`.claude/cycle/ext-reference`, `python run.py zones`)
  renders a chart through the extension and through darktable 5.6.1's zone
  system module.
