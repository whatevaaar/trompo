import assert from "node:assert/strict";
import test from "node:test";
import { CAJA, dondeCae } from "../src/dibujo/remate.js";
import { giro, inclina } from "../src/fisica/cuerpo.js";
import { BORDO, detenido } from "../src/fisica/mundo.js";
import {
  FINAL,
  adelanta,
  final,
  sigueFinal,
  suenaEnFinal,
} from "../src/partida/final.js";
import { partida, anota } from "../src/partida/partida.js";
import { comoAcabo } from "../src/sucesos.js";
import { juega } from "../tools/juega.js";

const CUADRO = 1 / 60;
const armado = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const acabada = (semilla) =>
  juega({ armado, mano: "experto" }, { armado, mano: "experto" }, { semilla })
    .ronda;
/** Corre el final → [segundo, qué]. */
const corre = (r, f, s, todo = false) => {
  const horas = [];
  for (let t = 0; t < s; t += CUADRO) {
    const h = sigueFinal(r, f, CUADRO, todo);
    if (h) horas.push(h);
  }
  return horas;
};

test("se cae, remata y sigue; en ese orden y sin alargar la ronda", () => {
  const r = acabada(1);
  assert.deepEqual(corre(r, final(r), 5), ["tumba", "remate", "sigue"]);
  // Antes eran 2.2 s de letrero.
  const total = FINAL.lento + FINAL.calla + FINAL.queda;
  assert.ok(total - 2.2 < 1.5, `${total}`);
});
test("acabada la partida, se queda hasta que alguien escoja", () => {
  const r = acabada(1);
  assert.deepEqual(corre(r, final(r), 9, true), ["tumba", "remate"]);
});
test("el final no cambia quién ganó, por qué ni las piezas", () => {
  for (let s = 0; s < 12; s++) {
    const r = acabada(s);
    const { gana, motivo } = r;
    const piezas = structuredClone(r.lados.map((l) => l.piezas));
    corre(r, final(r), 5);
    assert.deepEqual([r.gana, r.motivo], [gana, motivo]);
    assert.deepEqual(
      r.lados.map((l) => l.piezas),
      piezas,
    );
    const [arriba, abajo] = [gana, 1 - gana].map((i) => r.lados[i].trompo);
    assert.ok(inclina(abajo) > 0.9, `${s}: el que perdió queda acostado`);
    assert.ok(detenido(abajo) || Math.abs(giro(abajo)) < 40);
    assert.ok(inclina(arriba) < inclina(abajo));
  }
});
test("un toque lo adelanta, pero no el último de la pelea", () => {
  const r = acabada(1);
  const f = final(r);
  adelanta(f);
  assert.equal(f.t, 0);
  corre(r, f, FINAL.atiende + 0.05);
  adelanta(f);
  assert.equal(sigueFinal(r, f, CUADRO, false), "remate");
  adelanta(f);
  assert.equal(sigueFinal(r, f, CUADRO, false), "sigue");
});
test("el que perdió se acaba como moneda; el que ganó calla y luego raspa solo", () => {
  const r = acabada(1);
  const suena = (t, i) => suenaEnFinal(r, { t, sobra: 0 }, i);
  const [gana, pierde] = [r.gana, 1 - r.gana];
  assert.equal(suena(0, gana).fuerza, 1);
  assert.equal(suena(FINAL.lento, gana).fuerza, 0);
  assert.equal(suena(FINAL.lento + FINAL.calla, gana).fuerza, FINAL.vuelve);
  assert.equal(suena(20, gana).fuerza, 0);
  assert.equal(suena(0, gana).cae, undefined);
  assert.deepEqual(suena(0.4, pierde), { fuerza: 0, cae: 0.4, acabo: true });
});

test("la caja no cae sobre tu trompo ni se sale del bordo", () => {
  const [w, , d] = CAJA.cm;
  for (const como of [0, 1])
    for (let a = 0; a < 2 * Math.PI; a += 0.3)
      for (const q of [0, 8, 16, 24]) {
        const mio = { x: q * Math.cos(a), z: q * Math.sin(a) };
        const p = dondeCae(mio, { x: -mio.x, z: -mio.z - 3 }, como);
        const donde = `${como} ${JSON.stringify(mio)} ${JSON.stringify(p)}`;
        const dx = Math.abs(p.x - mio.x) - w / 2;
        const dz = Math.abs(p.z - mio.z) - d / 2;
        assert.ok(Math.max(dx, dz) > 1.5, donde);
        // Ni atrás de ella, donde no se vería.
        const tapado = mio.z < p.z && p.z - mio.z < 9 && dx < -1;
        assert.ok(!tapado, `tapado: ${donde}`);
        const lejos = Math.hypot(Math.abs(p.x) + w / 2, Math.abs(p.z) + d / 2);
        assert.ok(lejos < BORDO.radio + 1, donde);
      }
});
test("la caja dice qué pasó", () => {
  const dice = (gana, marcador, motivo = "detenido") => {
    const p = { ...partida(0), marcador };
    const r = { gana, motivo };
    anota(p, r);
    return comoAcabo(r, p, "Merengue");
  };
  assert.equal(dice(0, [0, 0]).pie, "Se detuvo el suyo");
  assert.equal(dice(1, [0, 0], "rotura").pie, "Se rompió el tuyo");
  assert.equal(dice(0, [1, 1]).pie, "Ganaste la partida 2 – 1");
  assert.equal(dice(1, [0, 1]).pie, "Ganó Merengue 2 – 0");
  assert.ok(dice(1, [0, 1]).todo && !dice(1, [0, 0]).todo);
});
