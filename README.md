# Zones for Safelight

A [Safelight](https://github.com/anthonyreimche/SafeLight) extension: the
**zone system**. Lightness is divided into zones, nine by default, like the
zones of Ansel Adams' system, and you move the borders between them. Each
zone's tones are then spread in a straight line over its new range: raise a
border and the tones below it get brighter, lower it and they get darker.
A posterized preview shows which parts of the photo sit in which zone.

![Two borders on the zone bar are dragged apart, so the darkest parts of a black-and-white seascape go deeper and its sky and waves get lighter.](media/clip-borders.webp)

## Using it

- **The preview** shows the photo's lightness, softened and cut into its
  zones, each drawn as a flat grey. Hover a zone on the bar and the parts of
  the photo in that zone light up yellow. Over the bar's lower band it shows
  the zones before Zones changes them; over the upper band, the zones after.
  The same zone lights up yellow on the photo itself, in the live view only:
  never in exports, thumbnails or the histogram.
- **Read on image** turns the pointer into a zone meter over the photo. Beside
  the pointer it reads the zone the tone sits in, in the zone system's
  numerals with the tenth of the zone: `Zone V.4`, or `Zone III.2 → IV.1`
  once you have moved the zones, before and after. That zone lights up in the
  preview and on the photo. Esc or the button again
  ends it; Ctrl, Cmd and Space still zoom and pan. With eleven zones they
  run 0 to X, as Ansel Adams' do.
- **The zone bar.** The upper band is the zones as they start, evenly spaced
  from black to white; the lower band is where they end up.
  - **Click a border** to place a marker on it, then **drag** it left or
    right. A border stays between its neighbours.
  - Borders without a marker spread evenly between the ones that have one, so
    one marker in the middle moves every zone around it.
  - **Right-click** a marker to remove it.
  - **Scroll** over the bar to change the number of zones (3 to 23).
    Markers keep their place in the count, so going down and back up brings
    them back.
  - Each marker takes the keyboard focus (Tab, or a click): the **arrow
    keys** nudge it (Shift for a bigger step) and **Delete** removes it.
  - The first and last borders, black and white, never move.
- **Zones** sets the number of zones, the same as scrolling over the bar.
- **Preferences ▸ Extensions ▸ Zones ▸ Zones to start with** sets the number
  the Zones slider starts at (9, until you change it) on a photo or mask you
  haven't used Zones on, and after a reset. Photos and masks you have used it
  on keep the zones they have.
- **Reset** from the panel's dock header menu.
- **In masks:** add Zones to a mask from the Masking panel's Adjust tab to
  remap the zones inside that mask only. The mask's panel has the bar and
  the slider; the preview, which measures the whole photo, is the dock's.

Settings persist per photo and take part in undo, presets and copy and paste.
Until a border has a marker, Zones leaves the photo exactly as it was and
costs nothing.

## Languages

From 1.2.0, on Safelight 3.2.11 or newer, the panel follows Safelight's language: English, French, German, Simplified Chinese and Traditional Chinese. The translations are in `locales/`, keyed by the English text. Undo's step names stay in English, because they are saved with the edit.

## Lighting a zone on the photo

A second stage, `zones.view`, sits right after the zones in the display
values and tints every pixel whose L* falls in one band. A hovered zone of
the upper band is its even share of 0 to 100; a zone of the lower band, or a
pointed tone's, is the range its tones are moved to, so the photo lights the
same pixels the preview does. The first zone is open below black and the
last past white, as the zones clamp. It is a view aid driven by view values
alone, so nothing of it reaches the edit, and while off it costs one uniform
test per pixel and no program rebuild.

The reading uses the preview's frame (the photo with Zones idle), so it
costs no render; the "after" figure is that tone through the zones.

## The maths

Each pixel is read in D50 Lab. With *n* borders there are *n − 1* zones,
zone *k* covering lightness 100·k/(n−1) to 100·(k+1)/(n−1). Its range is
mapped onto the borders' new positions, as the line

```
L' = scale[k] · L + offset[k]
scale[k]  = (map[k+1] − map[k]) · (n − 1)
offset[k] = 100 · ((k+1) · map[k] − k · map[k+1])
```

and the whole Lab pixel is multiplied by `L' / L`, so a and b scale with the
lightness and a colour keeps its saturation. Lightness below black stays in
the first zone, above white in the last, along its line. Everything is
single precision, as the original module runs it.

### How it maps onto Safelight

The original works on the display-referred image, after the tone curve and
levels and before colour correction and colour zones. Zones runs in
Safelight's display-adjust phase: after the display transform and Tone Curve,
after Tone Levels, and ahead of the other display tools at the default
priority. Per pixel it decodes the display colour, converts to D50 Lab,
looks its zone's line up and goes back, unclipped. The lines are worked out
once per edit, so a pixel costs one lookup; there is no blur, no neighbour
and no texture read.

The preview is the photo rendered small with Zones idle, so the tools after
Zones are in it too; the "after" zones are that picture through the same
maths, which keeps the preview up with a drag. Its blur is a plain Gaussian
of 20 full-size pixels.

### Differences from the original

- While no border has a marker the photo is left exactly as it was; the
  original, switched on, rounds it by about one part in ten million.
- Pressing next to the first or last border does nothing. In the original it
  stores a marker there, which a later step up in the number of zones turns
  into an inside border at white, collapsing the top zone.
- The original's blend modes, opacity and drawn or parametric masks:
  Safelight's masks take their place.
- The preview is drawn from the finished photo with Zones idle rather than
  at Zones' own place in the pipeline, and with a sampled Gaussian rather
  than a recursive one. Only the panel's picture differs; the rendered photo
  does not.

## Tests

```bash
npm install
npm run check      # typecheck, build, then unit tests
npm run test:gpu   # the real shader on Safelight's WebGL test rig (needs a SafeLight checkout beside this folder, or SAFELIGHT_CORE)
npm run reference  # rebuild test/reference/vectors.json from the C (needs gcc)
```

- `test/reference/zonesystem_ref.c` is the original module's zone map,
  `commit_params` and `process`, with its Lab conversions, compiled by gcc
  over eleven sets of borders and 640 Lab pixels (every zone border of every
  count, exactly and one float step either side). The model matches every
  zone map, line and pixel **bit for bit**, and the full RGB path to 2·10⁻⁵.
- A line-by-line transcription of the shader, reading only what the photo's
  edit stores, matches the model to 1·10⁻⁶.
- On Safelight's real renderer (SwiftShader), the shader matches the model
  to 1.4·10⁻⁵ on ten cases, a mask's copy to 8·10⁻⁶ where the mask covers,
  and an idle edit leaves the frame unchanged bit for bit.
- Against the original module itself, rendered by its upstream's
  command-line renderer (version 5.6.1, which still ships it) on a synthetic
  chart, eleven cases: largest difference 8.8·10⁻⁵ in linear values
  (1.3·10⁻³ on a value of 12.8 when the first zone is lifted to 90 %),
  ΔE2000 at most 0.012.
- The bar's gestures, the slider, the preview's sampler and the panel are
  unit-tested; the shader reads no texture, which a test pins.

See `docs/SPEC.md` for the full specification.

## Credits and licence

A port of the zone system module from Christian Bouhon's
[libre-dt-lab](https://github.com/Christian-Bouhon/libre-dt-lab), a fork of
[darktable](https://www.darktable.org/), where it is darktable's own zone
system (© darktable developers, 2010–2024), brought back from deprecation.

GPL-3.0-or-later (see `LICENSE`), as the code it ports.
