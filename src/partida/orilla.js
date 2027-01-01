// Cómo cuida la orilla una mano simulada, y cómo la aprovecha (ADR 0026). Juzga
// con lo que se ve: qué tan cerca está, hacia dónde y qué tan rápido.
import { entre } from "../base/num.js";
import { normal } from "../base/rng.js";
import { inclina } from "../fisica/cuerpo.js";
import { enElAire } from "../fisica/mundo.js";
import { faltaAlFilo } from "../fisica/relieve.js";
import { aguanta } from "./caida.js";
import { EMBESTIDA, rapidezDe } from "./embestida.js";
import { PICADA } from "./picada.js";
import { rival } from "./rival.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Lugar } from "./caida.js" */
/** @import { Mano } from "./manos.js" */
/** @import { Ronda } from "./ronda.js" */

export const ORILLA = {
  // Embiste a lo más con esta parte de lo que lo sacaría si falla.
  cabe: 0.65,
  // Ladeado se va más fácil: lo que aguanta de menos por cada rad.
  ladeado: 0.9,
  // Con qué parte de su rapidez sale el otro de un buen golpe.
  empuja: 0.95,
  // Se la juega a toda potencia si el otro está así de cerca de él y así de
  // cerca de la orilla (cm).
  segura: 12,
  arrinconado: 14,
  // Qué tan seguido embiste a quien puede tirar: tantas veces su malicia.
  tienta: 13,
  // Una picada saca más que rodar igual de rápido: llega ya sobre la orilla y
  // bota. Medido: con esto se avisa del 83 % de las que se caen.
  resbala: 1.35,
};
/** Lo que cree que se necesita para irse al vacío desde ahí (cm/s).
 * @type {(r: Ronda, p: Lugar, rumbo: Lugar, m: Mano, rand: Azar) => number} */
const cree = (r, p, rumbo, m, rand) =>
  aguanta(p, rumbo, r.mundo.relieve) * Math.max(0, 1 + normal(rand) * m.orilla);

/** Si un buen golpe para allá tira al otro.
 * @type {(r: Ronda, i: number) => boolean} */
export function loTira(r, i) {
  if (!r.mundo.relieve.filo) return false;
  const [a, b] = [r.lados[i], r.lados[rival(r, i)]].map((l) => l.trompo.pos);
  const rumbo = { x: b.x - a.x, z: b.z - a.z };
  return (
    aguanta(b, rumbo, r.mundo.relieve) <
    ORILLA.empuja * rapidezDe(r.lados[i], 1)
  );
}
/** Con cuánta potencia embiste para allá sin irse él si falla; null, mejor no.
 * @type {(r: Ronda, i: number, rumbo: Lugar, m: Mano, rand: Azar) => number | null} */
export function medida(r, i, rumbo, m, rand) {
  if (!r.mundo.relieve.filo) return 1;
  const l = r.lados[i];
  // En el aire no hay piso que lo frene.
  if (enElAire(l.trompo, r.mundo.relieve)) return null;
  const { pos } = l.trompo;
  const otro = r.lados[rival(r, i)];
  const o = otro.trompo.pos;
  const cerca = Math.hypot(o.x - pos.x, o.z - pos.z) < ORILLA.segura;
  const orillado = faltaAlFilo(o, r.mundo.relieve) < ORILLA.arrinconado;
  const quieto = !otro.embiste && !otro.pica;
  if (cerca && orillado && quieto && loTira(r, i)) return 1;
  // Si falla, va a ir más ladeado que ahora.
  const ladeo = inclina(l.trompo) + EMBESTIDA.cuesta + EMBESTIDA.falla;
  const derecho = Math.max(0, 1 - ORILLA.ladeado * ladeo);
  const tope = ORILLA.cabe * derecho * cree(r, pos, rumbo, m, rand);
  const [poco, todo] = [0, 1].map((k) => rapidezDe(l, k));
  if (tope < poco) return null;
  return entre((tope - poco) / (todo - poco), 0, 1);
}
/** Si al caer ahí se seguiría de largo.
 * @type {(r: Ronda, i: number, p: Lugar, m: Mano, rand: Azar) => boolean} */
export function sePasa(r, i, p, m, rand) {
  if (!r.mundo.relieve.filo) return false;
  return llegaCon(r, i, p) > cree(r, p, rumboA(r, i, p), m, rand);
}
/** @type {(r: Ronda, i: number, p: Lugar) => Lugar} */
const rumboA = (r, i, { x, z }) => {
  const { pos } = r.lados[i].trompo;
  return { x: x - pos.x, z: z - pos.z };
};
/** Lo que todavía corre al caer ahí de una picada (cm/s).
 * @type {(r: Ronda, i: number, p: Lugar) => number} */
function llegaCon(r, i, p) {
  const { x, z } = rumboA(r, i, p);
  return (ORILLA.resbala * Math.hypot(x, z)) / PICADA.vuela;
}
/** Si una picada ahí se va a seguir de largo hasta el vacío: para avisarte
 * antes de soltarla. @type {(r: Ronda, i: number, p: Lugar) => boolean} */
export const riesgosa = (r, i, p) =>
  llegaCon(r, i, p) > aguanta(p, rumboA(r, i, p), r.mundo.relieve);
