import assert from "node:assert/strict";
import test from "node:test";
import { azar } from "../src/base/rng.js";
import { cruz, gira, largo, unidad, vec } from "../src/base/vec.js";
import {
  energia,
  giro,
  inclina,
  libre,
  ponGiro,
  trompo,
} from "../src/fisica/cuerpo.js";
import { DT, G, PISO, detenido, mundo, paso } from "../src/fisica/mundo.js";
import { armados, armar, nombre } from "../src/piezas/catalogo.js";

const BOLA = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const CLAVO = { ...BOLA, punta: "clavo" };
const puesto = (armado, w, ang = 0, x = 0) => {
  const t = trompo(armar(armado));
  t.eje = unidad(vec(Math.sin(ang), Math.cos(ang), 0));
  t.pos = vec(x, t.forma.cm + 0.05, 0);
  ponGiro(t, w);
  return t;
};
const corre = (m, s) => {
  for (let i = 0; i < s / DT; i++) paso(m);
};

test("libre: conserva el momento angular y la energía", () => {
  const t = puesto(BOLA, 200, 0.4);
  t.L = gira(t.L, vec(0, 0, 1), 0.3);
  const [L, E, w] = [largo(t.L), energia(t, 0), giro(t)];
  for (let i = 0; i < 5000; i++) libre(t, DT);
  assert.ok(Math.abs(largo(t.L) / L - 1) < 1e-9);
  assert.ok(Math.abs(energia(t, 0) / E - 1) < 1e-6);
  assert.ok(Math.abs(giro(t) / w - 1) < 1e-6);
});

test("precede a la velocidad de la teoría: Ω = m·g·l / (I·ω)", () => {
  const t = puesto(CLAVO, 300, 0.15);
  const m = mundo([t]);
  corre(m, 0.3);
  const rumbo = () => Math.atan2(-t.eje.z, t.eje.x);
  let [antes, gira, w, n] = [rumbo(), 0, 0, 0];
  for (; n < 1 / DT; n++) {
    paso(m);
    const a = rumbo();
    gira += Math.atan2(Math.sin(a - antes), Math.cos(a - antes));
    antes = a;
    w += giro(t);
  }
  const { masa, cm, giro: I } = t.forma;
  const teoria = (masa * G * cm) / (I * (w / n));
  // El par actúa en la mesa hundida y con la punta deslizando: 20 %.
  assert.ok(Math.abs(gira / teoria - 1) < 0.2, `${gira} contra ${teoria}`);
});

test("dormido se queda de pie; sin giro se cae", () => {
  const vivo = puesto(BOLA, 250, 0.02);
  const quieto = puesto(BOLA, 0, 0.02);
  corre(mundo([vivo]), 5);
  corre(mundo([quieto]), 5);
  assert.ok(inclina(vivo) < 0.1);
  assert.ok(inclina(quieto) > 0.5);
});

test("el piso nunca da energía", () => {
  const t = puesto(BOLA, 250, 0.3, 6);
  const m = mundo([t]);
  let E = energia(t, G);
  for (let i = 0; i < 12000; i++) {
    paso(m);
    const e = energia(t, G);
    assert.ok(e < E * 1.001 + 1, `paso ${i}: ${E} → ${e}`);
    E = Math.min(E, e);
  }
});

test("un choque conserva el momento y no da energía", () => {
  const a = puesto(BOLA, 250);
  const b = puesto(CLAVO, 250);
  a.pos = vec(-2.7, 50, 0);
  b.pos = vec(2.7, 50, 0);
  a.vel = vec(80, 0, 0);
  const m = mundo([a, b]);
  const px = () => a.vel.x * a.forma.masa + b.vel.x * b.forma.masa;
  const total = () => energia(a, G) + energia(b, G);
  const [p, E] = [px(), total()];
  let golpes = 0;
  for (let i = 0; i < 100; i++) {
    paso(m);
    golpes += m.golpes.length;
  }
  assert.ok(golpes > 0);
  assert.ok(Math.abs(px() - p) < 1e-6);
  assert.ok(total() <= E * 1.0001);
});

test("girando igual chocan las superficies; al revés, el lento roba giro", () => {
  const choque = (wa, wb) => {
    const a = puesto(BOLA, wa);
    const b = puesto(BOLA, wb);
    a.pos = vec(-2.65, 50, 0);
    b.pos = vec(2.65, 50, 0);
    a.vel = vec(100, 0, 0);
    corre(mundo([a, b]), 0.05);
    return [Math.abs(giro(a)), Math.abs(giro(b))];
  };
  const [ia, ib] = choque(250, 150);
  assert.ok(ia < 250 && ib < 150);
  const [oa, ob] = choque(250, -150);
  assert.ok(oa < 250 && ob > 150);
});

test("montado: descansa sobre el otro, que carga con los dos", () => {
  const abajo = puesto(BOLA, 250);
  const arriba = puesto(CLAVO, 250);
  arriba.pos = vec(0, abajo.forma.alto + arriba.forma.cm + 0.05, 0);
  const m = mundo([abajo, arriba]);
  corre(m, 0.5);
  assert.ok(arriba.pos.y > abajo.forma.alto, "sigue encima");
  assert.ok(250 - giro(abajo) > 2 * (250 - giro(arriba)));
});

test("fuera del círculo se gasta más giro", () => {
  const dura = (x) => {
    const t = puesto(BOLA, 250, 0, x);
    corre(mundo([t]), 0.5);
    return giro(t);
  };
  assert.ok(dura(PISO.circulo + 6) < dura(PISO.circulo - 6));
});

test("todo armado baila, se detiene y nada se vuelve NaN", () => {
  for (const a of armados()) {
    const t = puesto(a, 280, 0.1, 5);
    const m = mundo([t]);
    while (!detenido(t) && m.t < 90) paso(m);
    assert.ok(m.t > 8 && m.t < 90, `${nombre(a)}: ${m.t} s`);
    assert.ok(Number.isFinite(t.pos.x + t.pos.y + t.eje.y));
  }
});

test("la misma semilla da el mismo azar", () => {
  const [a, b] = [azar(7), azar(7)];
  for (let i = 0; i < 50; i++) assert.equal(a(), b());
  assert.ok(largo(cruz(vec(1), vec(0, 1))) === 1);
});
