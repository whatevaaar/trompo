import assert from "node:assert/strict";
import test from "node:test";
import { azar } from "../src/base/rng.js";
import { junta } from "../src/efectos/grano.js";
import {
  apuro,
  granos,
  moneda,
  raspador,
  toques,
} from "../src/efectos/tierra.js";
import { ronda } from "../src/partida/ronda.js";
import { CUERPOS, PUNTAS } from "../src/piezas/catalogo.js";
import { zumbidos } from "../src/sucesos.js";

const HZ = 44100;
const CUADRO = 0.04;
const TUYO = { punta: "clavo", cuerpo: "panzon" };
const anda = (giro, ladeo = 0.05, mas) => ({
  giro,
  ladeo,
  corre: 0,
  piso: true,
  fuerza: 1,
  ...mas,
});
/** Lo que suena en `dura` segundos, si va como dice `va` a cada hora. */
function oye(va, dura, de = TUYO, semilla = 1) {
  const raspa = raspador(de, azar(semilla));
  const out = [];
  for (let i = 0; i * CUADRO < dura; i++)
    out.push(...raspa(va(i * CUADRO), i * CUADRO, (i + 1) * CUADRO));
  return out;
}
const rasca = (s) => s.filter((x) => "hz" in x);
const tocs = (s) => s.filter((x) => "tono" in x);
const fuerza = (s) => s.reduce((a, x) => a + x.nivel, 0) / s.length;

test("más giro, más granos por segundo; el color no se mueve", () => {
  const color = (s) => s.reduce((a, x) => a + Math.log2(x.hz), 0) / s.length;
  for (const punta of Object.keys(PUNTAS)) {
    const [mucho, poco] = [400, 120].map((g) =>
      rasca(oye(() => anda(g), 10, { ...TUYO, punta })),
    );
    assert.ok(mucho.length > 2.5 * poco.length, punta);
    assert.ok(Math.abs(mucho.length / 10 - granos(punta, 400)) < 8, punta);
    assert.ok(Math.abs(color(mucho) - color(poco)) < 0.15, punta);
  }
});
test("los granos nunca van parejos: parejos serían una nota", () => {
  const s = rasca(oye(() => anda(400), 10));
  const pasos = s.slice(1).map((x, i) => x.en - s[i].en);
  const medio = pasos.reduce((a, b) => a + b, 0) / pasos.length;
  const varia = Math.sqrt(
    pasos.reduce((a, b) => a + (b - medio) ** 2, 0) / pasos.length,
  );
  assert.ok(varia / medio > 0.25, `${varia / medio}`);
});
test("mientras se acaba, el raspado no se va para abajo como sirena", () => {
  for (const punta of Object.keys(PUNTAS)) {
    const va = (t) =>
      anda(420 * (1 - t / 12) ** 1.4, 0.05 + 0.8 * (t / 12) ** 3);
    const s = rasca(oye(va, 11, { ...TUYO, punta }));
    const color = (a, b) => {
      const en = s.filter((x) => x.en >= a && x.en < b);
      return en.reduce((m, x) => m + Math.log2(x.hz), 0) / en.length;
    };
    const [antes, medio, luego] = [color(0, 3), color(3, 7), color(7, 11)];
    assert.ok(medio > antes - 0.12 && luego > antes - 0.12, punta);
  }
});
test("falla solo si se ladea y ya no trae giro", () => {
  assert.equal(apuro(420, 0.8), 0, "ladeado recién lanzado");
  assert.equal(apuro(100, 0.05), 0, "lento pero derecho");
  assert.equal(apuro(100, 1.2), 1);
  assert.ok(apuro(200, 0.7) > apuro(250, 0.6));
});
test("sano no toca; al fallar raspa más y los toques se aceleran", () => {
  assert.equal(tocs(oye(() => anda(400), 5)).length, 0);
  assert.equal(toques(0.1), 0);
  const cuenta = [0.55, 0.65, 0.75, 0.9].map(
    (l) => tocs(oye(() => anda(130, l), 8)).length,
  );
  for (let i = 1; i < cuenta.length; i++)
    assert.ok(cuenta[i] > cuenta[i - 1], `${cuenta}`);
  assert.ok(cuenta.at(-1) > 1.8 * cuenta[0], `${cuenta}`);
  const [sano, mal] = [0.05, 0.9].map((l) =>
    fuerza(rasca(oye(() => anda(130, l), 8))),
  );
  assert.ok(mal > 1.8 * sano);
});
test("mientras se acaba, la caída se oye venir", () => {
  const s = tocs(oye((t) => anda(350 - 45 * t, 0.2 + 0.13 * t), 6));
  const en = (a, b) => s.filter((x) => x.en >= a && x.en < b).length;
  assert.equal(en(0, 1), 0);
  assert.ok(en(3, 4) > en(1, 2));
  assert.ok(en(5, 6) > 1.3 * en(3, 4), `${[1, 3, 5].map((a) => en(a, a + 1))}`);
});
test("en el aire no raspa, y al caer raspa más un momento", () => {
  const s = oye((t) => anda(400, 0.05, { piso: t >= 1 }), 4);
  assert.ok(s.every((x) => x.en >= 1));
  const nivel = (a, b) => fuerza(s.filter((x) => x.en >= a && x.en < b));
  assert.ok(nivel(1, 1.2) > 1.8 * nivel(2.5, 4));
});
test("cada punta raspa con su color", () => {
  const color = (punta) => {
    const s = rasca(oye(() => anda(400), 5, { ...TUYO, punta }));
    return s.reduce((a, x) => a + x.hz, 0) / s.length;
  };
  assert.ok(color("clavo") > 1.8 * color("chata"));
  assert.ok(color("chata") > 1.1 * color("bola"));
});
test("el que pierde se acaba como moneda: cada vez más seguido, y calla", () => {
  const s = moneda(1, azar(2));
  const t = tocs(s).slice(0, -1);
  const pasos = t.slice(1).map((x, i) => x.en - t[i].en);
  assert.ok(pasos[0] > 3 * pasos.at(-1));
  assert.ok(t[0].nivel > 1.5 * t.at(-1).nivel);
  assert.ok(s.every((x) => x.en < 1.3));
  // Por pedacitos suena lo mismo, sin repetir ni perder nada.
  const cae = (dt) =>
    oye((t) => anda(0, 1, { fuerza: 0, cae: t + dt, acabo: true }), 2);
  assert.equal(cae(0).length, moneda(0.9, azar(1)).length);
  assert.ok(oye((t) => anda(0, 1, { cae: t ? t + 1.3 : 0 }), 2).length < 3);
});
test("callado no gasta nada, y ya acabada la ronda no hay toques", () => {
  assert.equal(oye(() => anda(300, 0.05, { fuerza: 0 }), 3).length, 0);
  const s = oye(() => anda(130, 0.9, { acabo: true }), 3);
  assert.ok(rasca(s).length > 0);
  assert.equal(tocs(s).length, 0);
});
test("las muestras no truenan y caben en lo que se pidió", () => {
  for (const cuerpo of Object.keys(CUERPOS)) {
    const de = { punta: "bola", cuerpo };
    const s = oye(() => anda(120, 0.9), 2, de);
    const x = junta(s, 0, HZ, azar(3));
    const pico = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    assert.ok(pico > 0.1 && pico < 1, `${cuerpo}: ${pico}`);
    assert.equal(x[0], 0);
    assert.ok(Math.abs(x.at(-1)) < 1e-3);
  }
});
test("en la portada nadie raspa; en la ronda, solo el que ya se lanzó", () => {
  const oido = { pide: [], suena() {}, zumba: (van) => oido.pide.push(van) };
  const zumban = zumbidos(oido);
  zumban(null, () => ({}));
  const de = { ...TUYO, cabeza: "plana" };
  const r = ronda(de, de);
  r.lados[1].lanzado = true;
  zumban(r, () => ({}));
  assert.deepEqual(oido.pide[0], [null, null]);
  assert.equal(oido.pide[1][0], null);
  assert.deepEqual(oido.pide[1][1].de, de);
});
