import {
  COLOR_FILTERS,
  VIRTUAL_BACKGROUNDS,
  type BackgroundMode,
  type ColorFilterId,
  type FaceEffectId,
} from "@blinq/shared";

export interface FilterConfig {
  colorFilter: ColorFilterId;
  backgroundMode: BackgroundMode;
  virtualBgId: string;
  faceEffect: FaceEffectId;
}

export const DEFAULT_FILTER_CONFIG: FilterConfig = {
  colorFilter: "none",
  backgroundMode: "none",
  virtualBgId: VIRTUAL_BACKGROUNDS[0]?.id ?? "obsidian-aurora",
  faceEffect: "none",
};

export function hasActiveFilter(config: FilterConfig): boolean {
  return (
    config.colorFilter !== "none" ||
    config.backgroundMode !== "none" ||
    config.faceEffect !== "none"
  );
}

interface FaceBox {
  cx: number;
  cy: number;
  w: number;
  h: number;
}

function drawVirtualBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  virtualBgId: string,
) {
  if (virtualBgId === "violet-nebula") {
    const grad = ctx.createRadialGradient(
      width * 0.3,
      height * 0.25,
      width * 0.05,
      width * 0.5,
      height * 0.5,
      width * 0.85,
    );
    grad.addColorStop(0, "#8B5CF6");
    grad.addColorStop(0.55, "#1C1338");
    grad.addColorStop(1, "#07070F");
    ctx.fillStyle = grad;
  } else if (virtualBgId === "cyan-horizon") {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "#07070F");
    grad.addColorStop(0.6, "#0D2C3A");
    grad.addColorStop(1, "#22D3EE");
    ctx.fillStyle = grad;
  } else {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "#07070F");
    grad.addColorStop(0.5, "#24134D");
    grad.addColorStop(1, "#093545");
    ctx.fillStyle = grad;
  }
  ctx.fillRect(0, 0, width, height);
}

function drawFaceEffect(
  ctx: CanvasRenderingContext2D,
  effect: FaceEffectId,
  face: FaceBox,
  timeMs: number,
) {
  if (effect === "none") return;

  ctx.save();

  if (effect === "halo-glow") {
    const pulse = 1 + Math.sin(timeMs / 450) * 0.05;
    const rx = face.w * 0.55 * pulse;
    const ry = face.h * 0.14 * pulse;
    const y = face.cy - face.h * 0.56;

    ctx.strokeStyle = "rgba(167, 139, 250, 0.9)";
    ctx.lineWidth = Math.max(4, face.w * 0.03);
    ctx.shadowColor = "#8B5CF6";
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.ellipse(face.cx, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (effect === "cyber-visor") {
    const visorW = face.w * 0.72;
    const visorH = face.h * 0.2;
    const x = face.cx - visorW / 2;
    const y = face.cy - face.h * 0.14;

    const grad = ctx.createLinearGradient(x, y, x + visorW, y + visorH);
    grad.addColorStop(0, "rgba(139, 92, 246, 0.55)");
    grad.addColorStop(1, "rgba(34, 211, 238, 0.55)");

    ctx.fillStyle = grad;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, visorW, visorH, 10);
    ctx.fill();
    ctx.stroke();
  } else if (effect === "soft-sparkle") {
    const stars = [
      { dx: -0.65, dy: -0.45, phase: 0 },
      { dx: 0.68, dy: -0.4, phase: 1.4 },
      { dx: -0.75, dy: 0.25, phase: 2.6 },
      { dx: 0.72, dy: 0.3, phase: 3.9 },
    ];
    for (const star of stars) {
      const alpha = 0.45 + 0.55 * Math.abs(Math.sin(timeMs / 400 + star.phase));
      const size = Math.max(6, face.w * 0.06) * (0.8 + 0.3 * alpha);
      const sx = face.cx + face.w * star.dx;
      const sy = face.cy + face.h * star.dy;

      ctx.fillStyle = `rgba(196, 181, 253, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(sx, sy - size);
      ctx.lineTo(sx + size * 0.3, sy - size * 0.3);
      ctx.lineTo(sx + size, sy);
      ctx.lineTo(sx + size * 0.3, sy + size * 0.3);
      ctx.lineTo(sx, sy + size);
      ctx.lineTo(sx - size * 0.3, sy + size * 0.3);
      ctx.lineTo(sx - size, sy);
      ctx.lineTo(sx - size * 0.3, sy - size * 0.3);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

/** Renders a raw video element through color, background, and face-effect filters onto a canvas. */
export function renderFilterFrame(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  width: number,
  height: number,
  config: FilterConfig,
  timeMs: number,
) {
  const colorCss = COLOR_FILTERS.find((f) => f.id === config.colorFilter)?.cssFilter ?? "none";

  // Default centered portrait region
  const face: FaceBox = {
    cx: width * 0.5,
    cy: height * 0.44,
    w: width * 0.34,
    h: height * 0.52,
  };

  ctx.save();

  if (config.backgroundMode === "blur") {
    ctx.filter = `blur(14px) ${colorCss === "none" ? "" : colorCss}`.trim();
    ctx.drawImage(video, 0, 0, width, height);

    ctx.beginPath();
    ctx.ellipse(face.cx, face.cy + height * 0.06, width * 0.28, height * 0.44, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.filter = colorCss;
    ctx.drawImage(video, 0, 0, width, height);
  } else if (config.backgroundMode === "virtual") {
    ctx.filter = "none";
    drawVirtualBackdrop(ctx, width, height, config.virtualBgId);

    ctx.beginPath();
    ctx.ellipse(face.cx, face.cy + height * 0.08, width * 0.28, height * 0.44, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.filter = colorCss;
    ctx.drawImage(video, 0, 0, width, height);
  } else {
    ctx.filter = colorCss;
    ctx.drawImage(video, 0, 0, width, height);
  }

  ctx.restore();

  drawFaceEffect(ctx, config.faceEffect, face, timeMs);
}
