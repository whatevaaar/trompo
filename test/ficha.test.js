import assert from "node:assert/strict";
import test from "node:test";
import { escribe, lee, limpia } from "../src/piezas/ficha.js";

const F = {
  semilla: 7,
  nombre: "Doña Mari",
  elige: { punta: "clavo", cuerpo: "alto", cabeza: "domo", mano: "zurda" },
};

test("la ficha vuelve igual a como se guardó", () => {
  assert.deepEqual(lee(escribe(F)), F);
});
test("lo que no se entiende no rompe nada", () => {
  for (const t of [null, "", "{", "null", "[]", '{"v":9}', '{"v":1}'])
    assert.equal(lee(t), null, String(t));
});
test("una pieza que ya no existe se quita y lo demás se queda", () => {
  const vieja = { ...F, elige: { ...F.elige, punta: "laser", cuerpo: 3 } };
  assert.deepEqual(lee(escribe(vieja)).elige, {
    cabeza: "domo",
    mano: "zurda",
  });
});
test("el nombre queda en letras que se pueden rotular y cabe", () => {
  assert.equal(limpia("  El   Ñoño 🌀 "), "El Ñoño");
  assert.equal(limpia("N\u0303ero"), "Ñero");
  assert.equal(limpia("Supercalifragilístico"), "Supercalifra");
  assert.equal(limpia("<b>"), "b");
  assert.equal(limpia("🌀"), "");
});
