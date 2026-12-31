// Quién le gana a quién (ADR 0017 y 0018): una acción contra otra, en la
// situación concreta. Después nadie hace nada más y se ve quién aguanta.
import { azar, rango } from "../src/base/rng.js";
import { vec } from "../src/base/vec.js";
import { DT, alturaPiso } from "../src/fisica/mundo.js";
import { embiste } from "../src/partida/embestida.js";
import { giroNominal } from "../src/partida/lanzar.js";
import { pica } from "../src/partida/picada.js";
import { avanza, ronda } from "../src/partida/ronda.js";

// A qué distancia empiezan (cm), qué tan rápido van (cm/s) y con qué parte del
// giro de un buen jalón.
const LEJOS = [8, 18];
const VAN = [0, 20];
const QUEDA = [0.7, 1];
// Lo que tarda en contestar una persona (s), con su error al caer (cm).
const TARDA = [0.24, 0.34];
const TINO = 1.5;
const TOPE = 60;

/** Las dos acciones: qué hace el primero al empezar y cómo contesta el otro. */
const HACEN = {
  embiste: (r) => {
    const [a, b] = r.lados.map((l) => l.trompo.pos);
    embiste(r, 0, { x: b.x - a.x, z: b.z - a.z }, 1);
  },
  pica: (r, rand) => {
    const { pos } = r.lados[1].trompo;
    const [x, z] = [pos.x, pos.z].map((q) => q + rango(rand, [-TINO, TINO]));
    pica(r, 0, x, z);
  },
};
const CONTESTAN = {
  nada: () => {},
  // Se clava al ver el aviso, lo que tarda una persona, y suelta al pasar.
  planta: (r) => {
    r.lados[1].aprieta = !!r.lados[0].embiste || r.lados[1].encajo !== null;
  },
  // Ya estaba clavado cuando le avisaron, y ahí se quedó.
  clavado: (r) => {
    r.lados[1].aprieta = !!(r.lados[0].pica ?? r.lados[0].embiste);
  },
  quita: (r, rand, ya) => {
    const a = rand() * 2 * Math.PI;
    if (ya) embiste(r, 1, { x: Math.cos(a), z: Math.sin(a) }, 1);
  },
};

function pon(l, x, rand) {
  const { trompo: t } = l;
  const a = rand() * 2 * Math.PI;
  const v = rango(rand, VAN);
  t.pos = vec(x, alturaPiso(x, 0) + t.forma.cm, 0);
  t.vel = vec(v * Math.cos(a), 0, v * Math.sin(a));
  t.L = vec(0, giroNominal(t) * rango(rand, QUEDA) * t.forma.giro, 0);
  t.dentro = l.lanzado = true;
}
/** Una situación. → si ganó el que ataca. */
export function contra(armado, hace, contesta, semilla) {
  const rand = azar(semilla);
  const r = ronda(armado, armado);
  const x = -rango(rand, LEJOS) / 2;
  r.lados.forEach((l, i) => pon(l, i ? -x : x, rand));
  const tarda = contesta === "clavado" ? 0 : rango(rand, TARDA);
  HACEN[hace](r, rand);
  let pasos = Math.round(tarda / DT);
  while (r.gana === null && r.mundo.t < TOPE) {
    avanza(r);
    if (pasos-- <= 0) CONTESTAN[contesta](r, rand, pasos === -1);
  }
  return r.gana === 0;
}
