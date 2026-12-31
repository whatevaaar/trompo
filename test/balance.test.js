// Que la compuerta esté completa; correrla es `npm run balance` (ADR 0009).
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { BLOQUES, CONTROLES } from "../tools/balance.js";

const MARGEN = 2.33;

test("cada bloque está en una parte del CI, y solo en una", () => {
  const partes = JSON.parse(fs.readFileSync("tools/ci-partes.json", "utf8"));
  assert.deepEqual(
    [...Object.values(partes.balance).flat(), "campo"].sort(),
    Object.keys(BLOQUES).sort(),
  );
  const n = Object.keys(partes.campo).length;
  for (const [k, v] of Object.entries(partes.campo))
    assert.deepEqual(v, [`${k}/${n}`]);
  assert.deepEqual(Object.keys(CONTROLES).sort(), Object.keys(BLOQUES).sort());
});
test("cada control tiene margen, o dice por qué está en el filo", () => {
  for (const [id, grupo] of Object.entries(CONTROLES))
    for (const [k, c] of Object.entries(grupo)) {
      const abajo = c.min > 0 ? c.hoy - c.min : Infinity;
      const arriba = c.unidad || c.max < 1 ? c.max - c.hoy : Infinity;
      const holgado = Math.min(abajo, arriba) >= MARGEN * c.error;
      assert.notEqual(holgado, !!c.filo, `${id}/${k}`);
    }
});
