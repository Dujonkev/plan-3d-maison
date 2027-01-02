/* Éditeur : on dessine les pièces au doigt ou à la souris, vues de dessus. */
import { CATALOG, EXAMPLE, FLOORS, SIDES, bounds, hexColor, itemSize, normalize, walls } from "./plan.js";

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const snap = (v) => Math.round(v * 10) / 10;
const hexToRgb = (h) => { const c = hexColor(h); return c ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : undefined; };
const NAMES = {
  canape: ["Canapé", "Sofa"], fauteuil: ["Fauteuil", "Armchair"], lit: ["Lit (160 cm)", "Bed (160 cm)"], lit_90: ["Lit simple (90 cm)", "Single bed (90 cm)"], table: ["Table", "Table"], table_ronde: ["Table ronde", "Round table"], basse: ["Table basse", "Coffee table"], chaise: ["Chaise", "Chair"], bureau: ["Bureau", "Desk"], armoire: ["Armoire", "Wardrobe"], etagere: ["Étagère", "Shelf"],
  bibliotheque: ["Bibliothèque", "Bookcase"], commode: ["Commode", "Chest of drawers"], vitrine: ["Vitrine", "Display cabinet"], cheminee: ["Cheminée", "Fireplace"],
  escalier: ["Escalier droit", "Straight stairs"], escalier_l: ["Escalier quart tournant", "L-shaped stairs"], escalier_u: ["Escalier double tournant", "U-shaped stairs"],
  cuisine: ["Plan de cuisine", "Kitchen counter"], plan_travail: ["Plan de travail (sans évier)", "Kitchen countertop (no sink)"], frigo: ["Frigo", "Fridge"], tele: ["Télé", "TV"], baignoire: ["Baignoire", "Bathtub"], baignoire_angle: ["Baignoire d'angle", "Corner bathtub"], douche: ["Douche", "Shower"], wc: ["WC", "Toilet"], lavabo: ["Lavabo", "Sink"], machine: ["Lave-linge", "Washing machine"],
  lampadaire: ["Lampadaire", "Floor lamp"], suspension: ["Suspension", "Ceiling lamp"], applique: ["Applique murale", "Wall sconce"], lampe_jardin: ["Borne extérieure", "Garden light"], plante: ["Plante", "Plant"], tapis: ["Tapis", "Rug"], voiture: ["Voiture", "Car"], scooter: ["Scooter", "Scooter"], clim: ["Climatiseur", "Air conditioner"],
  parquet: ["Parquet", "Wood"], carrelage: ["Carrelage", "Tiles"], beton: ["Béton", "Concrete"], moquette: ["Moquette", "Carpet"], terrasse: ["Terrasse", "Decking"], gazon: ["Gazon / Jardin", "Grass / Garden"],
  side_n: ["Haut", "Top"], side_s: ["Bas", "Bottom"], side_w: ["Gauche", "Left"], side_e: ["Droite", "Right"],
};
const TEXT = {
  room: ["Pièce", "Room"], garden: ["Jardin / Extérieur", "Garden / Outdoor"], door: ["Porte", "Door"], window: ["Fenêtre", "Window"], french_door: ["Porte-fenêtre", "French door"], open: ["Ouverture (sans mur)", "Wall opening"], item: ["Meuble", "Furniture"], remove: ["Supprimer", "Delete"], rotate: ["Tourner", "Rotate"], resetColor: ["Couleur par défaut", "Default color"], resetSize: ["Taille par défaut", "Default size"], undo: ["Annuler", "Undo"], example: ["Partir de l'exemple", "Start from the example"],
  extend: ["Étendre (forme en L)", "Extend (L-shape)"], expand: ["Plein écran", "Full screen"], collapse: ["Réduire", "Close full screen"],
  help: ["Glisse une pièce pour la déplacer, son coin pour l'agrandir. Pour une pièce en L, sélectionne-la et clique sur « Étendre » (ou donne le même nom à deux blocs collés). Pour retirer un pan de mur, utilise « Ouverture » ou « Murs retirés » sur le bloc.", "Drag a room to move it, its corner to resize it. For an L-shaped room, select it and click Extend (or give two touching blocks the same name). To remove a wall section, use Wall opening or Removed walls on the block."], choose: ["Ajouter un meuble…", "Add furniture…"], general: ["Réglages de la carte", "Card settings"], newRoom: ["Nouvelle pièce", "New room"],
  name: ["Nom", "Name"], area: ["Pièce Home Assistant", "Home Assistant area"], floor: ["Sol", "Floor"], color: ["Couleur", "Color"], lights: ["Lampes", "Lights"], temperature: ["Température", "Temperature"], outside: ["Extérieur (sans murs)", "Outdoor (no walls)"], open_sides: ["Murs retirés sur ce bloc", "Removed walls on this block"], entity: ["Entité liée", "Linked entity"], w: ["Largeur (m)", "Width (m)"], h: ["Longueur (m)", "Length (m)"], d: ["Longueur (m)", "Length (m)"], sw: ["Largeur des marches (m)", "Stair width (m)"], r: ["Rotation (°)", "Rotation (°)"], dir: ["Sens du mur", "Wall direction"],
  title: ["Titre", "Title"], wall_height: ["Hauteur des murs (m)", "Wall height (m)"], north: ["Nord (degrés)", "North (degrees)"], view: ["Vue de départ", "Starting view"], people: ["Personnes (vide : trouvées avec Qui est où)", "People (empty: found with Qui est où)"],
};
const CSS = `:host{display:block}.ed.grand{position:fixed;inset:12px;z-index:9999;display:grid;grid-template-columns:minmax(0,1fr) 360px;grid-template-rows:auto minmax(0,1fr);gap:12px 16px;padding:16px;border-radius:16px;background:var(--card-background-color,#fff);box-shadow:0 16px 60px rgba(0,0,0,.45);overflow:hidden}.ed.grand .barre{grid-column:1 / -1;margin:0}.ed.grand .zone-plan{min-height:0;display:flex;flex-direction:column}.ed.grand svg{flex:1 1 auto;height:100%;min-height:0;max-height:none}.ed.grand .panneau{min-height:0;overflow:auto;padding-right:4px}@media (max-width:900px){.ed.grand{grid-template-columns:1fr;grid-template-rows:auto minmax(46vh,1fr) auto;overflow:auto}.ed.grand .panneau{overflow:visible}}.barre,.actions{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}.actions{margin:10px 0}
button,select{min-height:44px;padding:0 14px;border-radius:12px;border:1px solid var(--divider-color,#ccc);background:var(--card-background-color,#fff);color:var(--primary-text-color);font:600 14px/1.2 inherit;font-family:inherit;cursor:pointer}
button:disabled{opacity:.45}button.suppr{color:var(--error-color,#c33)}button:focus-visible,select:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
svg{display:block;width:100%;height:auto;min-height:360px;max-height:76vh;border-radius:14px;background:var(--secondary-background-color,#eef1f5);touch-action:none;user-select:none}
.aide{font-size:14px;line-height:1.45;color:var(--secondary-text-color);margin:10px 0}h3{font-size:16px;margin:14px 0 8px}
.piece{fill:var(--card-background-color,#fff);stroke:var(--divider-color,#999);stroke-width:.03;stroke-dasharray:.18 .12;cursor:move}.piece.dehors{stroke-dasharray:.2 .14}.piece.gazon{fill:color-mix(in srgb,#4f8a4b 24%,var(--card-background-color,#fff))}.mur{stroke:var(--primary-text-color);stroke-width:.08;stroke-linecap:square;pointer-events:none}.meuble{fill:color-mix(in srgb,var(--primary-color,#0a84c6) 24%,var(--card-background-color,#fff));stroke:var(--primary-color,#0a84c6);stroke-width:.03;cursor:move}
.marche{stroke:var(--primary-color,#0a84c6);stroke-width:.02;pointer-events:none}
.avant{stroke:var(--primary-color,#0a84c6);stroke-width:.07;pointer-events:none}.porte{stroke:var(--warning-color,#c77700);stroke-width:.17;cursor:move}.fenetre{stroke:#3aa7dd;stroke-width:.17;cursor:move}.porte-fenetre{stroke:#0f9d8a;stroke-width:.18;stroke-dasharray:.24 .1;cursor:move}.ouverture{stroke:#8b6ccf;stroke-width:.14;stroke-dasharray:.14 .14;cursor:move}.sel{stroke:var(--accent-color,#e0457b)!important;stroke-width:.1;stroke-dasharray:none}
.prise{stroke:transparent;stroke-width:.6;cursor:move}.coin{fill:var(--accent-color,#e0457b);cursor:nwse-resize}.coin-ouv{fill:var(--accent-color,#e0457b);cursor:pointer}text{font-size:.34px;font-weight:600;fill:var(--primary-text-color);text-anchor:middle;pointer-events:none}.cote{font-size:.26px;font-weight:400;opacity:.75}.grille{stroke:var(--divider-color,#ccc);stroke-width:.012}`;

export class Plan3dMaisonEditor extends HTMLElement {
  constructor() {
    super(); this.attachShadow({ mode: "open" }); this._sel = null; this._past = [];
    this.shadowRoot.addEventListener("click", (e) => { const b = e.composedPath().find((n) => n.dataset?.a); if (b) this._action(b.dataset.a); });
    this.shadowRoot.addEventListener("pointerdown", (e) => this._grab(e));
    this.shadowRoot.addEventListener("change", (e) => { if (e.target.id === "meuble" && e.target.value) this._action(`item:${e.target.value}`); });
    this._onKey = (e) => { if (e.key === "Escape" && this._grand) { this._grand = false; this._render(); } };
  }
  connectedCallback() { addEventListener("keydown", this._onKey); }
  disconnectedCallback() { removeEventListener("keydown", this._onKey); }
  setConfig(config) {
    this._config = structuredClone(config.example ? { ...EXAMPLE, ...config } : config); delete this._config.example;
    for (const k of ["rooms", "openings", "furniture"]) if (!Array.isArray(this._config[k])) this._config[k] = [];
    if (!this._drag) this._render();
  }
  set hass(h) { const first = !this._hass; this._hass = h; if (first) this._render(); else this.shadowRoot.querySelectorAll("ha-form").forEach((f) => { f.hass = h; }); }
  get _fr() { return (this._hass?.language || "fr").startsWith("fr") ? 0 : 1; }
  t(k) { return (TEXT[k] || NAMES[k])?.[this._fr] ?? k; }
  _defaultSw(type, w, d) { return Math.round(Math.min(w, d) * (type === "escalier_u" ? 0.46 : 0.48) * 100) / 100; }

  _save() { this.dispatchEvent(new CustomEvent("config-changed", { bubbles: true, composed: true, detail: { config: structuredClone(this._config) } })); }
  _remember() { this._past.push(JSON.stringify(this._config)); if (this._past.length > 40) this._past.shift(); }
  _change(fn) { this._remember(); fn(this._config); this._save(); this._render(); }

  _action(a) {
    const c = this._config, b = bounds(normalize(c).rooms), cx = snap(b.x + b.w / 2), cy = snap(b.y + b.h / 2), sel = this._sel;
    if (a === "room") this._change(() => { c.rooms.push({ name: this.t("newRoom"), x: c.rooms.length ? snap(b.x + b.w) : 0, y: snap(b.y), w: 3, h: 3, floor: "parquet" }); this._sel = ["rooms", c.rooms.length - 1]; });
    else if (a === "garden") this._change(() => { c.rooms.push({ name: this._fr ? "Garden" : "Jardin", x: c.rooms.length ? snap(b.x + b.w) : 0, y: snap(b.y), w: 5, h: 4, floor: "gazon", outside: true }); this._sel = ["rooms", c.rooms.length - 1]; });
    else if (a === "extend" && sel?.[0] === "rooms") this._change(() => { const r = c.rooms[sel[1]]; c.rooms.push({ ...structuredClone(r), x: snap(r.x + r.w), y: snap(r.y), w: Math.max(1.5, snap(r.w / 2)), h: Math.max(1.5, snap(r.h / 2)) }); this._sel = ["rooms", c.rooms.length - 1]; });
    else if (a === "expand") { this._grand = !this._grand; this._render(); }
    else if (a === "door" || a === "window" || a === "french_door" || a === "open") this._change(() => { const r = c.rooms[sel?.[0] === "rooms" ? sel[1] : 0]; c.openings.push({ kind: a, x: r ? snap(r.x + r.w / 2) : cx, y: r ? r.y : cy, w: a === "door" ? 0.9 : a === "open" ? 2 : a === "french_door" ? 1.4 : 1.2, dir: "h" }); this._sel = ["openings", c.openings.length - 1]; });
    else if (a.startsWith("item:")) this._change(() => { const r = c.rooms[sel?.[0] === "rooms" ? sel[1] : -1]; c.furniture.push({ type: a.slice(5), x: r ? snap(r.x + r.w / 2) : cx, y: r ? snap(r.y + r.h / 2) : cy, r: 0 }); this._sel = ["furniture", c.furniture.length - 1]; });
    else if (a === "remove" && sel) this._change(() => { c[sel[0]].splice(sel[1], 1); this._sel = null; });
    else if (a === "rotate" && sel) this._change(() => { const o = c[sel[0]][sel[1]]; if (sel[0] === "openings") o.dir = o.dir === "v" ? "h" : "v"; else o.r = ((+o.r || 0) + 90) % 360; });
    else if (a === "reset_color" && sel) this._change(() => { delete c[sel[0]][sel[1]].color; });
    else if (a === "reset_size" && sel) this._change(() => { const o = c[sel[0]][sel[1]]; delete o.w; delete o.d; delete o.sw; });
    else if (a === "undo" && this._past.length) { this._config = JSON.parse(this._past.pop()); this._sel = null; this._save(); this._render(); }
    else if (a === "example") this._change(() => Object.assign(c, structuredClone(EXAMPLE)));
  }

  _point(e) { const s = this.shadowRoot.querySelector("svg"), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()); return [p.x, p.y]; }
  _grab(e) {
    const el = e.composedPath().find((n) => n.dataset?.o); if (!el && !e.composedPath().some((n) => n.tagName === "svg")) return;
    if (!el) { if (this._sel) { this._sel = null; this._render(); } return; }
    e.preventDefault();
    const [list, i, corner] = el.dataset.o.split(":"), o = this._config[list][+i], from = this._point(e), start = { ...o }, before = JSON.stringify(this._config);
    this._sel = [list, +i]; let moved = false; this._drag = true;
    // Une pièce emporte ses meubles et ses ouvertures.
    const inside = list === "rooms" && !corner ? [...this._config.furniture, ...this._config.openings].filter((f) => f.x >= o.x - 0.05 && f.x <= o.x + o.w + 0.05 && f.y >= o.y - 0.05 && f.y <= o.y + o.h + 0.05).map((f) => [f, f.x, f.y]) : [];
    this._svg();
    const move = (ev) => {
      const [x, y] = this._point(ev); let dx = x - from[0], dy = y - from[1];
      if (!moved && Math.hypot(dx, dy) < 0.08) return; moved = true;
      if (list === "rooms" && corner) { o.w = Math.max(0.5, this._stick("x", snap(start.w + dx) + start.x, +i) - start.x); o.h = Math.max(0.5, this._stick("y", snap(start.h + dy) + start.y, +i) - start.y); o.w = Math.round(o.w * 100) / 100; o.h = Math.round(o.h * 100) / 100; }
      else if (list === "openings" && corner) {
        const horiz = (start.dir || "h") !== "v", c0 = horiz ? start.x : start.y, w0 = +start.w || 0.9, delta = horiz ? dx : dy;
        const fixed = corner === "a" ? c0 + w0 / 2 : c0 - w0 / 2;
        const dragged = corner === "a" ? Math.min(fixed - 0.4, snap(c0 - w0 / 2 + delta)) : Math.max(fixed + 0.4, snap(c0 + w0 / 2 + delta));
        o.w = Math.round(Math.min(40, Math.abs(dragged - fixed)) * 100) / 100;
        o[horiz ? "x" : "y"] = Math.round(((fixed + dragged) / 2) * 100) / 100;
      } else if (list === "rooms") {
        const side = (axis, size, d) => { const a = snap(start[axis] + d), left = this._stick(axis, a, +i), right = this._stick(axis, a + o[size], +i) - o[size]; return Math.round((Math.abs(left - a) > 0.001 ? left : right) * 100) / 100; };
        o.x = side("x", "w", dx); o.y = side("y", "h", dy); for (const [f, fx, fy] of inside) { f.x = Math.round((fx + o.x - start.x) * 100) / 100; f.y = Math.round((fy + o.y - start.y) * 100) / 100; }
      } else if (list === "openings") Object.assign(o, this._onWall(start.x + dx, start.y + dy) || { x: snap(start.x + dx), y: snap(start.y + dy) });
      else { o.x = snap(start.x + dx); o.y = snap(start.y + dy); }
      this._svg();
    };
    const end = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); this._drag = false; if (moved) { this._past.push(before); this._save(); } this._render(); };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  }
  /* Colle un bord au bord voisin à moins de 25 cm : les murs communs se rejoignent tout seuls. */
  _stick(axis, v, skip) {
    const size = axis === "x" ? "w" : "h"; let best = v, gap = 0.25;
    this._config.rooms.forEach((r, i) => { if (i !== skip) for (const e of [r[axis], r[axis] + r[size]]) if (Math.abs(e - v) < gap) { gap = Math.abs(e - v); best = e; } });
    return best;
  }
  /* Une porte ou une fenêtre se pose sur le mur le plus proche. */
  _onWall(x, y) {
    let best = null, gap = 0.6;
    for (const r of this._config.rooms) {
      for (const at of [r.y, r.y + r.h]) if (x > r.x && x < r.x + r.w && Math.abs(y - at) < gap) { gap = Math.abs(y - at); best = { x: snap(x), y: at, dir: "h" }; }
      for (const at of [r.x, r.x + r.w]) if (y > r.y && y < r.y + r.h && Math.abs(x - at) < gap) { gap = Math.abs(x - at); best = { x: at, y: snap(y), dir: "v" }; }
    }
    return best;
  }

  _svg() {
    const p = normalize(this._config), b = bounds(p.rooms), m = 1, [list, n] = this._sel || [], is = (l, i) => (l === list && i === n ? " sel" : "");
    if (!this._drag || !this._box) this._box = [b.x - m, b.y - m, b.w + 2 * m, b.h + 2 * m];
    const [x0, y0, w, h] = this._box; let g = "";
    for (let x = Math.ceil(x0); x < x0 + w; x++) g += `<line class="grille" x1="${x}" x2="${x}" y1="${y0}" y2="${y0 + h}"/>`;
    for (let y = Math.ceil(y0); y < y0 + h; y++) g += `<line class="grille" y1="${y}" y2="${y}" x1="${x0}" x2="${x0 + w}"/>`;
    const m1 = (v) => v.toLocaleString(this._fr ? "en" : "fr", { maximumFractionDigits: 2 });
    p.rooms.forEach((r, i) => { const st = r.color ? ` style="fill:color-mix(in srgb,${esc(r.color)} 25%,var(--card-background-color,#fff))"` : ""; g += `<rect class="piece${r.outside ? " dehors" : ""}${r.floor === "gazon" ? " gazon" : ""}${is("rooms", i)}" data-o="rooms:${i}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"${st}/>`; });
    for (const s of walls(p.rooms, p.openings)) {
      if (s.kind !== "wall") continue;
      const at = s.dir === "h" ? `x1="${s.from}" x2="${s.to}" y1="${s.at}" y2="${s.at}"` : `x1="${s.at}" x2="${s.at}" y1="${s.from}" y2="${s.to}"`;
      g += `<line class="mur" ${at}/>`;
    }
    this._config.furniture.forEach((f, i) => {
      if (!CATALOG[f.type]) return;
      const [fw, fd] = itemSize(f), fc = f.type === "tapis" && hexColor(f.color), st = fc ? ` style="fill:${esc(fc)};fill-opacity:.55"` : "";
      const title = `<title>${esc(this.t(f.type))}</title>`;
      let shape = `<rect class="meuble${is("furniture", i)}" data-o="furniture:${i}" x="${-fw / 2}" y="${-fd / 2}" width="${fw}" height="${fd}" rx=".06"${st}>${title}</rect>`;
      let front = `<line class="avant" x1="${-fw / 5}" x2="${fw / 5}" y1="${fd / 2}" y2="${fd / 2}"/>`;
      if (f.type === "table_ronde") shape = `<ellipse class="meuble${is("furniture", i)}" data-o="furniture:${i}" cx="0" cy="0" rx="${fw / 2}" ry="${fd / 2}">${title}</ellipse>`;
      else if (f.type === "baignoire_angle") {
        const lw = fw * 0.16, ld = fd * 0.16, t = Math.min(0.1, fw * 0.1, fd * 0.1);
        shape = `<path class="meuble${is("furniture", i)}" data-o="furniture:${i}" d="M ${-fw / 2} ${-fd / 2} H ${fw / 2} V ${-fd / 2 + ld} A ${fw - lw} ${fd - ld} 0 0 1 ${-fw / 2 + lw} ${fd / 2} H ${-fw / 2} Z">${title}</path><path class="marche" fill="none" d="M ${-fw / 2 + t} ${-fd / 2 + t} H ${fw / 2 - t} V ${-fd / 2 + ld} A ${fw - lw - t} ${fd - ld - t} 0 0 1 ${-fw / 2 + lw} ${fd / 2 - t} H ${-fw / 2 + t} Z"/>`;
        front = "";
      } else if (f.type === "escalier") {
        let steps = "";
        for (let k = 1; k < 6; k++) { const y = -fd / 2 + (fd * k) / 6; steps += `<line class="marche" x1="${-fw / 2}" x2="${fw / 2}" y1="${y}" y2="${y}"/>`; }
        shape += steps;
      } else if (f.type === "escalier_l") {
        const sw = Math.min(Math.min(fw, fd) * 0.85, Math.max(0.3, +f.sw || Math.min(fw, fd) * 0.48));
        let steps = `<line class="marche" x1="${-fw / 2}" x2="${-fw / 2 + sw}" y1="${-fd / 2 + sw}" y2="${-fd / 2 + sw}"/><line class="marche" x1="${-fw / 2 + sw}" x2="${-fw / 2 + sw}" y1="${-fd / 2}" y2="${-fd / 2 + sw}"/>`;
        for (let k = 1; k < 5; k++) { const y = -fd / 2 + sw + ((fd - sw) * k) / 5; steps += `<line class="marche" x1="${-fw / 2}" x2="${-fw / 2 + sw}" y1="${y}" y2="${y}"/>`; }
        for (let k = 1; k < 4; k++) { const x = -fw / 2 + sw + ((fw - sw) * k) / 4; steps += `<line class="marche" x1="${x}" x2="${x}" y1="${-fd / 2}" y2="${-fd / 2 + sw}"/>`; }
        shape = `<path class="meuble${is("furniture", i)}" data-o="furniture:${i}" d="M ${-fw / 2} ${fd / 2} V ${-fd / 2} H ${fw / 2} V ${-fd / 2 + sw} H ${-fw / 2 + sw} V ${fd / 2} Z">${title}</path>${steps}`;
        front = `<line class="avant" x1="${-fw / 2 + sw * 0.2}" x2="${-fw / 2 + sw * 0.8}" y1="${fd / 2}" y2="${fd / 2}"/>`;
      } else if (f.type === "escalier_u") {
        const sw = Math.min(fw * 0.49, fd * 0.7, Math.max(0.3, +f.sw || Math.min(fw * 0.46, fd * 0.42))), ld = Math.min(sw, fd * 0.45);
        let steps = `<line class="marche" x1="${-fw / 2}" x2="${fw / 2}" y1="${-fd / 2 + ld}" y2="${-fd / 2 + ld}"/><line class="marche" x1="0" x2="0" y1="${-fd / 2}" y2="${-fd / 2 + ld}"/>`;
        if (fw - sw * 2 < 0.04) steps += `<line class="marche" x1="0" x2="0" y1="${-fd / 2 + ld}" y2="${fd / 2}"/>`;
        for (let k = 1; k < 5; k++) {
          const y = -fd / 2 + ld + ((fd - ld) * k) / 5;
          steps += `<line class="marche" x1="${-fw / 2}" x2="${-fw / 2 + sw}" y1="${y}" y2="${y}"/><line class="marche" x1="${fw / 2 - sw}" x2="${fw / 2}" y1="${y}" y2="${y}"/>`;
        }
        shape = `<path class="meuble${is("furniture", i)}" data-o="furniture:${i}" d="M ${-fw / 2} ${fd / 2} V ${-fd / 2} H ${fw / 2} V ${fd / 2} H ${fw / 2 - sw} V ${-fd / 2 + ld} H ${-fw / 2 + sw} V ${fd / 2} Z">${title}</path>${steps}`;
        front = `<line class="avant" x1="${-fw / 2 + sw * 0.2}" x2="${-fw / 2 + sw * 0.8}" y1="${fd / 2}" y2="${fd / 2}"/>`;
      }
      g += `<g transform="translate(${+f.x || 0} ${+f.y || 0}) rotate(${+f.r || 0})">${shape}${front}</g>`;
    });
    p.rooms.forEach((r) => { g += `<text x="${r.x + r.w / 2}" y="${r.y + 0.5}">${esc(r.name || "")}</text><text class="cote" x="${r.x + r.w / 2}" y="${r.y + 0.84}">${m1(r.w)} × ${m1(r.h)} m</text>`; });
    p.openings.forEach((o, i) => { const d = o.w / 2, at = o.dir === "h" ? `x1="${o.x - d}" x2="${o.x + d}" y1="${o.y}" y2="${o.y}"` : `x1="${o.x}" x2="${o.x}" y1="${o.y - d}" y2="${o.y + d}"`, cls = o.kind === "door" ? "porte" : o.kind === "open" ? "ouverture" : o.kind === "french_door" ? "porte-fenetre" : "fenetre"; g += `<line class="${cls}${is("openings", i)}" ${at}/><line class="prise" data-o="openings:${i}" ${at}/>`; });
    if (list === "rooms" && p.rooms[n]) { const r = p.rooms[n]; g += `<circle class="coin" data-o="rooms:${n}:c" cx="${r.x + r.w}" cy="${r.y + r.h}" r=".28"/>`; }
    if (list === "openings" && p.openings[n]) {
      const o = p.openings[n], d = o.w / 2, [x1, y1, x2, y2] = o.dir === "h" ? [o.x - d, o.y, o.x + d, o.y] : [o.x, o.y - d, o.x, o.y + d];
      g += `<circle class="coin-ouv" data-o="openings:${n}:a" cx="${x1}" cy="${y1}" r=".22"/><circle class="coin-ouv" data-o="openings:${n}:b" cx="${x2}" cy="${y2}" r=".22"/>`;
    }
    const svg = this.shadowRoot.querySelector("svg"); svg.setAttribute("viewBox", this._box.join(" ")); svg.innerHTML = g;
  }

  _schema() {
    const n = (name, min, max, step = 0.1) => ({ name, selector: { number: { min, max, step, mode: "box" } } }), pick = (name, values) => ({ name, selector: { select: { mode: "dropdown", options: values.map((v) => ({ value: v, label: this.t(v) })) } } });
    const list = this._sel?.[0], type = list === "furniture" && this._config.furniture[this._sel[1]]?.type;
    if (list === "rooms") return [{ name: "name", selector: { text: {} } }, { name: "area", selector: { area: {} } }, pick("floor", FLOORS), { name: "color", selector: { color_rgb: {} } }, { type: "grid", name: "", schema: [n("w", 0.5, 40), n("h", 0.5, 40)] }, { name: "lights", selector: { entity: { domain: "light", multiple: true } } }, { name: "temperature", selector: { entity: { domain: "sensor", device_class: "temperature" } } }, { name: "open_sides", selector: { select: { multiple: true, mode: "list", options: SIDES.map((s) => ({ value: s, label: this.t(`side_${s}`) })) } } }, { name: "outside", selector: { boolean: {} } }];
    if (list === "openings") return [n("w", 0.4, 40), { name: "dir", selector: { select: { options: [{ value: "h", label: "↔" }, { value: "v", label: "↕" }] } } }];
    if (type) return [
      { type: "grid", name: "", schema: [n("w", 0.15, 20, 0.05), n("d", 0.15, 20, 0.05)] },
      ...(type === "escalier_l" || type === "escalier_u" ? [n("sw", 0.3, 10, 0.05)] : []),
      ...(type === "tapis" ? [{ name: "color", selector: { color_rgb: {} } }] : []),
      { name: "entity", selector: { entity: { domain: { lampadaire: "light", suspension: "light", applique: "light", lampe_jardin: "light", tele: "media_player", clim: "climate" }[type] } } },
      n("r", 0, 345, 15),
    ];
    return [{ name: "title", selector: { text: {} } }, n("wall_height", 0.1, 2.6), n("north", 0, 359, 1), { name: "view", selector: { select: { options: [{ value: "biais", label: "3D" }, { value: "dessus", label: "2D" }] } } }, { name: "people", selector: { entity: { domain: "sensor", multiple: true } } }];
  }

  _actionsHtml(list, o) {
    const b = (a, label, cls = "", off = false) => `<button type="button" data-a="${a}" class="${cls}" ${off ? "disabled" : ""}>${esc(this.t(label))}</button>`;
    const hasSize = list === "furniture" && (o.w != null || o.d != null || o.sw != null);
    return `${list === "rooms" ? b("extend", "extend") : b("rotate", "rotate")}${hasSize ? b("reset_size", "resetSize") : ""}${o.color ? b("reset_color", "resetColor") : ""}${b("remove", "remove", "suppr")}`;
  }

  _render() {
    if (!this._config) return;
    const [list, n] = this._sel || [], o = list && this._config[list][n]; if (list && !o) this._sel = null;
    const b = (a, label, cls = "", off = false) => `<button type="button" data-a="${a}" class="${cls}" ${off ? "disabled" : ""}>${esc(this.t(label))}</button>`;
    const heading = !o ? this.t("general") : list === "rooms" ? o.name || this.t("room") : list === "openings" ? this.t(o.kind) : this.t(o.type);
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="ed${this._grand ? " grand" : ""}"><div class="barre">${b("room", "room")}${b("garden", "garden")}${b("door", "door")}${b("window", "window")}${b("french_door", "french_door")}${b("open", "open")}<select id="meuble" aria-label="${esc(this.t("choose"))}"><option value="">${esc(this.t("choose"))}</option>${Object.keys(CATALOG).map((k) => `<option value="${k}">${esc(this.t(k))}</option>`).join("")}</select>${b("undo", "undo", "", !this._past.length)}${b("expand", this._grand ? "collapse" : "expand")}${this._config.rooms.length ? "" : b("example", "example")}</div>
      <div class="zone-plan"><svg preserveAspectRatio="xMidYMid meet" role="img" aria-label="Plan"></svg></div><div class="panneau">${o ? `<div class="actions">${this._actionsHtml(list, o)}</div>` : `<p class="aide">${esc(this.t("help"))}</p>`}<h3>${esc(heading)}</h3><ha-form></ha-form></div></div>`;
    this._svg();
    const form = this.shadowRoot.querySelector("ha-form"), target = o || this._config;
    const toForm = (obj) => {
      const d = { ...obj, ...(list === "rooms" ? { lights: [].concat(obj.lights || []), open_sides: Array.isArray(obj.open_sides) ? obj.open_sides : [] } : {}) };
      if (list === "furniture" && CATALOG[obj.type]) {
        const [cw, cd] = CATALOG[obj.type];
        d.w = obj.w ?? cw; d.d = obj.d ?? cd;
        if (obj.type === "escalier_l" || obj.type === "escalier_u") d.sw = obj.sw ?? this._defaultSw(obj.type, d.w, d.d);
      }
      if (d.color) { const rgb = hexToRgb(d.color); if (rgb) d.color = rgb; else delete d.color; }
      return d;
    };
    form.hass = this._hass; form.data = o ? toForm(o) : { wall_height: 1.2, north: 0, view: "biais", ...target }; form.schema = this._schema(); form.computeLabel = (s) => this.t(s.name);
    form.addEventListener("value-changed", (e) => {
      e.stopPropagation(); this._remember();
      const current = o ? this._config[list][n] : this._config;
      const value = { ...e.detail.value };
      if (value.color != null) value.color = hexColor(value.color);
      for (const k of Object.keys(value)) if (value[k] === "" || value[k] == null || (Array.isArray(value[k]) && !value[k].length && (k === "people" || k === "lights" || k === "open_sides"))) delete value[k];
      if (list === "furniture" && current && CATALOG[current.type]) {
        const [cw, cd] = CATALOG[current.type];
        if (current.w == null && Math.abs(+value.w - cw) < 1e-4) delete value.w;
        if (current.d == null && Math.abs(+value.d - cd) < 1e-4) delete value.d;
        if ((current.type === "escalier_l" || current.type === "escalier_u") && current.sw == null && Math.abs(+value.sw - this._defaultSw(current.type, value.w ?? cw, value.d ?? cd)) < 1e-4) delete value.sw;
      }
      // Choisir la pièce Home Assistant remplit le nom, les lampes et la température si c'est encore vide.
      if (list === "rooms" && value.area && value.area !== current.area) this._fill(value);
      const prevArea = current?.area;
      const kept = o ? value : { ...value, rooms: this._config.rooms, openings: this._config.openings, furniture: this._config.furniture };
      if (o) this._config[list][n] = kept; else this._config = kept;
      this._save(); form.data = o ? toForm(kept) : kept;
      const act = this.shadowRoot.querySelector(".actions");
      if (act && o) act.innerHTML = this._actionsHtml(list, kept);
      if (list === "rooms" && value.area !== prevArea) this._render(); else this._svg();
    });
  }

  _fill(room) {
    const { areas, entities, devices, states } = this._hass, area = areas?.[room.area]; if (!area) return;
    if (!room.name || room.name === this.t("newRoom")) room.name = area.name;
    const here = Object.values(entities || {}).filter((e) => (e.area_id || devices?.[e.device_id]?.area_id) === room.area && !e.hidden && states[e.entity_id]);
    if (!room.lights?.length) { const l = here.filter((e) => e.entity_id.startsWith("light.") && !e.entity_category).map((e) => e.entity_id); if (l.length) room.lights = l; }
    if (!room.temperature) room.temperature = area.temperature_entity_id || here.find((e) => states[e.entity_id].attributes.device_class === "temperature" && !e.entity_category)?.entity_id; if (!room.temperature) delete room.temperature;
  }
}
