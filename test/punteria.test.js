// La puntería de la picada: con la marca en el cuerpo del rival, a su eje.
import assert from "node:assert/strict";
import test from "node:test";
import { mas, menos, unidad, vec } from "../src/base/vec.js";
import { ladea } from "../src/fisica/cuerpo.js";
import { alturaPiso } from "../src/fisica/mundo.js";
import { apunta } from "../src/partida/punteria.js";
import { ronda } from "../src/partida/ronda.js";

const A = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
// Más o menos donde anda la cámara en vertical.
const OJO = vec(0, 32, 40);
// Lo que mide un pixel a la distancia del cuerpo (cm).
const PIXEL = 0.05;
// Lo más que puede correr la diana por cada pixel de dedo (cm).
const TOPE = 0.6;

/** El tuyo a la izquierda y el rival a la derecha, de pie. */
function puestos() {
  const r = ronda(A, A);
  r.lados.forEach(({ trompo: t }, i) => {
    const x = i ? 6 : -6;
    t.pos = vec(x, alturaPiso(x, 0) + t.forma.cm, 0);
    t.dentro = true;
  });
  return r;
}
const cuerpo = ({ pos, forma }) =>
  mas(pos, vec(0, forma.esferas[1].z - forma.cm, 0));
/** Pone la marca encima de ese punto. → dónde caería y qué piso tapa. */
function marca(r, donde) {
  const hacia = unidad(menos(donde, OJO));
  let y = 0;
  let piso;
  for (let i = 0; i < 8; i++) {
    piso = mas(OJO, hacia, (y - OJO.y) / hacia.y);
    y = alturaPiso(piso.x, piso.z);
  }
  return { piso, cae: apunta(r, 0, piso, { de: OJO, hacia }) };
}
const lejos = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Los rumbos de la pantalla, vistos desde el ojo.
const mira = unidad(menos(vec(6, 3, 0), OJO));
const LADO = unidad(vec(-mira.z, 0, mira.x));
const ARRIBA = unidad(mas(vec(0, 1, 0), mira, -mira.y));
const RUMBOS = [
  LADO,
  mas(vec(), LADO, -1),
  ARRIBA,
  mas(vec(), ARRIBA, -1),
  unidad(mas(LADO, ARRIBA)),
];

test("puntería: del centro al 60 % del cuerpo, cae en su eje", () => {
  const r = puestos();
  const { trompo: t } = r.lados[1];
  const c = cuerpo(t);
  assert.ok(lejos(marca(r, c).piso, t.pos) > 3, "el piso que tapa está atrás");
  for (const d of RUMBOS)
    for (const k of [0, 0.3, 0.59]) {
      const { cae } = marca(r, mas(c, d, k * t.forma.radio));
      assert.ok(lejos(cae, t.pos) < 1e-9);
    }
});

test("puntería: en la orilla y fuera, cae donde se ve", () => {
  const r = puestos();
  const { trompo: t } = r.lados[1];
  for (const d of RUMBOS)
    for (const k of [1.01, 1.5, 3]) {
      const { cae, piso } = marca(r, mas(cuerpo(t), d, k * t.forma.radio));
      assert.ok(lejos(cae, piso) < 1e-9);
    }
});

test("puntería: ni el trompo propio, ni un rival que no está o que vuela", () => {
  const r = puestos();
  const [a, b] = r.lados.map((l) => l.trompo);
  const igual = ({ cae, piso }) => assert.ok(lejos(cae, piso) < 1e-9);
  igual(marca(r, cuerpo(a)));
  b.pos.y += b.forma.radio;
  igual(marca(r, cuerpo(b)));
  b.pos.y -= b.forma.radio;
  b.dentro = false;
  igual(marca(r, cuerpo(b)));
});

test("puntería: la diana no brinca al entrar ni al salir del cuerpo", () => {
  const r = puestos();
  const { trompo: t } = r.lados[1];
  for (const d of RUMBOS) {
    let antes = null;
    for (let q = 2 * t.forma.radio; q > 0; q -= PIXEL) {
      const { cae } = marca(r, mas(cuerpo(t), d, q));
      if (antes) assert.ok(lejos(cae, antes) < TOPE);
      antes = cae;
    }
  }
});

test("puntería: si el rival bambolea en su lugar, la diana no se mueve", () => {
  const r = puestos();
  const { trompo: t } = r.lados[1];
  const donde = mas(cuerpo(t), LADO, 0.8 * t.forma.radio);
  const { cae } = marca(r, donde);
  for (const eje of [vec(1), vec(0, 0, 1), vec(-1)]) {
    ladea(t, eje, 0.3);
    assert.ok(lejos(marca(r, donde).cae, cae) < 1e-9);
  }
});
