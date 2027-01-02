import test from "node:test";
import assert from "node:assert/strict";
import { CATALOG, EXAMPLE, SEATS, bounds, footprint, hexColor, itemSize, normalize, roomAt, roomOf, spot, walls } from "../src/plan.js";
import { furniture as buildFurniture } from "../src/scene.js";

const A = { name: "Salon", x: 0, y: 0, w: 4, h: 3 }, B = { name: "Cuisine", x: 4, y: 0, w: 2, h: 3 };

test("un mur commun n'est construit qu'une fois", () => {
  const w = walls([A, B], []);
  assert.equal(w.filter((s) => s.dir === "v" && s.at === 4).length, 1);
  assert.deepEqual(w.find((s) => s.dir === "h" && s.at === 0), { dir: "h", at: 0, from: 0, to: 6, kind: "wall" });
});
test("une porte perce le mur, une fenêtre garde l'allège", () => {
  const w = walls([A, B], normalize({ openings: [{ kind: "door", x: 4, y: 1.5, w: 1, dir: "v" }, { kind: "window", x: 2, y: 0, w: 1, dir: "h" }] }).openings);
  assert.deepEqual(w.filter((s) => s.at === 4 && s.dir === "v").map((s) => [s.from, s.to]), [[0, 1], [2, 3]]);
  assert.equal(w.filter((s) => s.kind === "window").length, 1);
});
test("une terrasse n'a pas de murs", () => assert.equal(walls([{ ...A, outside: true }], []).length, 0));
test("une configuration cassée ne plante pas", () => {
  const c = normalize({ rooms: [null, { x: "abc", w: -2 }], furniture: [{ type: "licorne" }], openings: "non", wall_height: 99 });
  assert.equal(c.rooms.length, 1); assert.equal(c.rooms[0].w, 0.5); assert.equal(c.furniture.length, 0); assert.equal(c.wall, 2.6);
});
test("les limites englobent tout", () => assert.deepEqual(bounds([A, B]), { x: 0, y: 0, w: 6, h: 3 }));
test("on retrouve la pièce par la zone, sinon par le nom sans accents", () => {
  const rooms = [{ name: "Entrée", area: "entree_couloir" }, { name: "Salle de bain" }];
  assert.equal(roomOf(rooms, { state: "x", attributes: { area_id: "entree_couloir" } }), 0);
  assert.equal(roomOf(rooms, { state: "salle de bain", attributes: {} }), 1);
  assert.equal(roomOf(rooms, { state: "not_home", attributes: {} }), -1);
});
test("une personne n'est posée ni dans un meuble ni sur une autre", () => {
  const { rooms, furniture } = normalize(EXAMPLE);
  for (const room of rooms) {
    const taken = [spot(room, furniture)];
    taken.push(spot(room, furniture, taken));
    for (const [x, y] of taken) {
      assert.equal(roomAt([room], x, y), 0);
      for (const f of furniture.filter((f) => f.type !== "tapis" && roomAt([room], f.x, f.y) === 0)) {
        const [w, d] = footprint(f);
        assert.ok(Math.abs(x - f.x) > w / 2 || Math.abs(y - f.y) > d / 2, `${room.name} : dans ${f.type}`);
      }
    }
    assert.ok(Math.hypot(taken[0][0] - taken[1][0], taken[0][1] - taken[1][1]) > 0.3, room.name);
  }
});
test("tous les meubles de l'exemple existent et tiennent dans une pièce", () => {
  for (const f of EXAMPLE.furniture) { assert.ok(CATALOG[f.type]); assert.ok(roomAt(EXAMPLE.rooms, f.x, f.y) >= 0, f.type); }
});
test("deux blocs d'une même pièce en L n'ont pas de mur intérieur commun", () => {
  const L1 = { name: "Salon", x: 0, y: 0, w: 4, h: 3 }, L2 = { name: "Salon", x: 4, y: 0, w: 2, h: 2 };
  const w = walls([L1, L2], []);
  assert.deepEqual(w.filter((s) => s.dir === "v" && s.at === 4).map((s) => [s.from, s.to]), [[2, 3]]);
});
test("une porte-fenêtre est conservée et les nouveaux meubles sont au catalogue", () => {
  const w = walls([A], normalize({ openings: [{ kind: "french_door", x: 2, y: 0, w: 1.4, dir: "h" }] }).openings);
  assert.equal(w.filter((s) => s.kind === "french_door").length, 1);
  for (const t of ["bibliotheque", "commode", "vitrine", "cheminee", "applique", "lit_90", "plan_travail"]) assert.ok(CATALOG[t], t);
});
test("le lit en 90 et le plan de travail sans évier ont les bonnes dimensions et coexistent avec les anciens", () => {
  assert.deepEqual(CATALOG.lit, [1.6, 2, 0.5]);
  assert.deepEqual(CATALOG.lit_90, [0.9, 2, 0.5]);
  assert.ok(SEATS.includes("lit_90"));
  assert.deepEqual(CATALOG.cuisine, [2, 0.6, 0.9]);
  assert.deepEqual(CATALOG.plan_travail, [1.2, 0.6, 0.9]);
  const c = normalize({ furniture: [{ type: "lit", x: 1, y: 1 }, { type: "lit_90", x: 2, y: 1 }, { type: "cuisine", x: 1, y: 2 }, { type: "plan_travail", x: 3, y: 2 }] });
  assert.equal(c.furniture.length, 4);
});
test("les couleurs des tapis et des sols sont normalisées et rétrocompatibles", () => {
  assert.equal(hexColor("#ABC"), "#aabbcc");
  assert.equal(hexColor("#3F7fa8"), "#3f7fa8");
  assert.equal(hexColor([255, 128, 0]), "#ff8000");
  assert.equal(hexColor([300, -10, 16]), "#ff0010");
  assert.equal(hexColor("pas-une-couleur"), undefined);
  assert.equal(hexColor(null), undefined);
  const c = normalize({
    rooms: [
      { name: "Salon", x: 0, y: 0, w: 4, h: 3, floor: "moquette", color: [180, 195, 210] },
      { name: "Cuisine", x: 4, y: 0, w: 3, h: 3, floor: "carrelage", color: "#E5D8C5" },
      { name: "Couloir", x: 0, y: 3, w: 4, h: 1.5, floor: "parquet", color: "invalide" },
      { name: "Chambre", x: 4, y: 3, w: 3, h: 3, floor: "parquet" },
    ],
    furniture: [
      { type: "tapis", x: 2, y: 1.5, r: 0, color: "#c4573f" },
      { type: "tapis", x: 5, y: 4.5, r: 0, color: [63, 127, 168] },
      { type: "tapis", x: 1, y: 1, r: 0 },
    ],
  });
  assert.equal(c.rooms[0].color, "#b4c3d2");
  assert.equal(c.rooms[1].color, "#e5d8c5");
  assert.equal(c.rooms[2].color, undefined);
  assert.equal(c.rooms[3].color, undefined);
  assert.equal(c.furniture[0].color, "#c4573f");
  assert.equal(c.furniture[1].color, "#3f7fa8");
  assert.equal(c.furniture[2].color, undefined);
});
test("tous les meubles acceptent une largeur et longueur sur mesure et se construisent en 3D", () => {
  assert.deepEqual(CATALOG.escalier_u, [1.9, 2.2, 2.4]);
  assert.deepEqual(CATALOG.baignoire_angle, [1.4, 1.4, 0.58]);
  for (const type of Object.keys(CATALOG)) {
    const defObj = buildFurniture({ type, x: 1, y: 1, r: 0 });
    assert.ok(defObj.children.length > 0, `${type} par défaut`);
    const custom = normalize({ furniture: [{ type, x: 2, y: 3, r: 90, w: 1.5, d: 2.4, sw: 0.65 }] }).furniture[0];
    assert.deepEqual(itemSize(custom).slice(0, 2), [1.5, 2.4]);
    assert.deepEqual(footprint(custom).map((v) => Math.round(v * 100) / 100), [2.4, 1.5]);
    const smallObj = buildFurniture({ type, x: 0, y: 0, r: 0, w: 0.35, d: 0.45, sw: 0.3 });
    assert.ok(smallObj.children.length > 0, `${type} réduit`);
    const bigObj = buildFurniture(custom);
    assert.ok(bigObj.children.length > 0, `${type} agrandi`);
  }
});
test("on peut retirer un pan de mur entier ou partiel, y compris sur une pièce en L", () => {
  // Pièce en L : retirer le retour du bloc L1 (« e ») supprime le pan de mur [2, 3] sans refermer la jonction [0, 2].
  const L1 = { name: "Salon", x: 0, y: 0, w: 4, h: 3, open_sides: ["e"] }, L2 = { name: "Salon", x: 4, y: 0, w: 2, h: 2 };
  const wL = walls([L1, L2], []);
  assert.equal(wL.filter((s) => s.dir === "v" && s.at === 4).length, 0);
  // Retirer un mur entre deux pièces différentes ouvre bien la cloison commune.
  const openKitchen = walls([A, { ...B, open_sides: ["w"] }], []);
  assert.equal(openKitchen.filter((s) => s.dir === "v" && s.at === 4).length, 0);
  // Une ouverture partielle (« open ») retire uniquement la portion voulue.
  const partial = normalize({ rooms: [A], openings: [{ kind: "open", x: 2, y: 0, w: 2.4, dir: "h" }] });
  const wP = walls(partial.rooms, partial.openings);
  assert.deepEqual(wP.filter((s) => s.dir === "h" && s.at === 0).map((s) => [Math.round(s.from * 10) / 10, Math.round(s.to * 10) / 10]), [[0, 0.8], [3.2, 4]]);
});
