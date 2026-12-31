import test from "node:test";
import assert from "node:assert/strict";
import { elenco, reparto } from "../src/dibujo/rivales/vecinos.js";
import { crearRival } from "../src/dibujo/rivales/busto.js";
import { ESCENARIOS } from "../src/piezas/escenarios.js";
test("siete vecinos repartidos entre los cuatro lugares, sin repetir identidad", () => {
  const nombres = Object.values(elenco)
    .flat()
    .map((f) => f.nombre);
  assert.equal(nombres.length, 7);
  assert.equal(new Set(nombres).size, 7);
  assert.ok(nombres.every((n) => n.length <= 12));
  const sigue = reparto();
  for (const lugar of Object.keys(ESCENARIOS)) {
    const lista = elenco[lugar];
    assert.ok(lista.length);
    for (const ficha of lista) assert.equal(sigue(lugar), ficha);
    assert.equal(sigue(lugar), lista[0]);
  }
  assert.equal(reparto()("patio").nombre, "Chícharo");
});
for (const ficha of Object.values(elenco).flat()) {
  test(
    ficha.nombre + " mantiene las articulaciones y una sola expresión visible",
    () => {
      const { raiz, animar, soltar } = crearRival(ficha);
      const poses = new Set();
      for (const estado of [0, 1, 2]) {
        for (const t of [0, 0.32, 0.72, 1.7]) {
          animar(estado * 3 + t, estado);
          raiz.updateMatrixWorld(true);
          let cuenta = 0;
          const pose = [];
          raiz.traverseVisible((o) => {
            if (!o.isMesh) return;
            cuenta++;
            assert.ok(o.matrixWorld.elements.every(Number.isFinite));
            pose.push(o.uuid);
            if (o.isInstancedMesh)
              assert.ok(o.instanceMatrix.array.every(Number.isFinite));
          });
          assert.ok(cuenta > 0 && cuenta <= 18);
          poses.add(pose.join());
        }
      }
      assert.equal(poses.size, 3);
      soltar();
    },
  );
}
