import assert from "node:assert/strict";
import test from "node:test";
import { azar } from "../src/base/rng.js";
import {
  calienta,
  CALOR,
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
  assert.ok(primero > 0.1 && primero < 0.75, `${primero}`);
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
// Como el dedo de verdad: recorre una parte de la lija (14 cm, sin sus orillas) en
// tantos ms, suelta, y la cabeza acaba sola.
const LIJA = { ancho: 12.25, orilla: 6.25 };
function gesto(f, { ms, parte, lado, n, dt = DT }) {
  const r = azar(1000 + n);
  const largo = LIJA.ancho * parte;
  const de = lado * ((LIJA.ancho - largo) * r() - LIJA.ancho / 2);
  f.apoya(de);
  let [suelto, prendio, despues] = [false, false, 0];
  for (let t = r() * dt; !prendio && !(suelto && f.llego()); t += dt) {
    const k = Math.min(1, (t * 1000) / ms);
    if (!suelto) f.lleva(de + lado * largo * k);
    if (k === 1 && !suelto) {
      f.avienta(LIJA.orilla);
      suelto = true;
    }
    const p = f.avanza(dt, true);
    prendio = p.prendio;
    if (suelto) despues += Math.abs(p.corrio);
  }
  f.levanta();
  return { prendio, despues };
}
/** El mismo gesto, soltando a su hora y no cuando toca cuadro. El
 * juego nunca avanza más de 0.05 s por cuadro (`main.js`). */
function trabado(f, { ms, parte, lado, n }, dt) {
  const r = azar(1000 + n);
  const largo = LIJA.ancho * parte;
  const de = lado * ((LIJA.ancho - largo) * r() - LIJA.ancho / 2);
  const dura = ms / 1000;
  f.apoya(de);
  let [suelto, prendio] = [false, false];
  for (let t = r() * dt; !prendio && !(suelto && f.llego()); t += dt) {
    if (!suelto) f.lleva(de + lado * largo * Math.min(1, t / dura));
    if (!suelto && t >= dura) {
      f.avienta(LIJA.orilla, dura);
      suelto = true;
    }
    prendio = f.avanza(Math.min(dt, 0.05), true).prendio;
  }
  return { prendio };
}
/** Todas las combinaciones, con muchas semillas. */
function* tabla(tiempos, partes) {
  for (const ms of tiempos)
    for (const parte of partes)
      for (const lado of [-1, 1])
        for (const calma of [false, true])
          for (let n = 1; n <= 60; n++)
            yield {
              f: friccion(azar(n), calma),
              q: { ms, parte, lado, n },
              cual: `${ms} ms, ${parte}, ${lado}, ${n}, ${calma}`,
            };
}
test("un raspón decidido prende a la primera, siempre", () => {
  for (const { f, q, cual } of tabla(
    [60, 90, 120, 150, 220, 280, 350],
    [0.6, 0.7, 0.85, 1],
  ))
    assert.ok(gesto(f, q).prendio, cual);
});
// Con la pantalla trabada el raspón cabe entre dos cuadros: el dedo ya soltó y el
// juego apenas lo vio.
test("un raspón decidido prende aunque quepa entre dos cuadros", () => {
  for (const dt of [1 / 30, 1 / 20, 1 / 8, 1 / 4])
    for (const { f, q, cual } of tabla(
      [60, 90, 150, 220, 350],
      [0.6, 0.7, 0.85, 1],
    ))
      assert.ok(trabado(f, q, dt).prendio, `${dt} ${cual}`);
});
test("ni trabado prende un roce corto, ni uno lento a la primera", () => {
  for (const dt of [1 / 30, 1 / 20, 1 / 8, 1 / 4]) {
    for (const { f, q, cual } of tabla([30, 60, 90, 150], [0.12, 0.25]))
      assert.ok(!trabado(f, q, dt).prendio, `${dt} ${cual}`);
    // Con cuadros más largos que eso, el tope de `main.js` sí perdona a los lentos.
    if (dt > 0.05) continue;
    for (const { f, q, cual } of tabla([900], [0.6]))
      assert.ok(!trabado(f, q, dt).prendio, `${dt} ${cual}`);
  }
});
test("lento humea, y a la segunda prende", () => {
  for (const { f, q, cual } of tabla([600, 900], [0.6, 0.7])) {
    assert.ok(!gesto(f, q).prendio, cual);
    assert.ok(f.calor() > CALOR.humo, cual);
    assert.ok(gesto(f, q).prendio, `${cual}, la segunda`);
  }
});
test("un roce corto no prende, por rápido que sea", () => {
  for (const { f, q, cual } of tabla(
    [30, 60, 90, 150, 350],
    [0.03, 0.12, 0.25],
  ))
    assert.ok(!gesto(f, q).prendio, cual);
});
test("al soltar, la cabeza acaba de recorrer lo que le faltaba", () => {
  for (let n = 1; n <= 20; n++) {
    const q = { ms: 60, parte: 0.4, lado: 1, n };
    const f = friccion(azar(n), false);
    assert.ok(gesto(f, q).despues > 1);
    assert.ok(Math.abs(f.x()) <= LIJA.orilla);
  }
});
test("más rápido, más llama; y el más corto no queda flojo", () => {
  const g = [350, 220, 150, 90, 60].map((ms) => {
    const f = friccion(azar(1), false);
    gesto(f, { ms, parte: 0.7, lado: -1, n: 1 });
    return f.ganas();
  });
  assert.deepEqual(
    g,
    [...g].sort((a, b) => a - b),
  );
  assert.ok(g[3] > 0.8, `${g}`);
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
