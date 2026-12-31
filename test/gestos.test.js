import assert from "node:assert/strict";
import test from "node:test";
import { brazo, impulso, firme } from "../src/dibujo/rivales/gestos.js";
import { MADERA } from "../src/piezas/tintas.js";
test("hay anticipación, desfase de manos y regreso sin salto", () => {
  assert.equal(impulso(0, 0), 0);
  assert.ok(impulso(0.12, 0) < 0);
  assert.ok(impulso(0.42, 0) > impulso(0.42, 1));
  for (const i of [0, 1]) {
    assert.equal(impulso(0.75, i), 1);
    assert.equal(impulso(2, i), 0);
  }
});
test("cada muñeca acompaña el antebrazo y el resultado cambia su gesto", () => {
  for (const i of [0, 1]) {
    const { grupo, mueve } = brazo(MADERA.honda, i, firme);
    const mano = grupo.children.at(-1);
    mueve(1, 0.7, 1);
    const a = grupo.rotation.y,
      b = mano.rotation.x;
    mueve(1, 0.7, 2);
    assert.notEqual(grupo.rotation.y, a);
    assert.notEqual(mano.rotation.x, b);
  }
});
