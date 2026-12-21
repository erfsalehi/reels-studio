import { mix, rand, tau } from "./clock";
export type Color = string | CanvasGradient | CanvasPattern;
export type Pt = [number, number];
export const ink = "#342132",
  gold = "#ffda80",
  blue = "#33f3f5";

// All the art is authored in world units, positive Y up. Save/restore is local to each joint.
export class Pen {
  constructor(public c: CanvasRenderingContext2D) {}
  group(x: number, y: number, angle: number, scale: number, paint: () => void, sy = scale) {
    const { c } = this;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, sy);
    paint();
    c.restore();
  }
  fade(op: number, paint: () => void) {
    if (op <= 0) return;
    this.c.save();
    this.c.globalAlpha *= Math.min(op, 1);
    paint();
    this.c.restore();
  }
  grad(x: number, y: number, X: number, Y: number, ...colors: string[]) {
    const g = this.c.createLinearGradient(x, y, X, Y);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  v(y: number, Y: number, ...colors: string[]) {
    return this.grad(0, y, 0, Y, ...colors);
  }
  h(x: number, X: number, ...colors: string[]) {
    return this.grad(x, 0, X, 0, ...colors);
  }
  shade(path: Path2D, fill: Color | null, border?: Color, width = 1.5) {
    const c = this.c;
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    if (border) {
      c.lineWidth = width;
      c.strokeStyle = border;
      c.stroke(path);
    }
  }
  path(d: string, fill: Color | null, border?: Color, width = 1.5) {
    this.shade(new Path2D(d), fill, border, width);
  }
  box(x: number, y: number, w: number, h: number, col: Color, r = 0, edge?: Color, lw = 1.5) {
    if (!edge && !r) {
      this.c.fillStyle = col;
      this.c.fillRect(x, y, w, h);
      return;
    }
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    this.shade(p, col, edge, lw);
  }
  oval(x: number, y: number, w: number, h: number, col: Color, edge?: Color, lw = 1.5, angle = 0) {
    const p = new Path2D();
    p.ellipse(x, y, Math.abs(w), Math.abs(h), angle, 0, tau);
    this.shade(p, col, edge, lw);
  }
  poly(points: Pt[], col: Color | null, edge?: Color, lw = 1.5) {
    const p = new Path2D();
    points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
    this.shade(p, col, edge, lw);
  }
  line(x: number, y: number, X: number, Y: number, col: Color, w = 2) {
    const c = this.c;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  glow(x: number, y: number, r: number, color: string, power = 1) {
    const c = this.c,
      g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    this.fade(power, () => this.box(x - r, y - r, 2 * r, 2 * r, g));
  }
  clip(d: string, inside: () => void) {
    this.c.save();
    this.c.clip(new Path2D(d));
    inside();
    this.c.restore();
  }
  star(x: number, y: number, r: number, col: Color = gold, n = 4) {
    const p: Pt[] = [];
    for (let i = 0; i < 2 * n; i++) {
      const a = (i * Math.PI) / n,
        s = r * (i % 2 ? (n === 4 ? 0.22 : 0.64) : 1);
      p.push([x + s * Math.cos(a), y + s * Math.sin(a)]);
    }
    this.poly(p, col);
  }
  flecks(x: number, y: number, w: number, h: number, n: number, s: number) {
    for (let i = 0; i < n; i++) {
      const a = x + w * rand(i),
        b = y + h * rand(i + 77),
        r = (0.15 + rand(i + 33)) * s;
      this.line(a, b, a + r, b + r * 0.38, i % 2 ? "#fff1c642" : "#3f16232b", 0.4 * r);
    }
  }
}
export function steam(p: Pen, x: number, y: number, time: number, count: number, spread: number, col: string) {
  for (let i = 0; i < count; i++) {
    const u = (rand(i) + time * (0.54 + 0.34 * rand(i + 8))) % 1;
    const a = x + spread * (rand(i + 4) - 0.5) + u * 9 * Math.sin(i + time * 3),
      b = y + u * mix(26, 79, rand(i + 5));
    p.fade(Math.sin(u * Math.PI), () => {
      p.oval(a, b, 1.3, 1.8, col);
      p.glow(a, b, 7, col, 0.4);
    });
  }
}
