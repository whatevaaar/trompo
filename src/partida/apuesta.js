// De a devis (ADR 0007 y 0031): se apuesta una pieza de cada lado y el daño de
// las ganadas se queda. De a mentís no se llama nada de aquí.
import { una } from "../base/rng.js";
import { LUGARES } from "../piezas/catalogo.js";
import {
  busca,
  esEstado,
  inicialDe,
  mete,
  no,
  pendiente,
  porLugar,
  puestas,
  rivalDe,
  si,
} from "../piezas/coleccion.js";
import { ROTA } from "../piezas/estados.js";
import { regala } from "./regalo.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Coleccion, Ejemplar, Resultado, Rival } from "../piezas/coleccion.js" */
/** @import { Piezas } from "./dano.js" */

/**
 * @typedef {object} Fin
 * @property {boolean} gano
 * @property {Piezas} mias    lo peor que llegó a estar cada pieza (`peor`)
 * @property {Piezas} suyas
 */

/** Las que te puede escoger el rival. Si no hay, es de a mentís.
 * @type {(c: Coleccion) => Ejemplar[]} */
export const apostables = (c) => puestas(c).filter((e) => !e.inicial);

/** Cómo entran tus piezas a la pelea. @type {(c: Coleccion) => Piezas} */
export function danoDe(c) {
  const [punta, cuerpo, cabeza] = puestas(c).map((e) => e.estado);
  return { punta, cuerpo, cabeza };
}

/** Lo peor de cada pieza. Entre rondas una rota se cambia por un repuesto: hay
 * que juntar el daño antes de `anota`, o la rotura se olvida.
 * @type {(a: Piezas, b: Piezas) => Piezas} */
export const peor = (a, b) => ({
  punta: Math.max(a.punta, b.punta),
  cuerpo: Math.max(a.cuerpo, b.cuerpo),
  cabeza: Math.max(a.cabeza, b.cabeza),
});

/** Empieza la reta: el rival te escoge una al azar y tú a él la de
 * `quiero`. Mientras dure, no se cambia ni se repara nada. Se
 * guarda antes de pelear: si se cierra el juego, al volver se juega esa misma.
 * @type {(c: Coleccion, rival: Rival, quiero: Lugar, azar: Azar) => Resultado} */
export function apuesta(c, rival, quiero, azar) {
  const falta = pendiente(c);
  if (falta) return no(falta);
  const mias = apostables(c);
  if (!mias.length) return no("puras-iniciales");
  const suyo = rivalDe(rival);
  if (!suyo) return no("rival-invalido");
  if (!LUGARES.includes(quiero)) return no("pieza-invalida");
  return si({ ...c, reta: { mia: una(azar, mias).id, quiero, rival: suyo } });
}

/** Acaba la reta: se queda el daño y la pieza apostada cambia de dueño. La
 * puesta que se rompió o se perdió deja su lugar a la inicial del mismo modelo.
 * Si ganas, aquí mismo va el regalo del vecino, si toca.
 * @type {(c: Coleccion, fin: Fin, azar: Azar) => Resultado} */
export function termina(c, { gano, mias, suyas }, azar) {
  if (!c.reta) return no("sin-reta");
  const { mia, quiero, rival } = c.reta;
  const antes = danoDe(c);
  /** Una pelea no compone piezas. @type {(n: number, desde: number) => boolean} */
  const vale = (n, desde) => esEstado(n) && n >= desde;
  if (
    !LUGARES.every(
      (l) => vale(mias[l], antes[l]) && vale(suyas[l], rival.piezas[l].estado),
    )
  )
    return no("dano-invalido");

  const ganadas = c.ganadas
    .map((e) =>
      c.puestas[e.lugar] === e.id ? { ...e, estado: mias[e.lugar] } : e,
    )
    .filter((e) => gano || e.id !== mia);
  const sin = { ...c, ganadas, reta: null };
  const despues = {
    ...sin,
    puestas: porLugar((l) => {
      const e = busca(sin, c.puestas[l]);
      return e && e.estado !== ROTA
        ? e.id
        : inicialDe(l, busca(c, c.puestas[l])?.modelo);
    }),
  };
  if (!gano) return si(despues);
  const { vecino, semilla, piezas } = rival;
  const { modelo } = piezas[quiero];
  const suya = { lugar: quiero, modelo, estado: suyas[quiero] };
  return regala(mete(despues, suya, { vecino, semilla }), rival, azar);
}

/** Solo para una reta que ya no se puede reanudar, por ejemplo porque ese
 * vecino ya no existe. No es un botón de cancelar: con él se podría escoger qué
 * te apuestan. Cada quien se queda con lo suyo, como estaba.
 * @type {(c: Coleccion) => Resultado} */
export const deshace = (c) =>
  c.reta ? si({ ...c, reta: null }) : no("sin-reta");
