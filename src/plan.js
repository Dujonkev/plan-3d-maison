/* Géométrie du plan : aucune dépendance, testable seule. Unité : le mètre. */
export const FLOORS = ["parquet", "carrelage", "beton", "moquette", "terrasse", "gazon"];
export const SEATS = ["canape", "fauteuil", "chaise", "lit", "lit_90"];
export const SIDES = ["n", "s", "w", "e"];
export const OPENINGS = ["door", "window", "french_door", "open"];

/* Taille par défaut de chaque meuble : [largeur, profondeur, hauteur]. */
export const CATALOG = {
  canape: [2, 0.9, 0.8], fauteuil: [0.9, 0.85, 0.8], lit: [1.6, 2, 0.5], lit_90: [0.9, 2, 0.5], table: [1.4, 0.8, 0.75], table_ronde: [1.2, 1.2, 0.75], basse: [1, 0.6, 0.4], chaise: [0.45, 0.45, 0.9],
  bureau: [1.4, 0.7, 0.75], armoire: [1.2, 0.6, 1.9], etagere: [0.9, 0.3, 1.8], bibliotheque: [1.2, 0.35, 2], commode: [1, 0.45, 0.85], vitrine: [0.9, 0.4, 1.9], cheminee: [1.2, 0.45, 1.15],
  escalier: [1, 2.6, 2.4], escalier_l: [1.8, 2.2, 2.4], escalier_u: [1.9, 2.2, 2.4],
  cuisine: [2, 0.6, 0.9], plan_travail: [1.2, 0.6, 0.9], frigo: [0.6, 0.65, 1.8], tele: [1.4, 0.35, 1.1],
  baignoire: [1.7, 0.75, 0.55], baignoire_angle: [1.4, 1.4, 0.58], douche: [0.9, 0.9, 2], wc: [0.4, 0.65, 0.8], lavabo: [0.6, 0.45, 0.85], machine: [0.6, 0.6, 0.85],
  lampadaire: [0.35, 0.35, 1.6], suspension: [0.4, 0.4, 2.1], applique: [0.22, 0.14, 1.65], lampe_jardin: [0.25, 0.25, 0.75], plante: [0.5, 0.5, 1.2], tapis: [2, 1.4, 0.02], voiture: [1.8, 4.2, 1.45], scooter: [0.6, 1.8, 1.1], clim: [0.9, 0.25, 2.1],
};
export const LAMPS = ["lampadaire", "suspension", "applique", "lampe_jardin"];

const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hasNum = (v) => v !== "" && v != null && typeof v !== "boolean" && Number.isFinite(+v);

/* Dimensions effectives [largeur, longueur/profondeur, hauteur] d'un meuble. */
export function itemSize(f) {
  const [cw, cd, ch] = CATALOG[f.type];
  return [hasNum(f.w) ? clamp(+f.w, 0.15, 20) : cw, hasNum(f.d) ? clamp(+f.d, 0.15, 20) : cd, ch];
}

export function hexColor(v) {
  if (typeof v === "string") {
    const m = v.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!m) return undefined;
    const s = m[1].toLowerCase();
    return `#${s.length === 3 ? s.replace(/./g, (c) => c + c) : s}`;
  }
  if (Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(+n))) {
    return `#${v.map((n) => Math.round(clamp(+n, 0, 255)).toString(16).padStart(2, "0")).join("")}`;
  }
  return undefined;
}

/* Nettoie la configuration : une valeur absente ou fausse ne casse jamais la carte. */
export function normalize(config = {}) {
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
  return {
    title: config.title || "",
    wall: clamp(num(config.wall_height, 1.2), 0.1, 2.6),
    rooms: list(config.rooms).map((r) => {
      const open_sides = Array.isArray(r.open_sides) ? [...new Set(r.open_sides.filter((s) => SIDES.includes(s)))] : [];
      const out = { ...r, x: num(r.x), y: num(r.y), w: clamp(num(r.w, 3), 0.5, 40), h: clamp(num(r.h, 3), 0.5, 40), floor: FLOORS.includes(r.floor) ? r.floor : "parquet", color: hexColor(r.color), lights: [].concat(r.lights || []).filter(Boolean) };
      if (open_sides.length) out.open_sides = open_sides; else delete out.open_sides;
      return out;
    }),
    furniture: list(config.furniture).filter((f) => CATALOG[f.type]).map((f) => {
      const [w, d] = itemSize(f);
      const out = { ...f, x: num(f.x), y: num(f.y), r: num(f.r), color: hexColor(f.color) };
      if (hasNum(f.w)) out.w = w; else delete out.w;
      if (hasNum(f.d)) out.d = d; else delete out.d;
      if ((f.type === "escalier_l" || f.type === "escalier_u") && hasNum(f.sw)) {
        const maxSw = f.type === "escalier_u" ? Math.min(w * 0.49, d * 0.7) : Math.min(w, d) * 0.85;
        out.sw = clamp(+f.sw, 0.3, Math.max(0.3, maxSw));
      } else delete out.sw;
      return out;
    }),
    openings: list(config.openings).map((o) => ({ ...o, kind: OPENINGS.includes(o.kind) ? o.kind : "door", x: num(o.x), y: num(o.y), w: clamp(num(o.w, 0.9), 0.4, 40), dir: o.dir === "v" ? "v" : "h" })),
    people: Array.isArray(config.people) ? config.people : null,
  };
}

export function bounds(rooms) {
  if (!rooms.length) return { x: 0, y: 0, w: 6, h: 5 };
  const x = Math.min(...rooms.map((r) => r.x)), y = Math.min(...rooms.map((r) => r.y));
  return { x, y, w: Math.max(...rooms.map((r) => r.x + r.w)) - x, h: Math.max(...rooms.map((r) => r.y + r.h)) - y };
}

/* Murs : bords des pièces, réunis quand ils se touchent, ouverts entre blocs d'une même pièce (en L…),
   retirés sur les côtés choisis (open_sides), puis percés par les portes, ouvertures et fenêtres.
   Résultat : { dir, at, from, to, kind } avec kind « wall », « window » (allège), « french_door » (porte-fenêtre), ou vide pour « door » / « open ». */
export function walls(rooms, openings = []) {
  const key = (v) => Math.round(v * 20) / 20;
  const lines = new Map(), removed = [];
  const add = (dir, at, from, to, side, rk, open) => {
    if (open) { removed.push({ dir, at: key(at), from: key(from), to: key(to) }); return; }
    const id = `${dir}${key(at)}`;
    if (!lines.has(id)) lines.set(id, { dir, at: key(at), parts: [] });
    lines.get(id).parts.push({ a: key(from), b: key(to), side, rk });
  };
  for (const r of rooms) {
    if (r.outside) continue;
    const rk = roomGroupKey(r), os = Array.isArray(r.open_sides) ? r.open_sides : [];
    add("h", r.y, r.x, r.x + r.w, -1, rk, os.includes("n")); add("h", r.y + r.h, r.x, r.x + r.w, 1, rk, os.includes("s"));
    add("v", r.x, r.y, r.y + r.h, -1, rk, os.includes("w")); add("v", r.x + r.w, r.y, r.y + r.h, 1, rk, os.includes("e"));
  }
  const isGap = (k) => k === "door" || k === "open";
  const out = [];
  for (const { dir, at, parts } of lines.values()) {
    const seams = [];
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
      const p = parts[i], q = parts[j];
      if (p.rk && p.rk === q.rk && p.side !== q.side) {
        const f = Math.max(p.a, q.a), t = Math.min(p.b, q.b);
        if (t - f > 0.01) seams.push([f, t, "door"]);
      }
    }
    const segs = parts.map((p) => [p.a, p.b]).sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const [a, b] of segs) {
      const last = merged.at(-1);
      if (last && a <= last[1] + 0.01) last[1] = Math.max(last[1], b);
      else merged.push([a, b]);
    }
    const holes = [
      ...seams,
      ...removed.filter((o) => o.dir === dir && o.at === at).map((o) => [o.from, o.to, "open"]),
      ...openings.filter((o) => o.dir === dir && Math.abs((dir === "h" ? o.y : o.x) - at) < 0.3)
        .map((o) => { const c = dir === "h" ? o.x : o.y; return [c - o.w / 2, c + o.w / 2, o.kind]; }),
    ].sort((a, b) => a[0] - b[0] || (isGap(a[2]) === isGap(b[2]) ? b[1] - a[1] : isGap(a[2]) ? -1 : 1));
    for (const [a, b] of merged) {
      let pos = a;
      for (const [from, to, kind] of holes) {
        const f = Math.max(from, pos), t = Math.min(to, b);
        if (t <= f) continue;
        if (f - pos > 0.01) out.push({ dir, at, from: pos, to: f, kind: "wall" });
        if (kind === "window" || kind === "french_door") out.push({ dir, at, from: f, to: t, kind });
        pos = t;
      }
      if (b - pos > 0.01) out.push({ dir, at, from: pos, to: b, kind: "wall" });
    }
  }
  return out;
}

export const roomAt = (rooms, x, y) => rooms.findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);

/* Emprise au sol d'un meuble, selon sa taille et sa rotation. */
export function footprint(f) {
  const [w, d] = itemSize(f), a = (f.r * Math.PI) / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  return [w * c + d * s, w * s + d * c];
}

/* Où poser quelqu'un dans une pièce : la place libre la plus dégagée, sans se superposer. */
export function spot(room, furniture, taken = []) {
  const inside = furniture.filter((f) => f.type !== "tapis" && roomAt([room], f.x, f.y) === 0);
  const m = Math.min(0.45, room.w / 4, room.h / 4);
  let best = [room.x + room.w / 2, room.y + room.h / 2], score = -Infinity;
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) {
    const x = room.x + m + ((room.w - 2 * m) * i) / 10, y = room.y + m + ((room.h - 2 * m) * j) / 10;
    let free = 2;
    for (const f of inside) {
      const [w, d] = footprint(f), dx = Math.max(0, Math.abs(x - f.x) - w / 2), dy = Math.max(0, Math.abs(y - f.y) - d / 2);
      free = Math.min(free, Math.hypot(dx, dy));
    }
    for (const [a, b] of taken) free = Math.min(free, Math.hypot(x - a, y - b) - 0.35);
    const value = Math.min(free, 0.8) - Math.hypot(x - room.x - room.w / 2, y - room.y - room.h / 2) * 0.08;
    if (value > score) { score = value; best = [x, y]; }
  }
  return best;
}

const fold = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const roomGroupKey = (r) => (r?.area ? `a:${r.area}` : r?.name ? `n:${fold(r.name)}` : "");

/* Pièce d'une personne : par la zone Home Assistant d'abord, par le nom sinon. */
export function roomOf(rooms, state) {
  if (!state) return -1;
  const area = state.attributes?.area_id;
  const byArea = area ? rooms.findIndex((r) => r.area === area) : -1;
  if (byArea >= 0) return byArea;
  return rooms.findIndex((r) => r.name && fold(r.name) === fold(state.state));
}

export const EXAMPLE = {
  rooms: [
    { name: "Salon", x: 0, y: 0, w: 5, h: 4, floor: "parquet" }, { name: "Cuisine", x: 5, y: 0, w: 3, h: 4, floor: "carrelage" },
    { name: "Chambre", x: 0, y: 4, w: 4, h: 3.5, floor: "moquette" }, { name: "Salle de bain", x: 4, y: 4, w: 2.2, h: 3.5, floor: "carrelage" }, { name: "Entrée", x: 6.2, y: 4, w: 1.8, h: 3.5, floor: "parquet" },
  ],
  openings: [
    { kind: "window", x: 2.5, y: 0, w: 2, dir: "h" }, { kind: "window", x: 6.5, y: 0, w: 1.2, dir: "h" }, { kind: "door", x: 5, y: 2.6, w: 1.4, dir: "v" }, { kind: "door", x: 7.1, y: 4, w: 0.9, dir: "h" },
    { kind: "door", x: 3.2, y: 4, w: 0.9, dir: "h" }, { kind: "door", x: 6.2, y: 6.4, w: 0.8, dir: "v" }, { kind: "door", x: 7.1, y: 7.5, w: 0.9, dir: "h" }, { kind: "window", x: 0, y: 5.8, w: 1.4, dir: "v" },
  ],
  furniture: [
    { type: "tapis", x: 2.3, y: 2, r: 0 }, { type: "canape", x: 2.3, y: 3.35, r: 180 }, { type: "basse", x: 2.3, y: 2, r: 0 }, { type: "tele", x: 2.3, y: 0.3, r: 0 }, { type: "plante", x: 4.5, y: 0.5, r: 0 }, { type: "lampadaire", x: 0.4, y: 3.5, r: 0 }, { type: "etagere", x: 0.2, y: 1.6, r: 90 },
    { type: "cuisine", x: 6.8, y: 0.35, r: 0 }, { type: "frigo", x: 5.4, y: 0.4, r: 0 }, { type: "table", x: 6.7, y: 2.6, r: 0 }, { type: "chaise", x: 6.3, y: 2, r: 0 }, { type: "chaise", x: 7.1, y: 3.2, r: 180 }, { type: "suspension", x: 6.7, y: 2.6, r: 0 },
    { type: "lit", x: 1.1, y: 6.4, r: 180 }, { type: "armoire", x: 3.3, y: 7.1, r: 180 }, { type: "bureau", x: 0.9, y: 4.45, r: 0 },
    { type: "douche", x: 5.7, y: 7, r: 0 }, { type: "lavabo", x: 4.3, y: 5, r: 90 }, { type: "wc", x: 4.4, y: 7.1, r: 180 }, { type: "machine", x: 5.8, y: 4.4, r: 0 },
  ],
};
