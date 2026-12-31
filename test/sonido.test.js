import assert from "node:assert/strict";
import test from "node:test";
import { azar } from "../src/base/rng.js";
import { hornea } from "../src/efectos/horno.js";
import { RECETAS, SONIDOS } from "../src/efectos/recetas.js";
import { GOLPE, cuanto, golpe, nota, vozDe } from "../src/efectos/tonos.js";

const HZ = 44100;
const anda = (giro, mas) => ({
  giro,
  ladeo: 0.03,
  cabeceo: 0,
  planta: 0,
  ...mas,
});

test("el zumbido baja de tono y de fuerza conforme se acaba el giro", () => {
  for (const lado of [0, 1]) {
    const notas = [600, 400, 250, 120, 60, 30].map((g) => nota(anda(g), lado));
    for (let i = 1; i < notas.length; i++) {
      assert.ok(notas[i].hz < notas[i - 1].hz);
      assert.ok(notas[i].fuerza <= notas[i - 1].fuerza);
    }
    // De recién lanzado a casi parado, más de una octava.
    assert.ok(notas[0].hz > 2 * notas.at(-1).hz);
  }
  assert.equal(nota(anda(5), 0).fuerza, 0, "detenido no zumba");
});
test("los dos se distinguen: el del rival va más agudo", () => {
  for (const g of [500, 200, 60])
    assert.ok(nota(anda(g), 1).hz > 1.3 * nota(anda(g), 0).hz);
});
test("dormido va parejo; bamboleando, no", () => {
  const firme = nota(anda(200, { cabeceo: 1 }), 0);
  assert.equal(firme.desvia, 0);
  assert.equal(firme.tiembla, 0);
  const chueco = nota(anda(200, { ladeo: 0.5, cabeceo: 1 }), 0);
  assert.ok(chueco.tiembla > 0.3 && chueco.desvia > 100);
  const vuelta = nota(anda(200, { ladeo: 0.5, cabeceo: -1 }), 0);
  assert.equal(vuelta.desvia, -chueco.desvia);
});
test("plantado, la nota baja", () => {
  assert.ok(nota(anda(300, { planta: 1 }), 0).hz < nota(anda(300), 0).hz);
});

test("más fuerte: más volumen, más grave y largo", () => {
  assert.deepEqual(golpe(GOLPE.desde - 1, "trompo"), [], "un roce no suena");
  const [leve] = golpe(600, "trompo");
  const [duro] = golpe(9000, "trompo");
  assert.ok(duro.nivel > 2 * leve.nivel);
  // Menos tono es tocarlo más lento: baja la nota y se alarga.
  assert.ok(duro.tono < leve.tono);
  assert.ok(duro.tapa > leve.tapa);
  assert.equal(cuanto(1e9), 1);
});
test("el bordo, la punta y la panza no suenan igual", () => {
  const cuales = (contra) => golpe(8000, contra).map((q) => q.cual);
  assert.deepEqual(cuales("trompo"), ["choque", "retumbo"]);
  assert.deepEqual(cuales("punta"), ["choque", "clavo", "retumbo"]);
  assert.deepEqual(cuales("bordo"), ["bordazo"]);
  assert.deepEqual(
    golpe(500, "trompo").map((q) => q.cual),
    ["choque"],
  );
});

test("cada jugada tiene su voz", () => {
  const voces = [
    { que: "embestida", como: "avisa" },
    { que: "embestida", como: "sale" },
    { que: "embestida", como: "rebota" },
    { que: "picada", como: "avisa" },
    { que: "picada", como: "sale" },
    { que: "picada", como: "acierta" },
    { que: "picada", como: "falla" },
    { que: "jalon", como: "corto" },
    { que: "jalon", como: "bueno" },
    { que: "jalon", como: "madre" },
    { que: "planta" },
    { que: "marca" },
    { que: "rompe" },
    { que: "tumba" },
    { que: "remate", como: "ronda" },
    { que: "remate", como: "partida" },
    { que: "remate", como: "perdida" },
    { que: "remate", como: "adios" },
  ].map((s) => vozDe({ ...s, lado: 1 })?.cual);
  assert.ok(voces.every((v) => v && v in RECETAS));
  assert.equal(new Set(voces).size, voces.length);
  // Embestir y atinar ya lo dice el golpe.
  assert.equal(vozDe({ que: "embestida", como: "acierta" }), null);
});
test("el aviso del rival suena más fuerte y más agudo que el tuyo", () => {
  for (const que of ["embestida", "picada"]) {
    const [mio, suyo] = [0, 1].map((lado) =>
      vozDe({ que, como: "avisa", lado }),
    );
    assert.equal(mio.cual, suyo.cual);
    assert.ok(suyo.nivel > mio.nivel);
    assert.ok((suyo.tono ?? 1) > mio.tono);
  }
});

test("los sonidos se hornean sin tronidos y sin saturar", () => {
  for (const cual of SONIDOS) {
    const x = hornea(RECETAS[cual], HZ, azar(1));
    const pico = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    assert.ok(Math.abs(pico - 1) < 0.02, `${cual}: ${pico}`);
    assert.ok(Math.abs(x[0]) < 0.05, `${cual} empieza de golpe`);
    assert.ok(Math.abs(x.at(-1)) < 1e-3, `${cual} acaba de golpe`);
  }
});
test("un golpe tiene varias versiones, y todas distintas", () => {
  const r = azar(1);
  const [a, b] = [0, 1].map(() => hornea(RECETAS.choque, HZ, r));
  assert.ok(RECETAS.choque.varias > 2);
  assert.ok(a.some((v, i) => Math.abs(v - b[i]) > 0.05));
});
test("un aviso cabe en lo que dura la jugada", () => {
  // Embestida 0.18 s y picada 0.3 s, más la cola.
  assert.ok(RECETAS.matraca.dura < 0.3);
  assert.ok(RECETAS.chifla.dura < 0.35);
});
