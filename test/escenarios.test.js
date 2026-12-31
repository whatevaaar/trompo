import assert from "node:assert/strict";
import test from "node:test";
import { escenario } from "../src/dibujo/escenarios.js";

test("El Patio sigue siendo el piso por defecto, incluso con enlaces viejos", () => {
  for (const id of [null, "", "patio", "otro", "constructor"])
    assert.equal(escenario(id), undefined);
});

test("Cada escenario tiene superficie, dibujo y colores de bordo propios", () => {
  const ids = ["carpinteria", "cancha", "azotea"];
  const lugares = ids.map(escenario);
  for (const lugar of lugares) {
    assert.match(lugar.base, /^#[0-9a-f]{6}$/i);
    assert.equal(typeof lugar.pinta, "function");
    assert.ok(lugar.borde.length > 0);
  }
  for (const campo of ["base", "pinta", "borde"]) {
    const firmas = lugares.map((l) =>
      campo === "borde" ? l.borde.join() : l[campo],
    );
    assert.equal(new Set(firmas).size, ids.length);
  }
});
