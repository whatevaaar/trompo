import assert from "node:assert/strict";
import test from "node:test";
import { calidad } from "../src/dibujo/calidad.js";

// Corre `s` segundos a `ms` por cuadro y devuelve los niveles por los que pasó.
function corre(ms, s, estorba = () => 0) {
  const niveles = [];
  const c = calidad((n) => niveles.push(n));
  let t = 0;
  for (let i = 0; t < s * 1000; i++) {
    t += ms + estorba(i);
    c.cuadro(t);
  }
  return niveles;
}

test("a 60 cuadros no se toca la calidad", () => {
  assert.deepEqual(corre(16.7, 30), []);
});
test("un aparato lento baja hasta el fondo y ahí se queda", () => {
  const [algo] = corre(30, 4);
  assert.ok(algo.dpr < 1 && algo.sombra === 2048, "primero la resolución");
  const todos = corre(400, 60);
  assert.equal(todos.at(-1).sombra, 0);
  assert.ok(todos.length <= 3, "muy lento baja de dos en dos");
});
test("un tropezón no baja la calidad", () => {
  assert.deepEqual(
    corre(16.7, 20, (i) => (i === 300 ? 1500 : 0)),
    [],
  );
});
test("la pestaña dormida no cuenta como lentitud", () => {
  assert.deepEqual(
    corre(16.7, 60, (i) => (i % 500 === 499 ? 5000 : 0)),
    [],
  );
});
