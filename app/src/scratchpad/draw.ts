// Scratchpad (#686): drawing the strokes, as a path (the panel's canvas and the SVG export use the same text, so they match).
import { BOARD_H, BOARD_W, PEN_COLORS, type Stroke } from "./model";

const mid = (a: number, b: number) => (a + b) / 2;

/** A stroke's line as SVG path data: smooth through its points (each point steers a curve between the midpoints). */
export function strokePath(pts: readonly number[]): string {
  const n = pts.length / 2;
  if (n === 0) return "";
  if (n === 1) return `M${pts[0]} ${pts[1]}L${pts[0]} ${pts[1]}`;
  let d = `M${pts[0]} ${pts[1]}`;
  for (let i = 1; i < n - 1; i++) d += `Q${pts[i * 2]} ${pts[i * 2 + 1]} ${mid(pts[i * 2], pts[i * 2 + 2])} ${mid(pts[i * 2 + 1], pts[i * 2 + 3])}`;
  return `${d}L${pts[n * 2 - 2]} ${pts[n * 2 - 1]}`;
}

/** The CSS custom property that says what a pen colour looks like (styles/_scratchpad.scss). */
export const penVar = (color: string): string => `--pad-${color}`;
export const PAPER_VAR = "--pad-paper";
const HEX = /^#[0-9A-F]{6}$/;

/** A stroke's colour as a CSS colour: a person's own `#RRGGBB`, or what the skin makes of the pen colour's name. */
export function resolveColor(color: string, style: CSSStyleDeclaration): string {
  if (HEX.test(color)) return color;
  return (PEN_COLORS as readonly string[]).includes(color) ? style.getPropertyValue(penVar(color)).trim() || "currentColor" : "currentColor";
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The pad as an SVG picture (the colours resolved, so it looks the same anywhere). */
export function svgOf(strokes: readonly Stroke[], style: CSSStyleDeclaration): string {
  const paper = esc(style.getPropertyValue(PAPER_VAR).trim() || "#fff");
  const lines = strokes.map((s) => `<path d="${strokePath(s.pts)}" stroke="${esc(resolveColor(s.color, style))}" stroke-width="${s.width}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BOARD_W} ${BOARD_H}" width="${BOARD_W}" height="${BOARD_H}"><rect width="${BOARD_W}" height="${BOARD_H}" fill="${paper}"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${lines}</g></svg>`;
}

/** Draw the strokes on a canvas whose board unit is `scale` pixels, with the board's corner at (`x`, `y`). */
export function paint(ctx: CanvasRenderingContext2D, strokes: readonly Stroke[], style: CSSStyleDeclaration, scale: number, x = 0, y = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const s of strokes) {
    ctx.strokeStyle = resolveColor(s.color, style);
    ctx.lineWidth = s.width;
    ctx.stroke(new Path2D(strokePath(s.pts)));
  }
  ctx.restore();
}

/** The pad as a PNG picture (a data URL), at `scale` times the board's size. */
export function pngOf(strokes: readonly Stroke[], style: CSSStyleDeclaration, scale = 1): string {
  const canvas = document.createElement("canvas");
  canvas.width = BOARD_W * scale;
  canvas.height = BOARD_H * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = style.getPropertyValue(PAPER_VAR).trim() || "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  paint(ctx, strokes, style, scale);
  return canvas.toDataURL("image/png");
}
