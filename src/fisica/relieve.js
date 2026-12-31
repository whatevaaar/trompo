// El relieve de un lugar: el piso y su orilla, como datos (ADR 0026). La física
// no sabe en qué lugar se juega: pregunta aquí qué toca una bola.
import { ESCENARIOS } from "../piezas/escenarios.js";
import { largo, mas, menos, por, unidad, vec } from "../base/vec.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Escenario } from "../piezas/escenarios.js" */

export const PISO = {
  // Radio del círculo de gis (cm).
  circulo: 24,
  // Radio de curvatura del hoyito: se nota poco, pero los junta.
  hondonada: 100,
  rebote: 0.25,
  // Fuera del círculo el pavimento es rugoso: gasta más giro.
  rugoso: 3,
  // Lo que frena una panza que rueda en el piso (1/s) y su huella (cm).
  panza: { freno: 2.5, huella: 0.5, roce: 0.4 },
};
// El bordo: una guarnición alrededor de la tierra. Detiene a la panza.
export const BORDO = {
  // Hasta dónde llega el trompo (cm desde el centro).
  radio: 28,
  rebote: 0.6,
  roce: 0.2,
  huella: 0.06,
  // Desde qué golpe (cm/s) lo ladea, cuánto por cada cm/s de más (rad) y hasta
  // dónde (rad). Rodar hasta él no cuesta; estrellarse, sí.
  desde: 40,
  tropieza: 0.0025,
  tope: 0.5,
};

/**
 * @typedef {object} Filo  donde se acaba el piso
 * @property {number} radio  cm desde el centro
 * @property {number} losa   su grueso (cm): de ahí para abajo ya no hay pared
 * @property {number} hondo  a qué profundidad queda lo de abajo (cm)
 *
 * @typedef {object} Franja  un anillo de piso suelto que frena a quien lo cruza
 * @property {number} desde  cm desde el centro
 * @property {number} frena  1/s
 *
 * @typedef {object} Relieve
 * @property {number} circulo    hasta dónde se apunta (cm); más allá, rugoso
 * @property {number} hondonada  radio de curvatura del piso (cm)
 * @property {typeof BORDO | null} bordo
 * @property {Filo | null} filo
 * @property {Franja | null} franja
 */
/** El de siempre: hondonada con bordo. Es el que se usa si no se da otro.
 * @type {Relieve} */
export const CERCADO = {
  circulo: PISO.circulo,
  hondonada: PISO.hondonada,
  bordo: BORDO,
  filo: null,
  franja: null,
};
/** La misma hondonada sin bordo: donde se acaba, te caes. @type {Relieve} */
export const BARRANCO = {
  circulo: 22,
  hondonada: 77,
  bordo: null,
  filo: { radio: 25, losa: 3, hondo: 95 },
  franja: { desde: 18, frena: 12 },
};
/** @type {(id: Escenario) => Relieve} */
export const relieveDe = (id) => (ESCENARIOS[id].barranco ? BARRANCO : CERCADO);

/** La curva del piso, aunque ahí ya no haya: hasta su orilla; de ahí en fuera,
 * plana. @type {(q2: number, rel: Relieve) => number} */
const curva = (q2, { hondonada, bordo, filo }) =>
  Math.min(q2, (filo ?? bordo ?? BORDO).radio ** 2) / (2 * hondonada);
/** A qué altura está el piso; pasando el filo, lo de abajo.
 * @type {(x: number, z: number, rel?: Relieve) => number} */
export function alturaPiso(x, z, rel = CERCADO) {
  const q2 = x * x + z * z;
  if (rel.filo && q2 > rel.filo.radio ** 2) return -rel.filo.hondo;
  return curva(q2, rel);
}
/** Lo mismo, pero sin caerse: lo pintado que se asoma sigue a la altura del filo.
 * @type {(x: number, z: number, rel: Relieve) => number} */
export const alturaPintada = (x, z, rel) => curva(x * x + z * z, rel);
/** A qué altura está el filo. @type {(rel: Relieve) => number} */
export const alturaFilo = (rel) => curva(Infinity, rel);
/** Cuánto le falta a un punto para salirse (cm); sin filo, nunca se sale.
 * @type {(p: { x: number, z: number }, rel: Relieve) => number} */
export const faltaAlFilo = ({ x, z }, { filo }) =>
  filo ? filo.radio - Math.hypot(x, z) : Infinity;

/**
 * @typedef {object} Apoyo  dónde toca el piso una bola
 * @property {Vec} n
 * @property {number} hondo
 * @property {Vec} donde
 */
/** Con qué parte del piso topa una bola: la cara de arriba, el filo o el canto
 * de la losa. @type {(c: Vec, r: number, rel: Relieve) => Apoyo | null} */
export function apoya(c, r, rel) {
  const { hondonada, filo } = rel;
  const n = unidad(vec(-c.x / hondonada, 1, -c.z / hondonada));
  const donde = mas(c, n, -r);
  if (filo && Math.hypot(donde.x, donde.z) > filo.radio)
    return enElFilo(c, r, rel, filo);
  const q2 = c.x * c.x + c.z * c.z;
  const alto = c.y - curva(q2, rel);
  // Ya anda debajo de la losa.
  if (filo && alto < -filo.losa) return null;
  const hondo = r - alto * n.y;
  return hondo < 0 ? null : { n, hondo, donde };
}
/** @type {(c: Vec, r: number, rel: Relieve, filo: Filo) => Apoyo | null} */
function enElFilo(c, r, rel, filo) {
  const arriba = alturaFilo(rel);
  if (c.y < arriba - filo.losa) return null;
  const q = Math.hypot(c.x, c.z);
  const [x, z] = [c.x, c.z].map((v) => (v / q) * filo.radio);
  const donde = vec(x, Math.min(c.y, arriba), z);
  const d = menos(c, donde);
  const lejos = largo(d);
  if (lejos > r || !lejos) return null;
  return { n: por(d, 1 / lejos), hondo: r - lejos, donde };
}
