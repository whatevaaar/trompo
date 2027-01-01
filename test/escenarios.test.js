import assert from "node:assert/strict";
import test from "node:test";
import { ACABADOS } from "../src/dibujo/escenarios.js";
import { BORDO } from "../src/fisica/mundo.js";
import { ESCENARIOS } from "../src/piezas/escenarios.js";

const IDS = Object.keys(ESCENARIOS);

test("todos los lugares se pueden escoger, y todos tienen dibujo", () => {
  assert.deepEqual(Object.keys(ACABADOS), IDS);
  // Lo que cambia la pelea se avisa antes de entrar; en los demás no hay qué.
  for (const id of IDS) {
    const { aviso, barranco, montones } = ESCENARIOS[id];
    assert.equal(!!aviso, !!(barranco || montones), id);
  }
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
