import assert from "node:assert/strict";
import test from "node:test";
import { apunta, lee } from "../src/entrada/gesto.js";

const [W, H, R] = [390, 844, 24];
// Sube `alto` en `ms`, espera `pausa` y baja `jala` en `baja` ms.
function trazo({ alto = 0.25, ms = 150, pausa = 0, jala = 0, baja = 80 }) {
  const y0 = H * 0.8;
  const out = [];
  for (let i = 0; i <= 10; i++)
    out.push({ x: W / 2, y: y0 - (alto * H * i) / 10, t: (ms * i) / 10 });
  if (pausa) out.push({ ...out.at(-1), t: ms + pausa });
  for (let i = 1; jala && i <= 10; i++)
    out.push({
      x: W / 2,
      y: y0 - alto * H + (jala * H * i) / 10,
      t: ms + pausa + (baja * i) / 10,
    });
  return out;
}
const tiro = (o) => lee(trazo(o), W, H, R);

test("sin jalar también es un tiro", () => {
  const t = tiro({});
  assert.equal(t.jalon, 0);
  assert.ok(t.fuerza > 0);
});
test("jalar rápido y completo da todo el giro; con pausa, menos", () => {
  const bien = tiro({ jala: 0.15, baja: 60 }).jalon;
  const tarde = tiro({ jala: 0.15, baja: 60, pausa: 300 }).jalon;
  const flojo = tiro({ jala: 0.05, baja: 60 }).jalon;
  assert.ok(bien > 0.95, `${bien}`);
  assert.ok(tarde < bien / 2, `${tarde}`);
  assert.ok(flojo < bien);
});
test("subir más rápido es más fuerza; casi no subir no es tiro", () => {
  assert.ok(tiro({ ms: 90 }).fuerza > tiro({ ms: 300 }).fuerza);
  assert.equal(tiro({ alto: 0.02 }), null);
  assert.equal(lee([], W, H, R), null);
});
test("apuntar nunca sale del círculo y más arriba es más lejos", () => {
  for (const dx of [-300, 0, 300])
    for (const dy of [50, 200, 500]) {
      const { x, z } = apunta(dx, dy, W, H, R);
      assert.ok(Math.hypot(x, z) <= R + 1e-9);
    }
  assert.ok(apunta(0, 300, W, H, R).z < apunta(0, 100, W, H, R).z);
});
