import test from "node:test";
import assert from "node:assert/strict";
import { CATALOG, EXAMPLE, bounds, footprint, normalize, roomAt, roomOf, spot, walls } from "../src/plan.js";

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
