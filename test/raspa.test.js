import assert from "node:assert/strict";
import test from "node:test";
import { azar } from "../src/base/rng.js";
import {
  calienta,
  chispea,
  friccion,
  GRANO,
} from "../src/dibujo/cerillera/friccion.js";
import { granosDeLija, raspon } from "../src/efectos/raspon.js";
import { sinDedo } from "../src/interfaz/arrastre.js";
import { crece } from "../src/interfaz/telon.js";

const DT = 1 / 60;
/** Raspa de un lado a otro a esa rapidez (cm/s), hasta que prenda o llegue.
 * → lo que pasó. */
function pasada(f, de, a, v, dt = DT) {
  f.apoya(de);
  const s = Math.sign(a - de);
  const r = { prendio: false, saltos: 0, corrio: 0, atras: 0 };
  for (let en = de; s * (a - en) > 0 && !r.prendio;) {
    en += s * v * dt;
    f.lleva(en);
    const p = f.avanza(dt, true);
    r.prendio = p.prendio;
    r.saltos += p.saltos;
    r.corrio += p.corrio;
    r.atras = Math.max(r.atras, Math.abs(f.atras()));
  }
  f.levanta();
  return r;
}
const nuevo = (n = 1) => friccion(azar(n), false);

test("con ganas prende a la primera, para los dos lados", () => {
  for (const n of [1, 2, 3, 4, 5])
    for (const [de, a] of [
      [6, -6],
      [-6, 6],
    ]) {
      assert.ok(pasada(nuevo(n), de, a, 45).prendio, `${n} ${de}`);
    }
});
test("despacito no prende, pero calienta, y a la segunda o tercera ya", () => {
  const f = nuevo();
  assert.ok(!pasada(f, 6, -6, 9).prendio);
  const primero = f.calor();
  assert.ok(primero > 0.1 && primero < 0.6, `${primero}`);
  let veces = 1;
  while (!pasada(f, 6, -6, 9).prendio) assert.ok(++veces < 5);
  // Uno nuevo empieza de cero.
  f.apaga();
  assert.equal(f.calor(), 0);
  assert.ok(!pasada(f, 6, -6, 9).prendio);
});
test("un jaloncito rápido no basta: también cuenta el recorrido", () => {
  assert.ok(!pasada(nuevo(), 6, 4.5, 60).prendio);
});
test("se atora y se suelta: va a brincos, y siempre atrás del dedo", () => {
  const r = pasada(nuevo(), 6, -6, 15);
  assert.ok(r.saltos > 8, `${r.saltos}`);
  assert.ok(r.atras > GRANO.atora[0] && r.atras <= GRANO.lejos, `${r.atras}`);
  assert.ok(Math.abs(r.corrio + 12) < 1.2, `${r.corrio}`);
});
test("con calma no se atora: sigue al dedo", () => {
  const f = friccion(azar(1), true);
  f.apoya(6);
  for (let en = 6; en > 0; en -= 0.2) {
    f.lleva(en);
    f.avanza(DT, true);
    assert.ok(Math.abs(f.atras()) < 0.01);
  }
});
test("prende igual con pocos cuadros por segundo", () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 25])
    assert.ok(pasada(nuevo(), 6, -6, 45, dt).prendio, `${dt}`);
});
test("suena a la rapidez del dedo, y quieto se calla", () => {
  assert.equal(granosDeLija(0), 0);
  assert.deepEqual(raspon(azar(1))(0, 1, 0, 1), []);
  const cuantos = (v, calor = 0) => {
    const oye = raspon(azar(1))(v, calor, 2, 3);
    assert.ok(oye.every((s) => s.en >= 2 && s.en < 3 && s.nivel > 0));
    return oye.length;
  };
  assert.ok(cuantos(50) > 2 * cuantos(8));
  assert.ok(cuantos(50, 1) > cuantos(50), "caliente, truena");
});
test("la llama sale de donde prendió y acaba tapando toda la pantalla", () => {
  const [x, y, w, h] = [40, 500, 360, 640];
  /** Lo que mide para arriba y a los lados en cada momento. */
  const mide = (ganas) =>
    crece(x, y, w, h, ganas, 1).map((p) => {
      const pts = p
        .slice(8, -1)
        .split(",")
        .map((q) => q.split(" ").map((v) => Number.parseInt(v, 10)));
      const lejos = pts.map(([a, b]) => Math.hypot(a - x, b - y));
      return { min: Math.min(...lejos), max: Math.max(...lejos) };
    });
  const [chica, media, llena] = mide(1);
  assert.ok(chica.max < 90 && media.max > 3 * chica.max);
  // La esquina más lejana queda adentro.
  assert.ok(llena.min > Math.hypot(w - x, y));
  assert.ok(media.max > mide(0)[1].max, "con más ganas, más flama");
});
test("el teclado y el lector de pantalla no son un dedo", (t) => {
  // Node no lo trae.
  globalThis.PointerEvent = class {};
  t.after(() => delete globalThis.PointerEvent);
  assert.ok(sinDedo({ detail: 0, buttons: 0 }));
  assert.ok(sinDedo({ detail: 1, buttons: 1 }), "TalkBack");
  assert.ok(!sinDedo({ detail: 1, buttons: 0 }));
});
test("más rápido: más chispas, más vuelo y más calor", () => {
  assert.equal(chispea(2).cuantas, 0);
  const v = [8, 25, 50, 80];
  for (const de of [
    (x) => chispea(x).cuantas,
    (x) => chispea(x).vuela,
    calienta,
  ]) {
    const y = v.map(de);
    assert.deepEqual(
      y,
      [...y].sort((a, b) => a - b),
    );
    assert.ok(y[2] > y[0] * 2);
  }
});
