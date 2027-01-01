// Los montones de la Carpintería (ADR 0033): son un dato del relieve, sin
// escalones, y todo lo que provocan sale de la altura y la pendiente.
import assert from "node:assert/strict";
import test from "node:test";
import { asienta } from "../src/dibujo/montones.js";
import { dondeQueda } from "../src/dibujo/premio.js";
import { CAJA, dondeCae } from "../src/dibujo/remate.js";
import { largo, menos, vec } from "../src/base/vec.js";
import { energia, ponGiro, trompo } from "../src/fisica/cuerpo.js";
import { DT, G, detenido, mundo, paso } from "../src/fisica/mundo.js";
import {
  BORDO,
  CERCADO,
  LOMAS,
  alturaPiso,
  apoya,
  pendiente,
  relieveDe,
} from "../src/fisica/relieve.js";
import { embiste } from "../src/partida/embestida.js";
import { giroNominal } from "../src/partida/lanzar.js";
import { CAMINO, camino } from "../src/partida/lomas.js";
import { pica } from "../src/partida/picada.js";
import { avanza, ronda } from "../src/partida/ronda.js";
import { armados, armar, nombre } from "../src/piezas/catalogo.js";
import { juega } from "../tools/juega.js";

const A = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const { montones } = LOMAS;
const [FONDO] = montones;
const lejos = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

/** De pie, girando y apoyado en el piso. */
function pon(t, x, z, vel = vec(), rel = LOMAS) {
  t.pos = vec(x, alturaPiso(x, z, rel) + t.forma.cm + 0.005, z);
  t.vel = vel;
  t.eje = vec(0, 1, 0);
  ponGiro(t, 0.9 * giroNominal(t));
  t.dentro = true;
  return t;
}
const solo = (x, z, vel, rel, armado = A) =>
  mundo([pon(trompo(armar(armado)), x, z, vel, rel)], rel ?? LOMAS);
const corre = (m, s, para = () => false) => {
  for (let i = 0; i < s / DT && !para(m.trompos[0]); i++) paso(m);
  return m.trompos[0];
};
const rapidez = ({ vel }) => Math.hypot(vel.x, vel.z);
/** Los dos en la mesa, en esos puntos. */
function enMesa([a, b], rel = LOMAS) {
  const r = ronda(A, A, undefined, rel);
  r.lados.forEach((l, i) => {
    l.lanzado = true;
    pon(l.trompo, ...(i ? b : a), vec(), rel);
  });
  return r;
}

test("solo la Carpintería tiene montones, y lo demás es el ruedo de siempre", () => {
  assert.equal(relieveDe("carpinteria"), LOMAS);
  for (const id of ["patio", "cancha", "azotea"])
    assert.equal(relieveDe(id).montones, null);
  assert.deepEqual({ ...LOMAS, montones: null }, CERCADO);
});
test("son tres, separados, con el centro libre y sin tocar el bordo", () => {
  assert.equal(montones.length, 3);
  montones.forEach((m, i) => {
    const q = Math.hypot(m.x, m.z);
    assert.ok(q - m.radio > 6, "el centro queda libre");
    assert.ok(q + m.radio < BORDO.radio - 5, "y se pasa por atrás");
    const otro = montones[(i + 1) % montones.length];
    assert.ok(lejos(m, otro) > m.radio + otro.radio + 5, "y entre ellos");
  });
  const t = pon(trompo(armar(A)), 0, 0);
  assert.equal(t.pos.y, pon(trompo(armar(A)), 0, 0, vec(), CERCADO).pos.y);
});
test("ni la altura ni la normal dan brincos, y la pendiente es la de la altura", () => {
  const h = 0.01;
  for (let a = 0; a < 7; a += 0.7) {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    let antes = null;
    for (let q = 0; q < FONDO.radio + 1; q += h) {
      const [x, z] = [FONDO.x + c * q, FONDO.z + s * q];
      const alto = alturaPiso(x, z, LOMAS);
      const p = pendiente(x, z, LOMAS);
      const dx = alturaPiso(x + h, z, LOMAS) - alturaPiso(x - h, z, LOMAS);
      assert.ok(Math.abs(dx / (2 * h) - p.x) < 1e-3);
      const { n } = apoya(vec(x, alto, z), 1, LOMAS);
      if (antes) {
        assert.ok(Math.abs(alto - antes.alto) < 0.5 * h);
        assert.ok(largo(menos(n, antes.n)) < 0.5 * h);
      }
      antes = { alto, n };
    }
  }
});
test("cruzarlos no da energía", () => {
  const m = solo(1.5, -4, vec(0, 0, -130));
  const [t] = m.trompos;
  let antes = energia(t, G);
  for (let i = 0; i < 2 / DT; i++) {
    paso(m);
    const e = energia(t, G);
    assert.ok(e < antes * (1 + 1e-4), `${i}: ${antes} → ${e}`);
    antes = e;
  }
});
test("la subida frena, la bajada no, y la falda desvía", () => {
  const llega = (rel) =>
    rapidez(
      corre(solo(0, -6, vec(0, 0, -150), rel), 1, (t) => t.pos.z < FONDO.z),
    );
  assert.ok(llega(LOMAS) < 0.94 * llega(CERCADO));
  const baja = (rel) =>
    rapidez(
      corre(
        solo(0, FONDO.z + 2, vec(0, 0, 90), rel),
        1,
        (t) => t.pos.z > FONDO.z + FONDO.radio,
      ),
    );
  assert.ok(baja(LOMAS) > baja(CERCADO));
  const cruza = (rel) =>
    corre(solo(2.5, -5, vec(0, 0, -110), rel), 1, (t) => t.pos.z < -18).pos.x;
  assert.ok(cruza(LOMAS) > cruza(CERCADO) + 0.4);
});
test("una embestida pega menos cuesta arriba", () => {
  const golpe = (rel) => {
    const r = enMesa(
      [
        [0, -3],
        [0, FONDO.z],
      ],
      rel,
    );
    embiste(r, 0, { x: 0, z: -1 }, 1);
    let fuerte = 0;
    for (let i = 0; i < 0.5 / DT; i++)
      avanza(r, (s) => {
        if (s.que === "golpe") fuerte = Math.max(fuerte, s.golpe.fuerza);
      });
    return fuerte;
  };
  assert.ok(golpe(LOMAS) < 0.93 * golpe(CERCADO));
});
test("la cima suelta a cualquiera, aunque se plante, y nadie se queda atorado", () => {
  for (const m of montones)
    for (const armado of armados()) {
      const t = corre(
        solo(m.x + 0.05, m.z, vec(), LOMAS, armado),
        4,
        ({ pos }) => lejos(pos, m) > m.radio,
      );
      assert.ok(lejos(t.pos, m) > m.radio, `${nombre(armado)} se quedó`);
      assert.ok(!detenido(t));
    }
  const r = enMesa([
    [FONDO.x + 0.3, FONDO.z],
    [0, 18],
  ]);
  const [l] = r.lados;
  l.aprieta = true;
  for (let i = 0; i < 3 / DT && lejos(l.trompo.pos, FONDO) < 4; i++) avanza(r);
  assert.ok(l.planta === 1 && lejos(l.trompo.pos, FONDO) >= 4, "se resbala");
});
test("quien cae de una picada en la cima se resbala", () => {
  const r = enMesa([
    [0, 2],
    [0, 20],
  ]);
  assert.ok(pica(r, 0, FONDO.x + 0.3, FONDO.z));
  const { trompo: t } = r.lados[0];
  let arriba = false;
  for (let i = 0; i < 3 / DT; i++) {
    avanza(r);
    const d = lejos(t.pos, FONDO);
    arriba ||= !r.lados[0].pica && d < 2;
    if (arriba && d > FONDO.radio) return;
  }
  assert.fail(arriba ? "se quedó arriba" : "no cayó ahí");
});
test("toda ronda acaba, y siempre igual", () => {
  const NIVELES = ["experto", "aprendiz", "novato"];
  for (let k = 0; k < 45; k++) {
    const lado = (i) => ({ armado: armados()[i % 27], mano: NIVELES[k % 3] });
    const va = () =>
      juega(lado(k * 5), lado(k * 7 + 3), {
        semilla: 900 + k,
        abre: k % 2,
        relieve: LOMAS,
      });
    const j = va();
    assert.ok(j.gana === 0 || j.gana === 1, `${k} no acabó`);
    assert.ok(j.t < 60 && j.motivo !== "caida");
    if (k > 5) continue;
    const otra = va();
    assert.deepEqual([otra.gana, otra.t], [j.gana, j.t]);
  }
});
test("la mano lee el camino: cuesta arriba se aguanta y cuesta abajo se anima", () => {
  const antes = [0, FONDO.z + FONDO.radio + 1];
  const atras = [0, FONDO.z - FONDO.radio - 1];
  const cima = [0, FONDO.z];
  const va = (a, b, rel) => camino(enMesa([a, b], rel), 0);
  assert.equal(va(antes, cima), CAMINO.sube);
  assert.equal(va(antes, atras), CAMINO.sube, "hay uno en medio");
  assert.equal(va(cima, antes), CAMINO.baja);
  assert.equal(va([-3, 0], [3, 0]), 1);
  assert.equal(va(antes, cima, CERCADO), 1, "sin montones, como siempre");
});
/** Lo más cerca de `v` que llega algo centrado en `en`, así de ancho. */
const cerca = (v, en, ancho) =>
  Math.min(en + ancho / 2, Math.max(en - ancho / 2, v));
test("ni la caja ni el premio quedan atravesados por un montón", () => {
  const [w, , d] = CAJA.cm;
  const nunca = { x: 99, z: 99 };
  for (const mide of [
    [w, d],
    [w * CAJA.grande, d * CAJA.grande],
    [8.4, 8.4],
    [3, 3],
  ])
    for (const m of montones)
      for (let dx = -9; dx <= 9; dx += 1.5)
        for (let dz = -9; dz <= 9; dz += 1.5) {
          const p = { x: m.x + dx, z: m.z + dz };
          const y = asienta(p, mide, LOMAS);
          // Lo más cerca de la cima que pisa: ahí es donde más asomaría.
          const x = cerca(m.x, p.x, mide[0]);
          const z = cerca(m.z, p.z, mide[1]);
          assert.ok(y >= alturaPiso(x, z, LOMAS));
          assert.ok(y <= alturaPiso(p.x, p.z, CERCADO) + 2);
        }
  // Sin montones, a la altura de su centro, como siempre.
  assert.equal(asienta({ x: 9, z: 4 }, [13, 4], CERCADO), alturaPiso(9, 4));
  // Y la pieza cae junto a la caja, no encima, en cualquiera de los tres.
  for (const m of montones) {
    const caja = dondeCae(m, nunca, 0, CAJA.grande, LOMAS);
    const p = dondeQueda(caja, [m], LOMAS);
    assert.ok(Math.abs(p.x - caja.x) > (w * CAJA.grande) / 2 + 2);
  }
});
