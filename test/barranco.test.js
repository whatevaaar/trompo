// La azotea sin bordo (ADR 0026): el relieve es un dato y caerse pierde.
import assert from "node:assert/strict";
import test from "node:test";
import { azar } from "../src/base/rng.js";
import { vec } from "../src/base/vec.js";
import { giro, ponGiro, trompo } from "../src/fisica/cuerpo.js";
import { DT, enElAire, mundo, paso } from "../src/fisica/mundo.js";
import {
  BARRANCO,
  CERCADO,
  alturaFilo,
  alturaPiso,
  relieveDe,
} from "../src/fisica/relieve.js";
import { CAIDA, aguanta, caidos, cayo } from "../src/partida/caida.js";
import { FINAL, final, sigueFinal } from "../src/partida/final.js";
import { MANOS, tiroDe } from "../src/partida/manos.js";
import { pica } from "../src/partida/picada.js";
import { medida, riesgosa, sePasa } from "../src/partida/orilla.js";
import { anota, partida } from "../src/partida/partida.js";
import { avanza, ronda, tira } from "../src/partida/ronda.js";
import { armados, armar } from "../src/piezas/catalogo.js";
import { ESCENARIOS } from "../src/piezas/escenarios.js";
import { comoAcabo } from "../src/sucesos.js";
import { juega } from "../tools/juega.js";

const A = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const TIRO = { x: 0, z: 0, fuerza: 0.5, jalon: 0.6, mano: 1, ladeo: 0 };
const { radio, hondo } = BARRANCO.filo;
const NIVELES = ["experto", "aprendiz", "novato"];

/** De pie y girando, a esa distancia del centro y con esa rapidez hacia afuera. */
function pon(t, q, v = 0, a = 0) {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const y = alturaPiso(Math.min(q, radio - 0.1), 0, BARRANCO);
  t.pos = vec(c * q, y + t.forma.cm + 0.02, s * q);
  t.vel = vec(c * v, 0, s * v);
  t.eje = vec(0, 1, 0);
  ponGiro(t, 350);
}
/** Los dos lanzados y ya en el piso; el otro, en el centro. */
function enLaOrilla(q, v, a = 0) {
  const r = ronda(A, A, undefined, BARRANCO);
  r.lados.forEach((l) => (l.trompo.dentro = l.lanzado = true));
  pon(r.lados[0].trompo, q, v, a);
  pon(r.lados[1].trompo, 0);
  return r;
}
const corre = (r, s, pasa) => {
  for (let i = 0; i < s / DT && r.gana === null; i++) avanza(r, pasa);
};

test("sin relieve, la física de siempre: las mismas rondas, al paso", () => {
  // Medidas con las reglas del ADR 0047. Si cambian a propósito, se vuelven a escribir: quién gana, pasos, golpes y giros.
  const HUELLA = [
    [1, 6351, 3, 13.94, 443.003],
    [0, 10060, 3, 161.562, 13.853],
    [0, 9910, 1, 231.82, 13.976],
    [0, 4735, 33, 374.163, 13.988],
    [0, 15879, 58, 281.84, 13.994],
    [0, 9350, 5910, 201.618, 13.921],
  ];
  HUELLA.forEach((espera, k) => {
    const lado = (i, mano) => ({ armado: armados()[i % 27], mano });
    const j = juega(
      lado(k * 7, NIVELES[k % 3]),
      lado(k * 11 + 5, NIVELES[(k >> 1) % 3]),
      { semilla: 9000 + k, abre: k % 2 },
    );
    const giros = j.ronda.lados.map(({ trompo: t }) =>
      Number(giro(t).toFixed(3)),
    );
    assert.deepEqual(
      [j.gana, Math.round(j.t / DT), j.golpes, ...giros],
      espera,
    );
  });
});
test("el lugar escoge su relieve, y solo la azotea no tiene bordo", () => {
  for (const [id, { barranco, montones, aviso }] of Object.entries(
    ESCENARIOS,
  )) {
    if (!montones) assert.equal(relieveDe(id), barranco ? BARRANCO : CERCADO);
    assert.equal(!!relieveDe(id).bordo, !barranco);
    assert.equal(!!aviso, !!(barranco || montones), "se avisa");
  }
  assert.ok(ESCENARIOS.azotea.barranco);
});

test("con la punta afuera se vuelca y se va; con la punta adentro, no", () => {
  const cae = (q) => {
    const t = trompo(armar(A));
    pon(t, q);
    t.dentro = true;
    const m = mundo([t], BARRANCO);
    for (let i = 0; i < 0.5 / DT; i++) paso(m);
    return cayo(t, BARRANCO);
  };
  assert.ok(cae(radio + 0.5));
  assert.ok(!cae(radio - 1.5));
});
test("la panza se apoya en el filo: no lo atraviesa de golpe", () => {
  const libre = 0.5 * 981 * 0.15 ** 2;
  const t = trompo(armar(A));
  pon(t, radio + 0.8);
  t.dentro = true;
  const y0 = t.pos.y;
  const m = mundo([t], BARRANCO);
  for (let i = 0; i < 0.15 / DT; i++) paso(m);
  assert.ok(y0 - t.pos.y < libre - 1, "el filo lo detiene un poco");
  assert.ok(
    Math.hypot(t.pos.x, t.pos.z) > radio + 0.8,
    "y lo echa para afuera",
  );
});
test("asomarse y regresar sigue vivo, y se avisa una vez", () => {
  const r = enLaOrilla(radio - 4, 65);
  const van = [];
  corre(r, 1, (s) => s.que === "asoma" && van.push(s.lado));
  const cerca = Math.hypot(r.lados[0].trompo.pos.x, r.lados[0].trompo.pos.z);
  assert.equal(r.gana, null);
  assert.ok(van.length <= 2 && van.every((l) => l === 0));
  assert.ok(van.length, "llegó hasta el filo");
  assert.ok(cerca < radio - 4, "y se regresó");
});
test("caerse pierde la ronda en ese paso, aunque el otro no haya lanzado", () => {
  const van = [];
  const r = enLaOrilla(radio - 1, 140);
  corre(r, 2, (s) => van.push(s.que));
  assert.deepEqual([r.gana, r.motivo], [1, "caida"]);
  assert.equal(van.filter((q) => q === "caida").length, 1);
  assert.ok(r.mundo.t < 0.4);

  const sola = ronda(A, A, undefined, BARRANCO);
  tira(sola, 0, TIRO);
  corre(sola, 0.8);
  pon(sola.lados[0].trompo, radio - 1, 140);
  corre(sola, 1);
  assert.deepEqual([sola.gana, sola.motivo], [1, "caida"]);
  // Cuenta en la partida como cualquier otra.
  const p = partida(0);
  anota(p, sola);
  assert.deepEqual(p.marcador, [0, 1]);
});
test("si se van los dos: el que va más abajo; si van igual, el que gira menos", () => {
  const r = enLaOrilla(radio + 6, 0);
  const [a, b] = r.lados.map((l) => l.trompo);
  pon(b, radio + 6, 0, Math.PI);
  a.pos.y = b.pos.y = alturaFilo(BARRANCO) - CAIDA.hunde - 1;
  a.pos.y -= 0.5;
  assert.deepEqual(caidos(r), [0, 1]);
  a.pos.y += 1;
  assert.deepEqual(caidos(r), [1, 0]);
  a.pos.y = b.pos.y;
  ponGiro(a, 200);
  assert.deepEqual(caidos(r), [0, 1]);
  ponGiro(a, 500);
  assert.deepEqual(caidos(r), [1, 0]);
});
test("con bordo nadie se cae, por fuerte que lo avienten", () => {
  const r = ronda(A, A);
  assert.deepEqual(caidos(r), []);
  assert.equal(aguanta({ x: 20, z: 0 }, { x: 1, z: 0 }, CERCADO), Infinity);
});

test("nada se queda cayendo ni atorado: toda ronda acaba, y siempre igual", () => {
  let caidas = 0;
  for (let k = 0; k < 90; k++) {
    const mano = NIVELES[k % 3];
    const lado = (i) => ({ armado: armados()[i % 27], mano });
    const va = () =>
      juega(lado(k * 5), lado(k * 7 + 3), {
        semilla: 700 + k,
        abre: k % 2,
        relieve: BARRANCO,
      });
    const j = va();
    assert.ok(j.gana === 0 || j.gana === 1, `${k} no acabó`);
    assert.ok(j.t < 60, `${k}: ${j.t} s`);
    if (j.motivo === "caida") caidas++;
    if (k < 9) {
      const otra = va();
      assert.deepEqual([otra.gana, otra.t], [j.gana, j.t]);
    }
  }
  assert.ok(caidas > 5, `${caidas}`);
});
test("al acabar, el que se cayó llega hasta abajo y el otro se queda arriba", () => {
  for (let a = 0; a < 6; a++) {
    const r = enLaOrilla(radio - 1, 140, a);
    corre(r, 2);
    const f = final(r);
    let [fondo, cuando] = [0, 0];
    for (let t = 0; t < 1.2; t += 1 / 60) {
      sigueFinal(r, f, 1 / 60, false);
      const { trompo } = r.lados[0];
      fondo = Math.min(fondo, trompo.pos.y);
      if (trompo.dentro) cuando = t;
    }
    assert.ok(fondo < 5 - hondo, `se ve caer completo: ${fondo}`);
    assert.ok(cuando < FINAL.lento, "antes de la caja");
    const { trompo: gano } = r.lados[1];
    assert.ok(gano.dentro && !enElAire(gano, BARRANCO));
    assert.deepEqual([r.gana, r.motivo], [1, "caida"]);
  }
});

test("la mano mide la orilla: hacia afuera embiste menos, o ni embiste", () => {
  const r = enLaOrilla(radio - 5, 0);
  const seguro = { ...MANOS.experto, orilla: 0 };
  const va = (x) => medida(r, 0, { x, z: 0 }, seguro, azar(1));
  const [fuera, dentro] = [va(1), va(-1)];
  assert.ok(dentro !== null && dentro > (fuera ?? 0), `${fuera} ${dentro}`);
  // En el aire, ni pensarlo.
  r.lados[0].trompo.pos.y += 8;
  assert.equal(va(-1), null);
  // Con bordo no hay qué medir, ni gasta azar.
  const conBordo = ronda(A, A);
  const rand = () => assert.fail("gastó azar");
  assert.equal(medida(conBordo, 0, { x: 1, z: 0 }, seguro, rand), 1);
});
test("la mano no apunta su tiro ni su picada al vacío", () => {
  for (const nivel of NIVELES)
    for (let k = 0; k < 300; k++) {
      const r = ronda(A, A, undefined, BARRANCO);
      const t = tiroDe(r, 0, MANOS[nivel], azar(k));
      assert.ok(Math.hypot(t.x, t.z) <= BARRANCO.circulo + 1e-9, nivel);
    }
  const r = enLaOrilla(-15, 0);
  const seguro = { ...MANOS.experto, orilla: 0 };
  const orilla = { x: radio - 1, z: 0 };
  assert.ok(sePasa(r, 0, orilla, seguro, azar(1)));
  assert.ok(riesgosa(r, 0, orilla), "y a ti se te avisa");
  assert.ok(!riesgosa(r, 0, { x: -10, z: 0 }));
  assert.ok(!riesgosa(ronda(A, A), 0, orilla), "con bordo, nunca");
});

test("el aviso de tu picada le atina: casi todas las que se caen venían avisadas", () => {
  const rand = azar(3);
  const van = { avisada: 0, sorpresa: 0, enVano: 0, segura: 0 };
  for (let k = 0; k < 500; k++) {
    const r = enLaOrilla(20 * Math.sqrt(rand()), 0, 7 * rand());
    // El otro no estorba.
    const { trompo: otro } = r.lados[1];
    const [q, a] = [8 + 14 * rand(), 7 * rand()];
    const p = { x: q * Math.cos(a), z: q * Math.sin(a) };
    const aviso = riesgosa(r, 0, p);
    if (!pica(r, 0, p.x, p.z)) continue;
    for (let i = 0; i < 1.5 / DT && r.gana === null; i++) {
      otro.pos.y = 60;
      otro.vel.y = 0;
      avanza(r);
    }
    const cae = r.motivo === "caida";
    if (cae) van[aviso ? "avisada" : "sorpresa"]++;
    else van[aviso ? "enVano" : "segura"]++;
  }
  assert.ok(van.avisada > 3 * van.sorpresa, JSON.stringify(van));
  assert.ok(van.segura > 5 * van.enVano, JSON.stringify(van));
});

test("la caja dice que se fue pa’ abajo", () => {
  const dice = (gana, marcador) => {
    const p = { ...partida(0), marcador };
    const r = { gana, motivo: "caida" };
    anota(p, r);
    return comoAcabo(r, p, "Merengue");
  };
  assert.equal(dice(0, [0, 0]).pie, "Se fue pa’ abajo el suyo");
  assert.deepEqual(dice(1, [0, 0]).titulo, ["¡Azotaste!"]);
  assert.equal(dice(1, [0, 1]).pie, "Se fue pa’ abajo el tuyo · 0 – 2");
});
