// Que cada pieza sea distinta y que el taller diga la verdad (ADR 0037). Lo que se
// nota en la pelea lo mide el bloque `caracter` de `npm run balance`.
import assert from "node:assert/strict";
import test from "node:test";
import { EMBESTIDA, embiste, rapidezDe } from "../src/partida/embestida.js";
import { avanza, ronda } from "../src/partida/ronda.js";
import { giroNominal } from "../src/partida/lanzar.js";
import { ponGiro } from "../src/fisica/cuerpo.js";
import { DICHOS, MEDIDAS, diceDe, medidasDe } from "../src/piezas/caracter.js";
import {
  CABEZAS,
  CUERPOS,
  LUGARES,
  PUNTAS,
  armados,
  armar,
} from "../src/piezas/catalogo.js";
import { NOTA, PARTIDAS, SENAS, compara } from "../tools/piezas.js";
import { COMUN } from "../tools/jugadas.js";

const DE = { punta: PUNTAS, cuerpo: CUERPOS, cabeza: CABEZAS };
const LARGO = 60;

test("cada pieza dice algo corto, y sus cifras le dan la razón", () => {
  for (const lugar of LUGARES) {
    assert.deepEqual(Object.keys(DICHOS[lugar]), Object.keys(DE[lugar]));
    for (const [id, { dice, prueba }] of Object.entries(DICHOS[lugar])) {
      assert.ok(dice.length <= LARGO, dice);
      assert.equal(diceDe(lugar, id), dice);
      for (const [que, lleva] of Object.entries(prueba)) {
        const { de } = MEDIDAS[lugar][que];
        const orden = Object.keys(de).sort((a, b) => de[a] - de[b]);
        const queda = ["menos", "medio", "mas"][orden.indexOf(id)];
        assert.equal(queda, lleva, `${id}: ${que}`);
      }
    }
  }
});
test("las que cambian algo lo prueban con dos medidas; la cabeza no promete nada", () => {
  for (const lugar of ["punta", "cuerpo"])
    for (const { prueba } of Object.values(DICHOS[lugar]))
      assert.ok(Object.keys(prueba).length >= 2);
  assert.deepEqual(medidasDe("cabeza", "corona"), []);
  for (const { dice } of Object.values(DICHOS.cabeza))
    assert.match(dice, /adorno/);
});
test("las medidas vienen parejas: dos o tres, de 0 a 1, y una llega al tope", () => {
  for (const lugar of ["punta", "cuerpo"]) {
    const todas = Object.keys(DE[lugar]).map((id) => medidasDe(lugar, id));
    for (const suyas of todas) {
      assert.ok(suyas.length >= 2 && suyas.length <= 3);
      for (const { parte } of suyas) assert.ok(parte > 0 && parte <= 1);
    }
    todas[0].forEach((_, k) =>
      assert.equal(Math.max(...todas.map((m) => m[k].parte)), 1),
    );
  }
});
test("el latigazo empuja igual a todos: el ligero sale más rápido", () => {
  for (const armado of armados()) {
    const r = ronda(armado, COMUN);
    const [l] = r.lados;
    l.trompo.dentro = l.lanzado = true;
    l.trompo.pos.y = l.trompo.forma.cm;
    ponGiro(l.trompo, giroNominal(l.trompo));
    const empuje = rapidezDe(l, 1) * l.trompo.forma.masa;
    const [, toda] = EMBESTIDA.rapidez;
    assert.ok(Math.abs(empuje / (EMBESTIDA.masa * toda) - 1) < 1e-9);
  }
  assert.equal(armar(COMUN).masa, EMBESTIDA.masa, "el común no cambia");
});
test("y así sale en la mesa: alto, panzón y ancho, en ese orden", () => {
  const sale = (cuerpo) => {
    const r = ronda({ ...COMUN, cuerpo }, COMUN);
    const { trompo: t } = r.lados[0];
    r.lados[0].lanzado = t.dentro = true;
    ponGiro(t, giroNominal(t));
    embiste(r, 0, { x: 1, z: 0 }, 1);
    let va = 0;
    for (let i = 0; i < 400 && !va; i++)
      avanza(r, (s) => {
        if (s.que === "embestida" && s.como === "sale") va = t.vel.x;
      });
    return va;
  };
  const [alto, panzon, ancho] = ["alto", "panzon", "ancho"].map(sale);
  assert.ok(panzon < alto * (1 - NOTA.parte), `${alto} y ${panzon}`);
  assert.ok(ancho < panzon * (1 - NOTA.parte), `${panzon} y ${ancho}`);
});
test("el control revisa las seis parejas, cada una con una medida fija", () => {
  const pares = SENAS.map(([lugar, a, b]) => [lugar, ...[a, b].sort()].join());
  assert.equal(new Set(pares).size, 6);
  for (const [lugar, a, b, que] of SENAS) {
    assert.ok(DE[lugar][a] && DE[lugar][b]);
    assert.ok(MEDIDAS[lugar][que], `${que} también se ve en el taller`);
  }
});
test("comparar: lo distinto se nota; lo igual y lo que no pasa, no", () => {
  const serie = (x) =>
    Array.from({ length: 20 * PARTIDAS }, (_, i) => [x + (i % 3) / 10, 1]);
  assert.deepEqual(compara(serie(2), serie(1)).nota, true);
  const igual = compara(serie(1), serie(1));
  assert.equal(igual.orden, 1 / 2);
  assert.equal(igual.nota, false);
  // Más grande, pero ni una quinta parte.
  assert.equal(compara(serie(10), serie(9)).nota, false);
  const nunca = serie(1).map(() => [0, 0]);
  assert.equal(compara(serie(1), nunca).orden, 1 / 2);
});
