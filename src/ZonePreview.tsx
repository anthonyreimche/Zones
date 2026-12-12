// The zone preview: the photo's lightness, blurred and posterized into the
// zones, grey by index, the hovered zone yellow. Over the bar's lower band it
// shows the stage's input zones, over the upper band its output zones (the
// input through the CPU model), and it keeps the last of the two once the
// pointer leaves, as the module does.

import { usePreviewSource } from "./capture";
import { mapping, type Params } from "./model";
import { gaussianBlur, outputLightness, zoneIndices, zonePixels } from "./preview";
import { React, api } from "./rt";

const MAX_HEIGHT = 220;

export function ZonePreview(props: { params: Params; zone: number; output: boolean }) {
  const { useEffect, useMemo, useRef } = React;
  const { params: p, zone, output } = props;
  const t = api.i18n.useT();
  const source = usePreviewSource();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // p.zones is a new array on every read; its contents key the output.
  const markers = p.zones.join(",");

  const input = useMemo(() => {
    if (!source) return null;
    const { L, width, height } = source.frame;
    return zoneIndices(gaussianBlur(L, width, height, source.sigma), p.size);
  }, [source, p.size]);

  const mapped = useMemo(() => {
    if (!source) return null;
    const { L, width, height } = source.frame;
    return zoneIndices(gaussianBlur(outputLightness(L, mapping(p)), width, height, source.sigma), p.size);
  }, [source, p.size, markers]);

  const shown = output ? mapped : input;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !source || !shown) return;
    const { width, height } = source.frame;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.putImageData(new ImageData(zonePixels(shown, p.size, zone), width, height), 0, 0);
  });

  if (!source) {
    return (
      <div style={{ padding: "24px 0", textAlign: "center" }}>
        <api.ui.Text tone="muted">{t("The zones appear here once the photo has rendered.")}</api.ui.Text>
      </div>
    );
  }
  return (
    <canvas
      ref={canvasRef}
      aria-label={t("Zone preview")}
      data-zones={output ? "output" : "input"}
      data-zone={String(zone)}
      width={source.frame.width}
      height={source.frame.height}
      style={{
        display: "block",
        margin: "0 auto",
        maxWidth: "100%",
        maxHeight: MAX_HEIGHT,
        border: `1px solid ${api.ui.tokens.borderSubtle}`,
      }}
    />
  );
}
