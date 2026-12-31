import test from "node:test";
import assert from "node:assert/strict";
import { crearRival } from "../src/dibujo/rivales/busto.js";
import { MADERA, TINTAS } from "../src/piezas/tintas.js";
export const ejemplo = {
  nombre: "Prueba",
  piel: MADERA.honda,
  camisa: TINTAS.azul,
  escala: [1, 1, 1],
  cabeza: [1, 1, 1],
  pelo: [],
  ropa: [],
  frente: [],
  actitud: [0, 0, 0],
};
test("tres expresiones, sin reconstruir el busto, y liberación de recursos", () => {
  const { raiz, animar, soltar } = crearRival(ejemplo);
  const todas = new Set(),
    libres = new Set();
  raiz.traverse((m) => {
    if (!m.isMesh) return;
    for (const recurso of [m.geometry, m.material]) {
      todas.add(recurso);
      recurso.addEventListener("dispose", () => libres.add(recurso));
    }
  });
  const poses = new Set();
  for (const estado of [0, 1, 2]) {
    animar(1, estado);
    const visibles = [];
    raiz.traverseVisible((m) => {
      if (m.isMesh) {
        assert.ok(todas.has(m.geometry));
        visibles.push(m.uuid);
      }
    });
    poses.add(visibles.join());
  }
  assert.equal(poses.size, 3);
  soltar();
  assert.deepEqual(libres, todas);
});
