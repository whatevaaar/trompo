// Las fotos que se pegan en la página (ADR 0041): si lo que necesitan no baja, no se
// quedan vacías para siempre. Cómo salen lo revisan los recorridos.
import assert from "node:assert/strict";
import test from "node:test";
import { fotos } from "../src/dibujo/fotos.js";

globalThis.devicePixelRatio ??= 1;
const lienzo = () => ({
  dataset: {},
  clientWidth: 40,
  clientHeight: 40,
  isConnected: true,
  getContext: () => ({}),
});
/** Lo que se está bajando, ya contestó. */
const contesta = () => new Promise(setImmediate);

test("si los vecinos no bajan, sus fotos se vuelven a pedir y entonces salen", async () => {
  let veces = 0;
  const pintados = [];
  const llegan = {
    conocido: (quien) => ({ quien }),
    retrato: () => ({
      elige: (ficha) => ficha && pintados.push(ficha.quien),
      pinta() {},
    }),
  };
  const trae = async () => {
    if (!veces++) throw new Error("sin internet");
    return llegan;
  };
  const de = fotos({ domElement: { width: 90, height: 90 } }, trae);
  const suyos = { clavo: lienzo(), paloma: lienzo() };
  const pide = async () => {
    for (const [vecino, l] of Object.entries(suyos)) de.pide(l, { vecino });
    de.avanza();
    await contesta();
    de.avanza();
  };
  await pide();
  assert.deepEqual(pintados, []);
  assert.equal(veces, 1, "no insiste por su cuenta");
  await pide();
  assert.equal(veces, 2);
  assert.deepEqual(pintados, ["clavo", "paloma"]);
  for (const l of Object.values(suyos)) assert.ok("lista" in l.dataset);
  // Las que ya salieron no se toman otra vez.
  await pide();
  assert.equal(pintados.length, 2);
});
