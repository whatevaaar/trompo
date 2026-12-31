// El dedo sobre la mesa: qué entiende de cada trazo.
import assert from "node:assert/strict";
import test from "node:test";
import { escucha } from "../src/interfaz/dedo.js";

const CADA = 8;
/** Un dedo de mentiras: cada tramo lo mueve (px) en tantos ms. Sin moverse no
 * manda eventos, como uno de verdad. */
function dedo(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  globalThis.window = globalThis;
  globalThis.innerHeight = 844;
  const oye = {};
  const pasa = [];
  let plantado = false;
  const lienzo = {
    addEventListener: (que, f) => (oye[que] = f),
    setPointerCapture() {},
  };
  escucha(lienzo, {
    apuntando: () => false,
    arrastra() {},
    suelta() {},
    mantiene(si) {
      plantado = si;
      pasa.push(si ? "planta" : "suelta");
    },
    toca: () => pasa.push("toca"),
    latiga: (l) => pasa.push(l),
  });
  let [x, y, ms] = [200, 500, 1000];
  const manda = (que) =>
    oye[que]({ pointerId: 1, clientX: x, clientY: y, timeStamp: ms });
  const d = {
    pasa,
    plantado: () => plantado,
    latigo: () => pasa.find((p) => typeof p === "object"),
    baja: () => (manda("pointerdown"), d),
    espera(dura) {
      ms += dura;
      t.mock.timers.tick(dura);
      return d;
    },
    mueve(dx, dy, dura) {
      const n = Math.round(dura / CADA);
      for (let i = 0; i < n; i++) {
        d.espera(CADA);
        x += dx / n;
        y += dy / n;
        manda("pointermove");
      }
      return d;
    },
    sube: () => (manda("pointerup"), d),
    cancela: () => (manda("pointercancel"), d),
  };
  return d;
}

test("latigazo normal: embiste, y más fuerte si va más rápido", (t) => {
  const l = dedo(t).baja().mueve(150, 0, 64).sube().latigo();
  assert.ok(l.dx > 0 && l.dy === 0 && l.potencia > 0.95);
});
test("toque: ni embiste ni se queda plantado", (t) => {
  const d = dedo(t).baja().espera(60).sube();
  assert.deepEqual(d.pasa, ["planta", "suelta", "toca"]);
});
test("mantener y soltar no embiste ni toca", (t) => {
  const d = dedo(t).baja().espera(900).sube();
  assert.deepEqual(d.pasa, ["planta", "suelta"]);
});
test("plantado, un latigazo lo despega y embiste igual de fuerte", (t) => {
  for (const espera of [200, 1500]) {
    const d = dedo(t).baja().espera(espera).mueve(0, -120, 64);
    assert.ok(!d.plantado(), "se despega antes de soltar");
    const l = d.sube().latigo();
    assert.ok(l.dy < 0 && l.dx === 0 && l.potencia > 0.95, `${l.potencia}`);
    t.mock.timers.reset();
  }
});
test("mantener con temblor no lo suelta", (t) => {
  const d = dedo(t).baja();
  for (let i = 0; i < 40; i++) d.mueve(i % 2 ? 7 : -7, i % 3 ? 3 : -6, 24);
  assert.deepEqual(d.sube().pasa, ["planta", "suelta"]);
});
test("deslizarse lento, por largo que sea, no lo suelta", (t) => {
  const d = dedo(t).baja().mueve(0, -300, 2000).sube();
  assert.deepEqual(d.pasa, ["planta", "suelta"]);
});
test("un arrastre lento no ensucia el latigazo que sigue", (t) => {
  const l = dedo(t)
    .baja()
    .mueve(0, -200, 1500)
    .mueve(120, 0, 64)
    .sube()
    .latigo();
  assert.ok(l.potencia > 0.95, `${l.potencia}`);
  assert.ok(Math.abs(l.dy) < 0.1 * l.dx, `${l.dx} ${l.dy}`);
});
test("moverse y quedarse quieto acaba plantado", (t) => {
  for (const [dx, ms] of [
    [20, 40],
    [80, 64],
  ]) {
    const d = dedo(t).baja().mueve(dx, 0, ms).espera(200);
    assert.ok(d.plantado(), `${dx} px`);
    assert.equal(d.sube().latigo(), undefined);
    t.mock.timers.reset();
  }
});
test("pointercancel: suelta y olvida el latigazo", (t) => {
  const d = dedo(t).baja().espera(300).mueve(120, 0, 64).cancela();
  d.espera(500);
  assert.deepEqual(d.pasa, ["planta", "suelta"]);
});
