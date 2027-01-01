import assert from "node:assert/strict";
import test from "node:test";
import { ACABADOS } from "../src/dibujo/escenarios.js";
import { dondeQuedo } from "../src/interfaz/donde.js";
import { GRUPOS } from "../src/interfaz/opciones.js";
import { BORDO } from "../src/fisica/mundo.js";
import { ESCENARIOS } from "../src/piezas/escenarios.js";
import { lee, escribe } from "../src/piezas/ficha.js";

const IDS = Object.keys(ESCENARIOS);

test("sin escoger nada, o con un lugar que no existe, se juega en el patio", () => {
  for (const busca of ["", "?escenario=", "?escenario=otro"])
    assert.equal(dondeQuedo(null, busca), "patio");
  for (const lugar of ["constructor", "luna", undefined])
    assert.equal(dondeQuedo({ elige: { lugar } }, ""), "patio");
});
test("se queda lo último que escogiste; el enlace manda si existe", () => {
  const ficha = lee(
    escribe({ semilla: 7, nombre: "", elige: { lugar: "azotea" } }),
  );
  assert.equal(dondeQuedo(ficha, ""), "azotea");
  assert.equal(dondeQuedo(ficha, "?escenario=cancha"), "cancha");
  assert.equal(dondeQuedo(ficha, "?escenario=luna"), "azotea");
});
test("del enlace solo sale un lugar de la lista, nunca lo que traía escrito", () => {
  for (const id of IDS) assert.equal(dondeQuedo(null, `?escenario=${id}`), id);
  for (const pide of [
    "__proto__",
    "constructor",
    "Cancha",
    "cancha ",
    "cancha,azotea",
    '{"lugar":"cancha"}',
    "<script>",
  ])
    assert.equal(
      dondeQuedo(null, `?escenario=${encodeURIComponent(pide)}`),
      "patio",
      pide,
    );
});
test("todos los lugares se pueden escoger, y todos tienen dibujo", () => {
  assert.deepEqual(Object.keys(ACABADOS), IDS);
  const { opciones } = GRUPOS.reta.find((g) => g.id === "lugar");
  assert.deepEqual(
    opciones.map(([id]) => id),
    IDS,
  );
  // Lo que cambia la pelea se avisa antes de entrar; en los demás no hay qué.
  for (const [id, , aviso] of opciones)
    assert.equal(
      !!aviso,
      !!(ESCENARIOS[id].barranco || ESCENARIOS[id].montones),
      id,
    );
});
test("cada lugar trae su propio suelo, bordo y fondo", () => {
  /** @type {Record<string, (a: typeof ACABADOS.patio) => unknown>} */
  const que = {
    loseta: (a) => a.suelo.loseta,
    circulo: (a) => a.suelo.circulo,
    borde: (a) => a.borde?.join() ?? a.vacio?.canto,
    surco: (a) => a.surco,
    telon: (a) => a.telon,
  };
  for (const [cual, de] of Object.entries(que))
    assert.equal(
      new Set(IDS.map((id) => de(ACABADOS[id]))).size,
      IDS.length,
      cual,
    );
  // Con losetas pares, el centro del círculo cae en una orilla.
  for (const id of IDS) assert.equal(ACABADOS[id].suelo.repite % 2, 1);
});
test("la utilería queda fuera del bordo: nadie se tropieza con lo que no existe", () => {
  // Lo más ancho que se acerca al círculo, desde su centro (cm).
  const holgura = 6;
  for (const id of IDS)
    for (const { que, en, lugares } of ACABADOS[id].mesa) {
      // Las rayas pintadas no estorban.
      if (que.every((p) => p.caja && p.caja[1] < 0.1)) continue;
      for (const [x, z] of lugares ?? [en])
        assert.ok(
          Math.hypot(x, z) > BORDO.radio + holgura,
          `${id}: algo en ${x}, ${z}`,
        );
    }
});
