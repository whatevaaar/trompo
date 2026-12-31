import test from "node:test";
import assert from "node:assert/strict";
import { acomodo, cambia, HUECO } from "../src/interfaz/acomodo.js";
import { comoSeLeen } from "../src/interfaz/opciones.js";
import { centro, lugarDe, MEDIO } from "../src/dibujo/estuche.js";
import { armados } from "../src/piezas/catalogo.js";

test("Tesoros conserva huecos y ejemplares al reabrir", () => {
  const a = acomodo(null);
  assert.equal(a.length, 12);
  assert.equal(a.filter((id) => id === -1).length, 4);
  [a[0], a[2]] = [a[2], a[0]];
  assert.deepEqual(acomodo(JSON.stringify(a)), a);
});
test("Un acomodo corrupto no duplica ni borra el trompo propio", () => {
  const a = acomodo(null);
  for (const raw of [
    "{",
    "null",
    "[]",
    JSON.stringify(a.with(0, 1)),
    JSON.stringify(a.with(0, "0")),
    JSON.stringify([...a, HUECO]),
    JSON.stringify(a.slice(1)),
  ])
    assert.deepEqual(acomodo(raw), a);
});
test("acomodar cambia dos lugares y no toca el acomodo anterior", () => {
  const a = acomodo(null);
  const b = cambia(a, 0, 1);
  assert.deepEqual(b.slice(0, 2), [1, 0]);
  assert.deepEqual(b.slice(2), a.slice(2));
  assert.deepEqual(a, acomodo(null));
  // Lo que sale de acomodar siempre se puede volver a leer.
  assert.deepEqual(acomodo(JSON.stringify(b)), b);
  assert.deepEqual(cambia(a, 4, 4), a);
});
test("las piezas de cada armado se leen como en el taller", () => {
  for (const a of armados())
    assert.equal(comoSeLeen(a).split(" · ").length, 3, comoSeLeen(a));
  assert.equal(
    comoSeLeen({ punta: "chata", cuerpo: "panzon", cabeza: "plana" }),
    "chata · panzón · plana",
  );
});
test("cada lugar de la caja se encuentra por su centro y sus orillas", () => {
  for (let i = 0; i < 12; i++) {
    const { x, z } = centro(i);
    for (const k of [-0.95, 0, 0.95])
      assert.equal(lugarDe(x + k * MEDIO.x, z + k * MEDIO.z), i);
  }
  for (const [x, z] of [
    [30, 0],
    [-30, 0],
    [0, 30],
    [0, -30],
  ])
    assert.equal(lugarDe(x, z), -1, "fuera de la caja no hay lugar");
});
