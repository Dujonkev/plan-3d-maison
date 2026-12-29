/* Plan 3D Maison : carte Lovelace (licence MIT). */
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { T, floor, furniture, person, wall } from "./scene.js";
import { EXAMPLE, LAMPS, bounds, normalize, roomAt, roomGroupKey, roomOf, spot, walls } from "./plan.js";

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const COLORS = ["#7a4fd6", "#d6447a", "#1f8f7a", "#d67a1f", "#2f74d0", "#8a8f1f"];
const BAD = new Set([undefined, "unknown", "unavailable", ""]);
const CSS = `:host{display:block}ha-card{overflow:hidden;position:relative;height:100%}.vue{position:relative;container-type:inline-size;width:100%;touch-action:none;outline-offset:-3px}canvas{display:block;width:100%!important;height:100%!important}
.titre{position:absolute;left:16px;top:14px;font-size:18px;font-weight:700;color:#fff;text-shadow:0 1px 6px #000a;pointer-events:none}
.nom{position:absolute;transform:translate(-50%,-50%);padding:5px 10px;border-radius:99px;font:600 13px/1.2 var(--ha-font-family-body,system-ui,sans-serif);color:#fff;background:rgba(18,22,34,.72);white-space:nowrap;border:0;cursor:pointer;display:flex;gap:6px;align-items:center}
.nom small{font-weight:500;opacity:.85;font-size:13px}.nom.on{background:rgba(255,205,110,.94);color:#2a1c00}.nom:focus-visible,.outil:focus-visible{outline:2px solid #fff;outline-offset:2px}
.outils{position:absolute;right:12px;top:12px;display:flex;gap:8px}.outil{width:44px;height:44px;border-radius:14px;border:0;background:rgba(18,22,34,.6);color:#fff;cursor:pointer;display:grid;place-items:center}
@container (max-width:460px){.nom{font-size:12px;padding:3px 8px}.nom small{font-size:12px}}.vide{padding:36px 20px;text-align:center;color:var(--secondary-text-color);line-height:1.5}`;

export class Plan3dMaison extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: "open" }); this._people = new Map(); this._labels = []; }
  static getConfigElement() { return document.createElement("plan-3d-maison-editor"); }
  static getStubConfig() { return { example: true }; }

  setConfig(config) {
    this._raw = config || {};
    this._plan = normalize(this._raw.example ? { ...EXAMPLE, ...this._raw } : this._raw);
    if (this.isConnected) this._build();
  }
  set hass(hass) { const first = !this._hass; this._hass = hass; if (first && this.isConnected && !this._scene) this._build(); else this._sync(); }
  getCardSize() { return 8; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }
  connectedCallback() { if (this._plan) this._build(); }
  disconnectedCallback() { this._drop(); }

  _drop() {
    cancelAnimationFrame(this._frame); this._frame = 0; this._ro?.disconnect(); this._controls?.dispose();
    this._scene?.traverse((o) => {
      if (typeof o.geometry?.dispose === "function") o.geometry.dispose();
      if (o.isSprite && o.material) {
        if (typeof o.material.map?.dispose === "function") o.material.map.dispose();
        if (typeof o.material.dispose === "function") o.material.dispose();
      }
    });
    this._renderer?.dispose(); this._renderer?.forceContextLoss?.(); this._renderer = this._scene = null; this._people.clear();
  }

  _build() {
    const view = this._controls && { p: this._camera.position.clone(), t: this._controls.target.clone() };
    this._drop();
    const { rooms, openings, wall: height, title } = this._plan, fr = (this._hass?.language || "fr").startsWith("fr");
    if (!rooms.length) { this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card><div class="vide">${fr ? "Aucune pièce pour l'instant. Modifie la carte et dessine ton logement." : "No room yet. Edit the card and draw your home."}</div></ha-card>`; return; }
    this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card><div class="vue" style="aspect-ratio:${esc(this._raw.aspect_ratio || "4/3")}"></div>${title ? `<div class="titre">${esc(title)}</div>` : ""}
      <div class="outils"><button class="outil" data-v="dessus" aria-label="${fr ? "Vue de dessus" : "Top view"}"><ha-icon icon="mdi:floor-plan"></ha-icon></button><button class="outil" data-v="biais" aria-label="${fr ? "Vue en perspective" : "3D view"}"><ha-icon icon="mdi:cube-outline"></ha-icon></button></div></ha-card>`;
    const host = (this._host = this.shadowRoot.querySelector(".vue"));
    let r;
    try { r = this._renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "low-power" }); } catch { host.outerHTML = `<div class="vide">${fr ? "Cet écran ne sait pas afficher la 3D (WebGL)." : "This device cannot display 3D (WebGL)."}</div>`; return; }
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping;
    host.append(r.domElement);
    const scene = (this._scene = new T.Scene()), b = (this._b = bounds(rooms)), size = Math.max(b.w, b.h, 4);
    this._camera = new T.PerspectiveCamera(38, 4 / 3, 0.1, 200);
    const c = (this._controls = new OrbitControls(this._camera, r.domElement)); c.enablePan = true; c.maxPolarAngle = 1.35; c.minDistance = 2; c.maxDistance = size * 4; c.addEventListener("change", () => this._draw());
    this._sky = new T.HemisphereLight("#dfeaff", "#8a7a6a", 1); this._sun = new T.DirectionalLight("#fff", 2); this._sun.castShadow = true;
    const s = this._sun.shadow; s.mapSize.set(1024, 1024); s.camera.left = s.camera.bottom = -size; s.camera.right = s.camera.top = size; s.camera.far = size * 5; s.bias = -0.0008; s.normalBias = 0.03;
    this._sun.target.position.set(b.x + b.w / 2, 0, b.y + b.h / 2); scene.add(this._sky, this._sun, this._sun.target);
    const ground = new T.Mesh(new T.CircleGeometry(size * 3, 48), new T.MeshStandardMaterial({ color: "#6f7a86", roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.set(b.x + b.w / 2, -0.02, b.y + b.h / 2); ground.receiveShadow = true; scene.add(ground); this._ground = ground;

    this._floors = rooms.map((room) => { const o = floor(room); scene.add(o); return o; });
    for (const w of walls(rooms, openings)) scene.add(wall(w, height));
    this._items = this._plan.furniture.map((f) => { const o = furniture(f); o.traverse((m) => { m.userData.item = f; }); scene.add(o); return { f, o }; });
    // Une lampe par pièce éclairée, au plus huit : au-delà, une tablette rame.
    this._bulbs = rooms.slice(0, 8).map((room) => { const l = new T.PointLight("#ffd9a0", 0, Math.max(room.w, room.h) * 1.6, 1.6); l.position.set(room.x + room.w / 2, 1.9, room.y + room.h / 2); scene.add(l); return l; });
    const mainByGroup = new Map();
    rooms.forEach((room, i) => { const k = roomGroupKey(room); if (!k) return; const prev = mainByGroup.get(k); if (prev == null || room.w * room.h > rooms[prev].w * rooms[prev].h) mainByGroup.set(k, i); });
    this._labels = rooms.map((room, i) => {
      const k = roomGroupKey(room), show = !k || mainByGroup.get(k) === i;
      const el = document.createElement("button"); el.className = "nom";
      let clickTimer = 0;
      el.onclick = () => { clearTimeout(clickTimer); clickTimer = setTimeout(() => { clickTimer = 0; this._tapRoom(i); }, 240); };
      el.ondblclick = (ev) => { ev.preventDefault(); clearTimeout(clickTimer); clickTimer = 0; this._moreRoom(i); };
      if (!show) el.hidden = true; host.append(el);
      return { el, show, at: new T.Vector3(room.x + room.w / 2, 0.1, room.y + room.h * 0.86) };
    });
    this.shadowRoot.querySelectorAll(".outil").forEach((el) => { el.onclick = () => this._look(el.dataset.v); });
    let down, tapTimer = 0;
    r.domElement.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
    r.domElement.addEventListener("pointerup", (e) => {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7) {
        clearTimeout(tapTimer);
        tapTimer = setTimeout(() => { tapTimer = 0; this._tap(e, false); }, 240);
      }
    });
    r.domElement.addEventListener("dblclick", (e) => {
      e.preventDefault();
      clearTimeout(tapTimer); tapTimer = 0;
      this._tap(e, true);
    });
    this._ro = new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; r.setSize(w, h, false); this._camera.aspect = w / h; this._camera.updateProjectionMatrix(); if (!this._placed) { this._placed = true; this._look(this._raw.view || "biais"); } this._draw(); });
    if (view) { this._camera.position.copy(view.p); c.target.copy(view.t); c.update(); } else this._placed = false;
    this._ro.observe(host); this._sync();
  }

  _look(kind) {
    const b = this._b, x = b.x + b.w / 2, z = b.y + b.h / 2, fov = (this._camera.fov * Math.PI) / 360, top = kind === "dessus";
    const need = Math.max((top ? b.h : b.h * 0.95 + 1) / 2, (b.w * (top ? 1 : 1.12)) / 2 / this._camera.aspect) / Math.tan(fov) * 1.1 + 1;
    this._controls.target.set(x, 0, z); this._camera.position.set(x + (top ? 0 : need * 0.22), top ? need : need * 0.78, z + (top ? 0.01 : need * 0.62)); this._controls.update(); this._draw();
  }

  _state(id) { return id ? this._hass?.states[id] : undefined; }
  _lit(room) { const on = room.lights.map((id) => this._state(id)).filter((s) => s?.state === "on"); return on.length ? on : null; }
  _tint(s) { const c = s?.attributes.rgb_color; return new T.Color(Array.isArray(c) ? `rgb(${c.join(",")})` : "#ffd9a0"); }

  _sync() {
    if (!this._scene || !this._hass) return;
    const sun = this._state("sun.sun"), up = sun ? +sun.attributes.elevation : 40, day = Math.min(1, Math.max(0, (up + 4) / 14)), az = ((+sun?.attributes.azimuth || 180) * Math.PI) / 180, size = Math.max(this._b.w, this._b.h, 4), mid = this._sun.target.position;
    const north = ((this._raw.north || 0) * Math.PI) / 180, height = Math.max(0.35, (up * Math.PI) / 180);
    this._sun.position.set(mid.x + Math.sin(az + north) * Math.cos(height) * size * 2, Math.sin(height) * size * 2 + 1, mid.z - Math.cos(az + north) * Math.cos(height) * size * 2);
    this._sun.intensity = 0.7 + 1.9 * day; this._sun.color.set(day < 0.15 ? "#8fa6e0" : up < 12 ? "#ffc48a" : "#fff4e2"); this._sky.intensity = 0.95 + 0.6 * day;
    this._scene.background = new T.Color("#2c3758").lerp(new T.Color("#a9c4dc"), day); this._ground.material.color.set("#4a5674").lerp(new T.Color("#8d9a92"), day);

    this._plan.rooms.forEach((room, i) => {
      const on = this._lit(room), bulb = this._bulbs[i], tint = on && this._tint(on[0]);
      if (bulb) { bulb.intensity = on ? 9 * Math.max(...on.map((s) => (s.attributes.brightness ?? 255) / 255)) : 0; if (on) bulb.color.copy(tint); }
      this._floors[i].material.emissive.copy(on ? tint : new T.Color(0)).multiplyScalar(on ? 0.07 : 1);
      const temp = this._state(room.temperature), { el, show } = this._labels[i], value = temp && !BAD.has(temp.state) ? `${(+temp.state).toLocaleString(this._hass.language, { maximumFractionDigits: 1 })} ${temp.attributes.unit_of_measurement || "°C"}` : "";
      const html = `${esc(room.name || "")}${value ? `<small>${esc(value)}</small>` : ""}`; if (el._html !== html) el.innerHTML = el._html = html;
      el.classList.toggle("on", !!on); el.style.display = show && (room.name || value) ? "" : "none"; if (room.lights.length) el.setAttribute("aria-pressed", String(!!on));
    });
    for (const { f, o } of this._items) {
      const s = this._state(f.entity), on = s && !["off", "unavailable", "unknown", "standby", "idle"].includes(s.state);
      const lamp = LAMPS.includes(f.type) && (f.entity ? s?.state === "on" : !!this._lit(this._plan.rooms[roomAt(this._plan.rooms, f.x, f.y)] || { lights: [] }));
      const set = (name, color, power) => { const m = o.getObjectByName(name)?.material; if (m) { m.emissive.set(color); m.emissiveIntensity = power; } };
      set("ampoule", lamp ? this._tint(s) : "#000", lamp ? 1.6 : 0); set("ecran", on ? "#5b9dff" : "#000", on ? 0.9 : 0); set("voyant", on ? "#35d0ff" : "#000", on ? 2 : 0);
    }
    this._syncPeople(); this._draw();
  }

  /* Personnes : celles de la configuration, sinon tous les capteurs « Pièce » de Qui est où. */
  _syncPeople() {
    const ids = this._plan.people || Object.values(this._hass.entities || {}).filter((e) => e.platform === "qui_est_ou" && e.translation_key === "room").map((e) => e.entity_id);
    const { rooms } = this._plan, taken = new Map();
    ids.forEach((id, n) => {
      const s = this._state(id), i = roomOf(rooms, s), who = this._state(s?.attributes.person);
      let p = this._people.get(id);
      if (i < 0) { if (p) p.o.visible = false; return; }
      if (!p) {
        const name = who?.attributes.friendly_name || s.attributes.friendly_name || id, pic = who?.attributes.entity_picture;
        p = { o: person(name, COLORS[n % COLORS.length], pic && /^\/(?!\/)/.test(pic) ? pic : null, () => this._draw()), room: -1 }; p.o.traverse((m) => { m.userData.entity = id; }); this._scene.add(p.o); this._people.set(id, p);
      }
      const used = taken.get(i) || []; taken.set(i, used);
      const [x, z] = spot(rooms[i], this._plan.furniture, used); used.push([x, z]);
      if (!p.o.visible || p.room < 0) p.o.position.set(x, 0.02, z);
      p.o.visible = true; p.room = i; p.goal = new T.Vector3(x, 0.02, z);
    });
    for (const [id, p] of this._people) if (!ids.includes(id)) p.o.visible = false;
  }

  _tap(e, openProps = false) {
    const rect = this._renderer.domElement.getBoundingClientRect(), ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2), this._camera);
    for (const { object, point } of ray.intersectObjects(this._scene.children, true)) {
      if (!object.visible || object === this._ground) continue;
      if (object.userData.entity) return this._more(object.userData.entity);
      const f = object.userData.item;
      if (f?.entity) return openProps || !LAMPS.includes(f.type) ? this._more(f.entity) : this._toggle([f.entity]);
      const i = roomAt(this._plan.rooms, point.x, point.z);
      if (this._floors.includes(object) && i >= 0) return openProps ? this._moreRoom(i) : this._tapRoom(i);
      if (this._floors.includes(object)) return;
    }
  }
  _tapRoom(i) { const room = this._plan.rooms[i]; if (room.lights.length) this._toggle(room.lights); else if (room.temperature) this._more(room.temperature); }
  _moreRoom(i) { const room = this._plan.rooms[i]; if (room.lights.length) this._more(room.lights[0]); else if (room.temperature) this._more(room.temperature); }
  _toggle(ids) { const on = ids.some((id) => this._state(id)?.state === "on"); this._hass.callService("light", on ? "turn_off" : "turn_on", {}, { entity_id: ids }).catch(() => {}); }
  _more(entityId) { this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId } })); }

  /* Dessin à la demande : rien ne tourne quand rien ne change. */
  _draw() { if (!this._frame && this._renderer) this._frame = requestAnimationFrame(() => { this._frame = 0; this._render(); }); }
  _render() {
    if (!this._renderer) return;
    const still = matchMedia("(prefers-reduced-motion:reduce)").matches; let moving = false;
    for (const p of this._people.values()) if (p.o.visible && p.goal) {
      const left = p.o.position.distanceTo(p.goal);
      if (left > 0.02 && !still) { const step = Math.min(left, Math.max(0.02, left * 0.09)); p.o.position.lerp(p.goal, step / left); p.o.position.y = 0.02; moving = true; } else p.o.position.copy(p.goal);
    }
    this._renderer.render(this._scene, this._camera);
    const w = this._host.clientWidth, h = this._host.clientHeight, v = new T.Vector3();
    for (const { el, at } of this._labels) { v.copy(at).project(this._camera); el.style.left = `${((v.x + 1) / 2) * w}px`; el.style.top = `${((1 - v.y) / 2) * h}px`; el.style.visibility = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 ? "" : "hidden"; }
    if (moving) this._draw();
  }
}


