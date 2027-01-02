import assert from "node:assert/strict";
import test from "node:test";
import { pistas, sabidas } from "../src/interfaz/pistas.js";

const VACIAS = { latigazo: 0, mantener: 0, quitate: 0, orilla: 0, bolita: 0 };
const pon = (sabe = { ...VACIAS }) => {
  const dichas = [];
  const guardadas = [];
  const p = pistas(sabe, {
    dice: (t) => dichas.push(t),
    guarda: (s) => guardadas.push({ ...s }),
  });
  return { p, dichas, guardadas };
};

test("una pista a la vez, se quita sola y descansa antes de la otra", () => {
  const { p, dichas } = pon();
  p.toca("latigazo");
  p.toca("latigazo");
  assert.equal(dichas.length, 1);
  p.avanza(3);
  assert.equal(dichas.at(-1), "");
  p.toca("latigazo");
  assert.equal(dichas.length, 2, "todavía descansa");
  p.avanza(5);
  p.toca("latigazo");
  assert.equal(dichas.length, 3);
});
test("mantener urge: no espera a la otra", () => {
  const { p, dichas } = pon();
  p.toca("latigazo");
  p.toca("mantener");
  assert.match(dichas.at(-1), /Mantén/);
});
test("a las dos veces que sale, se deja de enseñar, y se guarda", () => {
  const { p, dichas, guardadas } = pon();
  p.salio("mantener");
  p.salio("mantener");
  p.salio("mantener");
  assert.deepEqual(guardadas.at(-1), { ...VACIAS, mantener: 2 });
  assert.equal(guardadas.length, 2);
  p.toca("mantener");
  assert.deepEqual(dichas, []);
  // La otra sigue por su cuenta.
  p.toca("latigazo");
  assert.equal(dichas.length, 1);
});
test("lo guardado que no se entiende empieza en cero", () => {
  for (const t of [null, "", "{", "null", '{"latigazo":"x","mantener":-3}'])
    assert.deepEqual(sabidas(t), VACIAS);
  assert.deepEqual(sabidas('{"latigazo":2}'), { ...VACIAS, latigazo: 2 });
});
