import test from "node:test";
import assert from "node:assert/strict";
import { reaccion, retrato } from "../src/dibujo/rivales/retrato.js";
import { clavo, vecino } from "../src/dibujo/rivales/vecinos.js";
test("Don Clavo reacciona desde el lado del rival", () => {
  assert.equal(vecino("carpinteria").nombre, "Don Clavo");
  assert.deepEqual([null, 1, 0].map(reaccion), [0, 1, 2]);
});
test("devuelve el encuadre y la limpieza al patio incluso si falla el dibujo", () => {
  const r = {
    autoClear: true,
    domElement: { clientHeight: 844 },
    getScissorTest: () => false,
    getViewport: (v) => v.set(0, 0, 390, 844),
    getScissor: (v) => v.set(0, 0, 390, 844),
    setViewport(v) {
      this.v = v;
    },
    setScissor(v) {
      this.s = v;
    },
    setScissorTest(v) {
      this.recorta = v;
    },
    clearDepth() {},
    render() {
      throw Error("prueba");
    },
  };
  const vista = retrato(r, true);
  const marco = { left: 300, bottom: 140, width: 80, height: 80 };
  vista.elige(clavo);
  assert.throws(() => vista.pinta(1, null, marco), /prueba/);
  assert.equal(r.autoClear, true);
  assert.equal(r.recorta, false);
  assert.deepEqual(r.v.toArray(), [0, 0, 390, 844]);
  assert.deepEqual(r.s.toArray(), [0, 0, 390, 844]);
  vista.elige(null);
  vista.pinta(1, null, marco);
});
