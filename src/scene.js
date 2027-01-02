/* La scène : du plan (plan.js) vers des objets Three.js. */
import * as T from "three";
import { itemSize } from "./plan.js";

const mats = new Map();
export function mat(color, extra = {}) {
  const id = color + JSON.stringify(extra);
  if (!mats.has(id)) mats.set(id, new T.MeshStandardMaterial({ color, roughness: 0.8, ...extra }));
  return mats.get(id);
}
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), typeof m === "string" ? mat(m) : m); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; return o; };
const cyl = (r1, r2, h, m, x = 0, y = 0, z = 0, n = 20) => { const o = new T.Mesh(new T.CylinderGeometry(r1, r2, h, n), typeof m === "string" ? mat(m) : m); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; return o; };
const ball = (r, m, x, y, z, sy = 1) => { const o = new T.Mesh(new T.SphereGeometry(r, 18, 14), typeof m === "string" ? mat(m) : m); o.position.set(x, y, z); o.scale.y = sy; o.castShadow = true; return o; };
const polyY = (shape, h, m, y = 0) => { const o = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 24 }), typeof m === "string" ? mat(m) : m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.castShadow = o.receiveShadow = true; return o; };
const group = (...items) => { const g = new T.Group(); g.add(...items); return g; };
const WOOD = "#a9764a", DARK = "#2b2e36", WHITE = "#eef0f3", STEEL = "#b9c0c9", CLOTH = "#5d74a6", CREAM = "#efe6d8";
const legs = (w, d, h, m, r = 0.03) => {
  const ox = Math.max(0, w / 2 - Math.min(0.07, w * 0.2)), oz = Math.max(0, d / 2 - Math.min(0.07, d * 0.2));
  return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(r, r, h, m, a * ox, 0, b * oz, 10));
};

const seat = (w, d, color) => {
  const arm = Math.min(0.18, w * 0.22), back = Math.min(0.22, d * 0.28);
  const n = Math.max(1, Math.round(w / 0.8)), parts = [box(w, 0.28, d, color, 0, 0.1), box(w, 0.55, back, color, 0, 0.25, -d / 2 + back / 2), box(arm, 0.5, d, color, -w / 2 + arm / 2, 0.1), box(arm, 0.5, d, color, w / 2 - arm / 2, 0.1)];
  const inner = Math.max(0.08, w - arm * 2 - 0.04), cw = inner / n;
  for (let i = 0; i < n; i++) parts.push(box(Math.max(0.05, cw - 0.03), 0.12, Math.max(0.08, d - back - 0.06), mat("#7389b8"), -inner / 2 + cw * (i + 0.5), 0.38, back / 2 - 0.01));
  return parts;
};
const cornerTubPath = (target, w, d, inset = 0, seatCut = 0) => {
  const lw = w * 0.16, ld = d * 0.16, x0 = -w / 2 + inset, z0 = -d / 2 + inset, ax = -w / 2 + lw, az = -d / 2 + ld, rx = Math.max(0.08, w - lw - inset), rz = Math.max(0.08, d - ld - inset);
  const pt = (x, z, move = false) => (move ? target.moveTo(x, -z) : target.lineTo(x, -z));
  if (seatCut > 0) { pt(x0 + seatCut, z0, true); } else pt(x0, z0, true);
  pt(w / 2 - inset, z0); pt(w / 2 - inset, az);
  for (let i = 1; i <= 18; i++) { const a = (i * Math.PI) / 36; pt(ax + Math.cos(a) * rx, az + Math.sin(a) * rz); }
  pt(x0, d / 2 - inset);
  if (seatCut > 0) {
    pt(x0, z0 + seatCut);
    for (let i = 1; i < 8; i++) { const a = (i * Math.PI) / 16; pt(x0 + Math.sin(a) * seatCut, z0 + Math.cos(a) * seatCut); }
  }
  target.closePath();
  return target;
};

/* Chaque meuble est dessiné dos à -z, centré, posé au sol. */
const BUILD = {
  canape: (w, d) => seat(w, d, CLOTH), fauteuil: (w, d) => seat(w, d, CLOTH),
  lit: (w, d) => { const pd = Math.min(0.38, d * 0.24); return [box(w, 0.25, d, WOOD, 0, 0.05), box(w, 0.75, 0.08, WOOD, 0, 0, -d / 2 + 0.04), box(Math.max(0.1, w - 0.08), 0.2, Math.max(0.1, d - 0.1), WHITE, 0, 0.3), box(Math.max(0.1, w - 0.04), 0.06, d * 0.62, "#8c7fb5", 0, 0.48, d * 0.18), box(w * 0.4, 0.12, pd, CREAM, -w * 0.23, 0.5, -d / 2 + 0.08 + pd * 0.62), box(w * 0.4, 0.12, pd, CREAM, w * 0.23, 0.5, -d / 2 + 0.08 + pd * 0.62)]; },
  lit_90: (w, d) => { const pd = Math.min(0.38, d * 0.24); return [box(w, 0.25, d, WOOD, 0, 0.05), box(w, 0.75, 0.08, WOOD, 0, 0, -d / 2 + 0.04), box(Math.max(0.1, w - 0.08), 0.2, Math.max(0.1, d - 0.1), WHITE, 0, 0.3), box(Math.max(0.1, w - 0.04), 0.06, d * 0.62, "#8c7fb5", 0, 0.48, d * 0.18), box(w * 0.65, 0.12, pd, CREAM, 0, 0.5, -d / 2 + 0.08 + pd * 0.62)]; },
  table: (w, d, h) => [box(w, 0.05, d, WOOD, 0, h - 0.05), ...legs(w, d, h - 0.05, WOOD)],
  table_ronde: (w, d, h) => {
    const top = cyl(w / 2, w / 2, 0.05, WOOD, 0, h - 0.05, 0, 28), under = cyl(Math.max(0.05, w / 2 - 0.05), Math.max(0.05, w / 2 - 0.05), 0.04, "#8a5d36", 0, h - 0.09, 0, 28);
    top.scale.z = under.scale.z = d / w;
    return [top, under, cyl(Math.min(0.08, w * 0.12), Math.min(0.11, w * 0.16), h - 0.13, "#7a502d", 0, 0.04, 0, 16), box(w * 0.58, 0.04, Math.min(0.09, d * 0.2), "#7a502d", 0, 0), box(Math.min(0.09, w * 0.2), 0.04, d * 0.58, "#7a502d", 0, 0)];
  },
  basse: (w, d, h) => [box(w, 0.06, d, WOOD, 0, h - 0.06), ...legs(w, d, h - 0.06, DARK)],
  chaise: (w, d, h) => [box(w, 0.05, d, WOOD, 0, 0.44), box(w, h - 0.5, Math.min(0.05, d * 0.2), WOOD, 0, 0.5, -d / 2 + Math.min(0.03, d * 0.1)), ...legs(w, d, 0.44, WOOD, 0.02)],
  bureau: (w, d, h) => {
    const dw = Math.min(0.36, w * 0.34), dx = w / 2 - dw / 2 - 0.04, mw = Math.min(0.62, w * 0.52), mx = Math.min(0, -w * 0.07);
    return [box(w, 0.05, d, "#8a5a36", 0, h - 0.05), box(Math.max(0.08, w - 0.06), 0.03, Math.max(0.08, d - 0.06), "#6d4528", 0, h - 0.08), box(dw, h - 0.08, Math.max(0.08, d - 0.08), "#7c5030", dx, 0), ...[0, 1, 2].flatMap((i) => [box(Math.max(0.06, dw - 0.06), (h - 0.18) / 3 - 0.02, 0.02, "#9a6842", dx, 0.06 + i * ((h - 0.18) / 3), d / 2 - 0.03), box(Math.min(0.09, dw * 0.4), 0.018, 0.025, "#d4af37", dx, 0.06 + (i + 0.5) * ((h - 0.18) / 3), d / 2 - 0.015)]), cyl(0.03, 0.03, h - 0.08, "#6d4528", -w / 2 + 0.08, 0, -d / 2 + 0.08, 12), cyl(0.03, 0.03, h - 0.08, "#6d4528", -w / 2 + 0.08, 0, d / 2 - 0.08, 12), box(mw, 0.36, 0.03, mat("#12161f", { emissive: "#3d6fd8", emissiveIntensity: 0.35 }), mx, h + 0.1, -d / 2 + Math.min(0.16, d * 0.3)), box(0.06, 0.12, 0.06, DARK, mx, h, -d / 2 + Math.min(0.16, d * 0.3)), box(Math.min(0.42, w * 0.38), 0.02, Math.min(0.14, d * 0.25), DARK, mx, h, d * 0.08)];
  },
  armoire: (w, d, h) => [box(w, h, d, WHITE), box(0.015, h - 0.1, 0.01, STEEL, 0, 0.05, d / 2 + 0.005), box(0.02, 0.3, 0.03, STEEL, -Math.min(0.07, w * 0.15), h / 2, d / 2 + 0.015), box(0.02, 0.3, 0.03, STEEL, Math.min(0.07, w * 0.15), h / 2, d / 2 + 0.015)],
  etagere: (w, d, h) => {
    const cols = Math.max(2, Math.round(w / 0.22)), pal = ["#c4573f", "#3f7fa8", "#d8a23a", "#5a8a5f"];
    return [box(0.04, h, d, WOOD, -w / 2), box(0.04, h, d, WOOD, w / 2), ...[0, 1, 2, 3, 4].map((i) => box(w, 0.04, d, WOOD, 0, (i * (h - 0.04)) / 4)), ...[0, 1, 2, 3].flatMap((i) => Array.from({ length: cols }, (_, j) => box(0.06 + ((i + j) % 3) * 0.02, 0.24 + ((i * j) % 3) * 0.04, d * 0.7, pal[(i + j) % 4], -w / 2 + 0.1 + ((w - 0.2) * (j + 0.45)) / cols, (i * (h - 0.04)) / 4 + 0.04)))];
  },
  bibliotheque: (w, d, h) => {
    const cols = Math.max(2, Math.round(w / 0.23)), pal = ["#b94a3e", "#3b6ea5", "#d9a036", "#4e8357", "#7d5ba6"];
    return [box(w, h, 0.03, "#7d5434", 0, 0, -d / 2 + 0.015), box(0.05, h, d, WOOD, -w / 2 + 0.025), box(0.05, h, d, WOOD, w / 2 - 0.025), ...[0, 1, 2, 3, 4, 5].map((i) => box(w, 0.04, d, WOOD, 0, (i * (h - 0.04)) / 5)), ...[0, 1, 2, 3, 4].flatMap((i) => Array.from({ length: cols }, (_, j) => box(0.07 + ((i + j) % 3) * 0.02, 0.22 + ((i + j * 2) % 3) * 0.04, d * 0.68, pal[(i + j) % 5], -w / 2 + 0.12 + ((w - 0.24) * (j + 0.5)) / cols, (i * (h - 0.04)) / 5 + 0.04, 0.02)))];
  },
  commode: (w, d, h) => [...legs(Math.max(0.1, w - 0.04), Math.max(0.1, d - 0.04), 0.08, "#6f4729", 0.025), box(Math.max(0.1, w - 0.04), h - 0.13, Math.max(0.1, d - 0.03), "#96653d", 0, 0.08), box(w + 0.04, 0.05, d + 0.04, "#7a4f2d", 0, h - 0.05), ...[0, 1, 2, 3].flatMap((i) => { const dh = (h - 0.18) / 4, y = 0.1 + i * dh; return [box(Math.max(0.08, w - 0.1), dh - 0.022, 0.022, "#b58256", 0, y, d / 2 - 0.005), cyl(0.016, 0.016, 0.025, "#d4af37", -w * 0.22, y + dh * 0.45, d / 2 + 0.014, 10), cyl(0.016, 0.016, 0.025, "#d4af37", w * 0.22, y + dh * 0.45, d / 2 + 0.014, 10)]; })],
  vitrine: (w, d, h) => [box(w + 0.04, 0.06, d + 0.04, "#7d5232", 0, 0), box(w, h - 0.12, 0.03, "#8b5d3a", 0, 0.06, -d / 2 + 0.015), box(0.05, h - 0.12, d, "#8b5d3a", -w / 2 + 0.025, 0.06), box(0.05, h - 0.12, d, "#8b5d3a", w / 2 - 0.025, 0.06), box(w + 0.06, 0.06, d + 0.06, "#7d5232", 0, h - 0.06), ...[1, 2, 3].flatMap((i) => [box(Math.max(0.08, w - 0.1), 0.02, Math.max(0.06, d - 0.08), mat("#d2e8f5", { transparent: true, opacity: 0.48 }), 0, (i * h) / 4), cyl(Math.min(0.05, d * 0.14), Math.min(0.04, d * 0.12), 0.14, i % 2 ? "#d9c7a8" : "#5e8fb0", -w * 0.2, (i * h) / 4 + 0.02, 0, 12), ball(Math.min(0.06, d * 0.16), i % 2 ? "#c76c52" : "#e3d6c0", w * 0.18, (i * h) / 4 + 0.08, 0)]), box(Math.max(0.08, w - 0.1), h - 0.14, 0.02, mat("#bfe3ee", { transparent: true, opacity: 0.26, roughness: 0.08 }), 0, 0.07, d / 2 - 0.01), box(0.02, h - 0.14, 0.025, "#7d5232", 0, 0.07, d / 2 - 0.005), box(0.018, 0.22, 0.03, "#d4af37", -Math.min(0.05, w * 0.12), h * 0.5, d / 2 + 0.015), box(0.018, 0.22, 0.03, "#d4af37", Math.min(0.05, w * 0.12), h * 0.5, d / 2 + 0.015)],
  cheminee: (w, d, h) => [box(w + 0.08, 0.08, d + 0.08, "#d4cec4", 0, 0), box(w * 0.24, h - 0.16, d, CREAM, -w * 0.38, 0.08), box(w * 0.24, h - 0.16, d, CREAM, w * 0.38, 0.08), box(w, 0.16, d, CREAM, 0, h - 0.24), box(w + 0.1, 0.08, d + 0.08, "#d4cec4", 0, h - 0.08), box(w * 0.52, h - 0.24, d * 0.72, DARK, 0, 0.08, -d * 0.12), box(w * 0.34, 0.12, Math.min(0.14, d * 0.35), mat("#ff6a1a", { emissive: "#ff5500", emissiveIntensity: 0.95 }), 0, 0.1, 0.02)],
  escalier: (w, d, h) => {
    const n = Math.max(5, Math.round(d / 0.26)), sh = h / n, sd = d / n, parts = [];
    for (let i = 0; i < n; i++) {
      const y = i * sh, z = d / 2 - (i + 0.5) * sd;
      parts.push(box(Math.max(0.1, w - 0.06), sh, sd, CREAM, 0, y, z));
      parts.push(box(w, 0.04, sd + 0.03, WOOD, 0, y + sh - 0.02, z + 0.01));
    }
    parts.push(box(0.05, 0.85, 0.05, DARK, w / 2 - 0.04, 0.1, d / 2 - 0.06));
    parts.push(box(0.05, 0.85, 0.05, DARK, w / 2 - 0.04, h - 0.2, -d / 2 + 0.06));
    const rail = box(0.04, 0.04, Math.hypot(d, h), WOOD, w / 2 - 0.04, h / 2 + 0.72, 0);
    rail.rotation.x = Math.atan2(h, d);
    parts.push(rail);
    return parts;
  },
  escalier_l: (w, d, h, f) => {
    const land = Math.min(Math.min(w, d) * 0.85, Math.max(0.3, f?.sw || Math.min(w, d) * 0.48));
    const n1 = Math.max(3, Math.round((d - land) / 0.24)), n2 = Math.max(2, Math.round((w - land) / 0.24));
    const sh = h / (n1 + n2 + 1), sd1 = (d - land) / n1, sw2 = (w - land) / n2, parts = [];
    for (let i = 0; i < n1; i++) {
      const y = i * sh, z = d / 2 - (i + 0.5) * sd1;
      parts.push(box(Math.max(0.1, land - 0.04), sh, sd1, CREAM, -w / 2 + land / 2, y, z));
      parts.push(box(land, 0.04, sd1 + 0.02, WOOD, -w / 2 + land / 2, y + sh - 0.02, z));
    }
    const ly = n1 * sh;
    parts.push(box(land, sh, land, CREAM, -w / 2 + land / 2, ly, -d / 2 + land / 2));
    parts.push(box(land + 0.02, 0.04, land + 0.02, WOOD, -w / 2 + land / 2, ly + sh - 0.02, -d / 2 + land / 2));
    for (let i = 0; i < n2; i++) {
      const y = (n1 + 1 + i) * sh, x = -w / 2 + land + (i + 0.5) * sw2;
      parts.push(box(sw2, sh, Math.max(0.1, land - 0.04), CREAM, x, y, -d / 2 + land / 2));
      parts.push(box(sw2 + 0.02, 0.04, land, WOOD, x, y + sh - 0.02, -d / 2 + land / 2));
    }
    return parts;
  },
  escalier_u: (w, d, h, f) => {
    const fw = Math.min(w * 0.49, d * 0.7, Math.max(0.3, f?.sw || Math.min(w * 0.46, d * 0.42))), ld = Math.min(fw, d * 0.45);
    const run = Math.max(0.2, d - ld), n = Math.max(4, Math.round(run / 0.25)), total = n * 2 + 2, sh = h / total, sd = run / n;
    const xL = -w / 2 + fw / 2, xR = w / 2 - fw / 2, zLand = -d / 2 + ld / 2, parts = [];
    for (let i = 0; i < n; i++) {
      const y = i * sh, z = d / 2 - (i + 0.5) * sd;
      parts.push(box(Math.max(0.08, fw - 0.04), sh, sd, CREAM, xL, y, z));
      parts.push(box(fw, 0.04, sd + 0.02, WOOD, xL, y + sh - 0.02, z));
    }
    parts.push(box(w / 2, sh, ld, CREAM, -w / 4, n * sh, zLand));
    parts.push(box(w / 2 + 0.02, 0.04, ld + 0.02, WOOD, -w / 4, (n + 1) * sh - 0.02, zLand));
    parts.push(box(w / 2, sh * 2, ld, CREAM, w / 4, n * sh, zLand));
    parts.push(box(w / 2 + 0.02, 0.04, ld + 0.02, WOOD, w / 4, (n + 2) * sh - 0.02, zLand));
    for (let i = 0; i < n; i++) {
      const y = (n + 2 + i) * sh, z = -d / 2 + ld + (i + 0.5) * sd;
      parts.push(box(Math.max(0.08, fw - 0.04), sh, sd, CREAM, xR, y, z));
      parts.push(box(fw, 0.04, sd + 0.02, WOOD, xR, y + sh - 0.02, z));
    }
    const ixL = -w / 2 + fw - 0.03, ixR = w / 2 - fw + 0.03, rLen = Math.hypot(run, n * sh), rAng = Math.atan2(n * sh, run);
    parts.push(box(0.045, 0.82, 0.045, DARK, ixL, 0.08, d / 2 - 0.06), box(0.045, 0.82, 0.045, DARK, ixL, n * sh, -d / 2 + ld + 0.04));
    const r1 = box(0.038, 0.038, rLen, WOOD, ixL, (n * sh) / 2 + 0.72, ld / 2); r1.rotation.x = rAng; parts.push(r1);
    parts.push(box(0.045, 0.82, 0.045, DARK, ixR, (n + 2) * sh, -d / 2 + ld + 0.04), box(0.045, 0.82, 0.045, DARK, ixR, h - 0.16, d / 2 - 0.06));
    const r2 = box(0.038, 0.038, rLen, WOOD, ixR, ((n + 2) * sh + h) / 2 + 0.64, ld / 2); r2.rotation.x = -rAng; parts.push(r2);
    return parts;
  },
  cuisine: (w, d, h) => { const sw = Math.min(0.56, w * 0.34), ew = Math.min(0.5, w * 0.3), sd = Math.min(0.48, d * 0.8), ed = Math.min(0.38, d * 0.65); return [box(w, h - 0.04, d, WHITE), box(w + 0.02, 0.04, d + 0.02, DARK, 0, h - 0.04), box(sw, 0.01, sd, "#0c0d10", w * 0.22, h), box(ew, 0.02, ed, STEEL, -w * 0.24, h - 0.005), cyl(0.015, 0.015, 0.26, STEEL, -w * 0.24, h, -d / 2 + Math.min(0.08, d * 0.16)), ...[-1, 0, 1].map((i) => box(Math.min(0.2, w * 0.16), 0.02, 0.02, STEEL, (i * w) / 3, h - 0.16, d / 2 + 0.01))]; },
  plan_travail: (w, d, h) => [box(w, h - 0.04, d, WHITE), box(w + 0.02, 0.04, d + 0.02, DARK, 0, h - 0.04), ...[-0.5, 0.5].map((i) => box(Math.min(0.2, w * 0.24), 0.02, 0.02, STEEL, (i * w) / 2, h - 0.16, d / 2 + 0.01))],
  frigo: (w, d, h) => [box(w, h, d, STEEL), box(w, 0.012, 0.01, DARK, 0, h * 0.62, d / 2), box(0.02, 0.4, 0.03, DARK, -w / 2 + Math.min(0.07, w * 0.15), h * 0.66, d / 2 + 0.015), box(0.02, 0.5, 0.03, DARK, -w / 2 + Math.min(0.07, w * 0.15), h * 0.3, d / 2 + 0.015)],
  tele: (w, d, h) => [box(w, 0.35, d, WOOD), box(Math.min(0.3, w * 0.35), 0.04, Math.min(0.18, d * 0.6), DARK, 0, 0.35), Object.assign(box(w * 0.92, h - 0.42, 0.04, new T.MeshStandardMaterial({ color: "#0a0c10", roughness: 0.3 }), 0, 0.41), { name: "ecran" })],
  baignoire: (w, d, h) => [box(w, h, d, WHITE), box(Math.max(0.1, w - 0.16), 0.02, Math.max(0.1, d - 0.16), "#9fd0e0", 0, h - 0.015)],
  baignoire_angle: (w, d, h) => {
    const rim = Math.min(0.1, w * 0.09, d * 0.09), seatCut = Math.min(w, d) * 0.28;
    const base = cornerTubPath(new T.Shape(), w, d), wallsShape = cornerTubPath(new T.Shape(), w, d);
    wallsShape.holes.push(cornerTubPath(new T.Path(), w, d, rim, seatCut));
    const water = cornerTubPath(new T.Shape(), w, d, rim + 0.005, seatCut + 0.005);
    const fx = -w / 2 + rim + seatCut * 0.34, fz = -d / 2 + rim + seatCut * 0.34;
    const spout = box(0.028, 0.022, Math.min(0.14, Math.min(w, d) * 0.12), STEEL, fx + 0.045, h + 0.12, fz + 0.045);
    spout.rotation.y = Math.PI / 4;
    return [polyY(base, 0.14, WHITE, 0), polyY(wallsShape, h - 0.14, WHITE, 0.14), polyY(water, 0.02, mat("#9fd0e0", { roughness: 0.22 }), h - 0.11), cyl(0.024, 0.028, 0.14, STEEL, fx, h, fz, 12), spout];
  },
  douche: (w, d, h) => [box(w, 0.08, d, WHITE), box(w, h - 0.1, 0.02, mat("#bfe3ee", { transparent: true, opacity: 0.25 }), 0, 0.08, d / 2), cyl(0.015, 0.015, h - 0.2, STEEL, 0, 0.1, -d / 2 + 0.05), cyl(Math.min(0.1, w * 0.16), Math.min(0.1, w * 0.16), 0.02, STEEL, 0, h - 0.12, -d / 2 + Math.min(0.16, d * 0.25))],
  wc: (w, d) => { const td = Math.min(0.18, d * 0.3), br = Math.min(w * 0.48, (d - td) * 0.48), bz = -d / 2 + td + (d - td) * 0.45; return [box(w, 0.75, td, WHITE, 0, 0, -d / 2 + td / 2), cyl(br, br * 0.68, 0.4, WHITE, 0, 0, bz), cyl(br * 1.05, br * 1.05, 0.04, "#ffffff", 0, 0.4, bz)]; },
  lavabo: (w, d, h) => [box(w, h - 0.12, Math.max(0.08, d - 0.05), WOOD), box(w, 0.12, d, WHITE, 0, h - 0.12), cyl(0.012, 0.012, 0.16, STEEL, 0, h, -d / 2 + Math.min(0.06, d * 0.2))],
  machine: (w, d, h) => { const dr = Math.min(0.19, Math.min(w, h) * 0.32), o = cyl(dr, dr, 0.03, DARK); o.rotation.x = Math.PI / 2; o.position.set(0, h * 0.45, d / 2); return [box(w, h, d, WHITE), o, box(Math.max(0.08, w - 0.1), 0.08, 0.01, STEEL, 0, h - 0.12, d / 2)]; },
  lampadaire: (w, d, h) => { const k = Math.min(w, d) / 0.35; return [cyl(0.15 * k, 0.17 * k, 0.03, DARK), cyl(0.012, 0.012, h - 0.25, DARK, 0, 0.03), Object.assign(cyl(0.12 * k, 0.18 * k, 0.26, new T.MeshStandardMaterial({ color: "#f3e6cc", side: T.DoubleSide }), 0, h - 0.26), { name: "ampoule" })]; },
  suspension: (w, d, h) => { const k = Math.min(w, d) / 0.4; return [Object.assign(cyl(0.07 * k, 0.2 * k, 0.18, new T.MeshStandardMaterial({ color: "#f3e6cc", side: T.DoubleSide }), 0, h - 0.4), { name: "ampoule" }), cyl(0.006, 0.006, 0.4, DARK, 0, h - 0.24)]; },
  applique: (w, d, h) => { const k = w / 0.22; return [box(0.08 * k, 0.14, 0.02, DARK, 0, h - 0.14, -d / 2 + 0.01), box(0.02, 0.02, Math.min(0.06, d * 0.45), DARK, 0, h - 0.08, -d / 2 + Math.min(0.04, d * 0.3)), Object.assign(cyl(0.07 * k, 0.09 * k, 0.16, new T.MeshStandardMaterial({ color: "#f3e6cc", side: T.DoubleSide }), 0, h - 0.15, 0.01), { name: "ampoule" })]; },
  lampe_jardin: (w, d, h) => { const k = Math.min(w, d) / 0.25; return [cyl(0.08 * k, 0.1 * k, 0.04, DARK, 0, 0), cyl(0.045 * k, 0.05 * k, h - 0.24, DARK, 0, 0.04), Object.assign(cyl(0.055 * k, 0.055 * k, 0.16, new T.MeshStandardMaterial({ color: "#fff3d1" }), 0, h - 0.2), { name: "ampoule" }), cyl(0.07 * k, 0.07 * k, 0.04, DARK, 0, h - 0.04)]; },
  plante: (w, d, h) => { const k = Math.min(w, d) / 0.5; return [cyl(0.17 * k, 0.13 * k, 0.3, "#c4704a"), ...[0, 1, 2, 3, 4].map((i) => ball(0.19 * k, i % 2 ? "#4c8f57" : "#37753f", Math.cos(i * 1.26) * 0.14 * k, h - 0.45 + (i % 3) * 0.12, Math.sin(i * 1.26) * 0.14 * k, 1.3))]; },
  tapis: (w, d, _h, f) => {
    const main = f?.color || "#8f6f7f", b = Math.min(0.08, Math.min(w, d) * 0.12);
    const border = f?.color ? `#${new T.Color(f.color).lerp(new T.Color(CREAM), 0.38).getHexString()}` : "#c9b79c";
    return [box(w, 0.012, d, border), box(Math.max(0.05, w - b * 2), 0.014, Math.max(0.05, d - b * 2), main)];
  },
  voiture: (w, d, h) => { const wr = Math.min(0.32, d * 0.08), ww = Math.min(0.2, w * 0.14); return [box(w, 0.55, d, "#3f6fb0", 0, 0.28), box(Math.max(0.1, w - 0.24), h - 0.85, d * 0.5, mat("#1c2430", { roughness: 0.25 }), 0, 0.83, 0.1), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const o = cyl(wr, wr, ww, "#15171b"); o.rotation.z = Math.PI / 2; o.position.set(a * (w / 2 - ww * 0.4), wr, b * d * 0.31); return o; })]; },
  scooter: (w, d, h) => { const wr = Math.min(0.24, d * 0.14), bw = w * 0.56; return [...[-1, 1].map((s) => { const o = cyl(wr, wr, Math.min(0.12, w * 0.25), "#15171b"); o.rotation.z = Math.PI / 2; o.position.set(0, wr, s * d * 0.34); return o; }), box(bw * 0.9, 0.12, d * 0.42, DARK, 0, 0.26), box(bw, 0.36, d * 0.4, "#d64541", 0, 0.36, -d * 0.24), box(bw * 0.94, 0.1, d * 0.42, DARK, 0, 0.72, -d * 0.22), box(bw, 0.62, Math.min(0.1, d * 0.1), "#d64541", 0, 0.32, d * 0.24), box(w, 0.04, 0.05, DARK, 0, h - 0.08, d * 0.22)]; },
  clim: (w, d, h) => [box(w, 0.28, d, WHITE, 0, h - 0.28), Object.assign(box(Math.max(0.06, w - 0.12), 0.02, 0.02, new T.MeshStandardMaterial({ color: STEEL }), 0, h - 0.27, d / 2), { name: "voyant" })],
};

export function furniture(f) {
  const [w, d, h] = itemSize(f), g = group(...BUILD[f.type](w, d, h, f));
  g.position.set(f.x, 0.02, f.y); g.rotation.y = (-f.r * Math.PI) / 180;
  return g;
}

function floorTexture(kind, color) {
  const c = document.createElement("canvas"), n = (c.width = c.height = 256), g = c.getContext("2d");
  const noise = (s, a) => { const x = Math.sin(s * 127.1) * 43758.5; return (x - Math.floor(x)) * a; };
  const hsl = color ? new T.Color(color).getHSL({ h: 0, s: 0, l: 0 }) : null;
  const col = (dl = 0) => `hsl(${Math.round(hsl.h * 360)},${Math.round(hsl.s * 100)}%,${Math.min(98, Math.max(4, Math.round(hsl.l * 100 + dl)))}%)`;
  if (kind === "parquet") for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
    const l = 56 + noise(i * 3 + j, 9); g.fillStyle = hsl ? col(noise(i * 3 + j, 9) - 4) : `hsl(29,42%,${l}%)`; g.fillRect(j * 128 - (i % 2) * 64, i * 32, 127, 31);
    g.strokeStyle = "rgba(70,35,10,.12)"; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(j * 128 - (i % 2) * 64, i * 32 + k * 8); g.lineTo(j * 128 + 127 - (i % 2) * 64, i * 32 + k * 8 + noise(k + i, 3)); g.stroke(); }
  } else if (kind === "carrelage") { g.fillStyle = hsl ? col(-12) : "#b9bec4"; g.fillRect(0, 0, n, n); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = hsl ? col(noise(i * 4 + j, 5) - 2) : `hsl(210,9%,${86 + noise(i * 4 + j, 5)}%)`; g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
  } else if (kind === "terrasse") for (let i = 0; i < 8; i++) { g.fillStyle = hsl ? col(noise(i, 9) - 4) : `hsl(24,22%,${44 + noise(i, 9)}%)`; g.fillRect(0, i * 32, n, 29); g.fillStyle = "#3a2d24"; g.fillRect(0, i * 32 + 29, n, 3); }
  else if (kind === "gazon") { g.fillStyle = color || "#4f8a4b"; g.fillRect(0, 0, n, n); for (let i = 0; i < 3200; i++) { g.fillStyle = hsl ? col(noise(i, 12) - 6) : `hsl(${108 + noise(i, 22)},${38 + noise(i + 9, 14)}%,${34 + noise(i + 17, 16)}%)`; g.fillRect(noise(i, n), noise(i + 5000, n), 2, 4); } }
  else { g.fillStyle = color || (kind === "moquette" ? "#a79fb8" : "#a5a8ac"); g.fillRect(0, 0, n, n); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${i % 2 ? "255,255,255" : "0,0,0"},.05)`; g.fillRect(noise(i, n), noise(i + 7000, n), 2, 2); } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const floors = new Map();
export function floor(room) {
  const key = `${room.floor}:${room.color || ""}`;
  if (!floors.has(key)) floors.set(key, floorTexture(room.floor, room.color));
  const g = new T.PlaneGeometry(room.w, room.h), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * room.w) / 1.6, (uv.getY(i) * room.h) / 1.6);
  const o = new T.Mesh(g, new T.MeshStandardMaterial({ map: floors.get(key), roughness: room.floor === "carrelage" ? 0.45 : 0.85, emissive: "#000" }));
  o.rotation.x = -Math.PI / 2; o.position.set(room.x + room.w / 2, 0.01, room.y + room.h / 2); o.receiveShadow = true;
  return o;
}

const THICK = 0.12;
export function wall(s, height) {
  const len = s.to - s.from, mid = (s.from + s.to) / 2, g = new T.Group();
  const put = (o, dy, offset = 0) => {
    if (s.dir === "v") o.rotation.y = Math.PI / 2;
    o.position.set(s.dir === "h" ? mid + offset : s.at, dy + o.geometry.parameters.height / 2, s.dir === "h" ? s.at : mid + offset);
    g.add(o); return o;
  };
  if (s.kind === "french_door") {
    put(box(len, 0.04, THICK, "#565b66"), 0);
    put(box(len, 0.04, THICK, "#565b66"), Math.max(0.04, height - 0.04));
    for (const off of [-len / 2 + 0.03, 0, len / 2 - 0.03]) put(box(0.05, height, 0.06, "#565b66"), 0, off);
    const glass = put(box(len - 0.06, Math.max(0.05, height - 0.08), 0.03, mat("#a9d4ee", { transparent: true, opacity: 0.3, roughness: 0.1 })), 0.04);
    glass.castShadow = false;
    return g;
  }
  const h = s.kind === "window" ? Math.min(0.85, height * 0.6) : height;
  put(box(len + (s.kind === "wall" ? THICK : 0), h, THICK, "#e9e5de"), 0);
  put(box(len + (s.kind === "wall" ? THICK : 0), 0.03, THICK + 0.01, "#565b66"), h);
  if (s.kind === "window" && height > h + 0.1) { const o = put(box(len, height - h, 0.03, mat("#a9d4ee", { transparent: true, opacity: 0.28, roughness: 0.1 })), h + 0.03); o.castShadow = false; }
  return g;
}

/* Une personne : silhouette simple, anneau au sol et pastille avec son initiale ou sa photo. */
export function person(name, color, picture, done) {
  const g = group(cyl(0.13, 0.17, 0.62, "#2f3a52", 0, 0.02), cyl(0.2, 0.15, 0.55, color, 0, 0.62), ball(0.2, color, 0, 1.17, 0, 0.55), ball(0.155, "#e2b48f", 0, 1.45, 0, 1.12), ball(0.165, "#4a3226", 0, 1.51, -0.03, 0.85));
  const ring = new T.Mesh(new T.RingGeometry(0.32, 0.42, 40), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.035; ring.name = "anneau"; g.add(ring);
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const draw = (img) => { x.clearRect(0, 0, 128, 128); x.fillStyle = "#fff"; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.save(); x.beginPath(); x.arc(64, 64, 54, 0, 7); x.clip(); x.fillStyle = color; x.fillRect(0, 0, 128, 128);
    if (img) x.drawImage(img, 10, 10, 108, 108); else { x.fillStyle = "#fff"; x.font = "700 64px system-ui,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText((name[0] || "?").toUpperCase(), 64, 69); } x.restore(); t.needsUpdate = true; };
  draw();
  if (picture) { const img = new Image(); img.onload = () => { try { draw(img); } catch { draw(); } done?.(); }; img.src = picture; }
  const badge = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false })); badge.scale.setScalar(0.62); badge.position.y = 2.05; badge.renderOrder = 10; g.add(badge);
  return g;
}
export { T };
