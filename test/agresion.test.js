// Pelear se premia (ADR 0045): robar giro, atinarle a la picada, quitarse,
// contestarla con la tuya y salir volando parejo donde no hay bordo.
import assert from "node:assert/strict";
import test from "node:test";
import { vec } from "../src/base/vec.js";
import { giro, inclina, ponGiro } from "../src/fisica/cuerpo.js";
import { DT, alturaPiso } from "../src/fisica/mundo.js";
import { BARRANCO } from "../src/fisica/relieve.js";
import { embiste, rapidezDe } from "../src/partida/embestida.js";
import { giroNominal } from "../src/partida/lanzar.js";
import { PICADA, amenazado, contrapica, pica } from "../src/partida/picada.js";
import { avanza, ronda } from "../src/partida/ronda.js";

const A = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const DERECHA = { x: 1, z: 0 };
/** De pie los dos, el segundo en el centro y el otro a `d` cm, con esa parte del giro de un buen jalón. */
function enMesa(d, { parte = 0.7, cuerpos = [], relieve } = {}) {
  const [a, b] = [0, 1].map((i) => ({ ...A, cuerpo: cuerpos[i] ?? A.cuerpo }));
  const r = ronda(a, b, undefined, relieve);
  r.lados.forEach((l, i) => {
    const { trompo: t } = l;
    const x = (i - 1) * d;
    t.pos = vec(x, alturaPiso(x, 0, relieve) + t.forma.cm, 0);
    ponGiro(t, giroNominal(t) * parte);
    t.dentro = l.lanzado = true;
  });
  return r;
}
/** Avanza s segundos. → lo que pasó con las picadas y las marcas. */
function corre(r, s) {
  const out = [];
  for (let i = 0; i < s / DT; i++)
    avanza(r, (q) => {
      if (["picada", "marca"].includes(q.que))
        out.push(`${q.que} ${q.como ?? q.lado}`);
    });
  return out;
}
const TODA = PICADA.aviso + PICADA.vuela + 0.2;
const giros = (r) => r.lados.map((l) => giro(l.trompo));

test("embestir bien roba giro; fallar y quedarse quieto, no", () => {
  const [pega, falla] = [enMesa(10), enMesa(10)];
  embiste(pega, 0, DERECHA, 1);
  embiste(falla, 0, { x: -1, z: 0 }, 1);
  for (const r of [pega, falla]) corre(r, 0.5);
  const [[a, b], [c, d]] = [pega, falla].map(giros);
  assert.ok(a > c * 1.08, `${a} ${c}`);
  assert.ok(b < d * 0.95, `${b} ${d}`);
});
test("robar no pasa de lo que da un buen jalón", () => {
  const r = enMesa(10, { parte: 1 });
  embiste(r, 0, DERECHA, 1);
  corre(r, 0.5);
  const { trompo: t } = r.lados[0];
  assert.ok(giro(t) <= giroNominal(t));
});
test("quien alcanza a plantarse no pierde giro, ni el otro se queda con él", () => {
  const r = enMesa(10);
  embiste(r, 0, DERECHA, 1);
  while (!r.lados[1].encajo) avanza(r);
  const [mio, suyo] = giros(r);
  const { gira, robo } = r.lados[1].encajo;
  assert.ok(robo > 0 && suyo < gira);
  r.lados[1].aprieta = true;
  avanza(r);
  const [queda, regresa] = giros(r);
  assert.ok(regresa > suyo);
  assert.ok(queda < mio - robo);
});

test("atinarle a la picada marca, da giro y te la regresa; fallar la gasta", () => {
  const [atina, falla] = [enMesa(20), enMesa(20)];
  assert.ok(pica(atina, 0, 0, 0));
  assert.ok(pica(falla, 0, -5, 12));
  const pasa = corre(atina, TODA);
  assert.ok(pasa.includes("picada acierta"), `${pasa}`);
  assert.ok(pasa.includes("marca 1"), `${pasa}`);
  assert.ok(corre(falla, TODA).includes("picada falla"));
  assert.equal(atina.lados[0].pico, false, "la puede volver a hacer");
  assert.equal(falla.lados[0].pico, true);
  const [[a, b], [c]] = [atina, falla].map(giros);
  assert.ok(a > c && a > b);
});
test("de una picada te quitas con un latigazo, y no te ladea como fallar", () => {
  const quita = (tarda) => {
    const r = enMesa(20);
    pica(r, 0, 0, 0);
    corre(r, tarda);
    assert.ok(embiste(r, 1, { x: 0, z: 1 }, 1));
    assert.ok(r.lados[1].embiste.quite);
    const pasa = corre(r, TODA - tarda);
    return { pasa, ladeo: inclina(r.lados[1].trompo) };
  };
  const sola = enMesa(20);
  embiste(sola, 1, { x: 0, z: 1 }, 1);
  assert.ok(!sola.lados[1].embiste.quite, "sin picada, cuesta lo de siempre");
  corre(sola, TODA - 0.25);
  const falla = inclina(sola.lados[1].trompo);
  // Lo que tarda una persona en verla, y todavía más.
  for (const tarda of [0.25, 0.4]) {
    const { pasa, ladeo } = quita(tarda);
    assert.ok(pasa.includes("picada falla"), `${tarda}: ${pasa}`);
    assert.ok(ladeo < falla * 0.6, `${ladeo} ${falla}`);
  }
});
test("contestarla con la tuya bota al otro y a ti no te hace nada", () => {
  const r = enMesa(20);
  assert.equal(contrapica(r, 1), false, "no hay nada que contestar");
  pica(r, 0, 0, 0);
  assert.equal(amenazado(r, 1), 0);
  corre(r, 0.3);
  assert.ok(pica(r, 1, 3, 3), "arrastrarla también la contesta");
  const antes = giro(r.lados[1].trompo);
  const pasa = corre(r, TODA - 0.3);
  assert.ok(pasa.includes("picada choca"), `${pasa}`);
  assert.ok(!pasa.some((p) => p.startsWith("marca")), "nadie se marca");
  const [el, tu] = r.lados;
  assert.ok(inclina(el.trompo) > inclina(tu.trompo) + 0.15);
  assert.ok(giro(tu.trompo) > antes);
  assert.deepEqual([el.pico, tu.pico], [true, false]);
});
test("contestar una que no te da gasta la tuya", () => {
  const r = enMesa(20);
  pica(r, 0, 0, 0);
  assert.ok(contrapica(r, 1));
  r.lados[1].trompo.pos.x = 15;
  assert.ok(corre(r, TODA).includes("picada falla"));
  assert.equal(r.lados[1].choca, null, "ya no espera");
  assert.equal(r.lados[1].pico, true);
});

test("sin bordo, los tres cuerpos salen volando igual", () => {
  const vuela = (cuerpo, relieve) => {
    const r = enMesa(10, { cuerpos: ["panzon", cuerpo], relieve });
    const suya = rapidezDe(r.lados[1], 1);
    embiste(r, 0, DERECHA, 1);
    while (!r.lados[1].encajo) avanza(r);
    return { sale: suya, va: r.lados[1].trompo.vel.x };
  };
  const cuerpos = ["alto", "panzon", "ancho"];
  const abre = (l) => Math.max(...l) / Math.min(...l);
  const [azotea, patio] = [BARRANCO, undefined].map((rel) =>
    cuerpos.map((c) => vuela(c, rel)),
  );
  assert.ok(abre(azotea.map((q) => q.sale)) < 1.01);
  assert.ok(abre(azotea.map((q) => q.va)) < 1.15, JSON.stringify(azotea));
  assert.ok(abre(patio.map((q) => q.va)) > 1.3, "con bordo, el peso cuenta");
});
