// Los regalos de los vecinos (ADR 0031): de ahí sale la primera ganada, y la
// forma de volver a empezar si ya no te queda ninguna que sirva.
import { una } from "../base/rng.js";
import { LUGARES } from "../piezas/catalogo.js";
import { mete, no, rivalDe, si } from "../piezas/coleccion.js";
import { ROTA } from "../piezas/estados.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Coleccion, Resultado, Rival } from "../piezas/coleccion.js" */

/** Le ganaste una partida a este vecino. Te da una de las tres que trae, sana,
 * si es la primera vez o si no te queda ninguna ganada útil. Nunca da dos.
 * @type {(c: Coleccion, rival: Rival, azar: Azar) => Resultado} */
export function regala(c, { vecino, semilla, piezas }, azar) {
  const primera = !c.regalaron.includes(vecino);
  const util = [...c.ganadas, ...c.espera].some((e) => e.estado !== ROTA);
  if (!primera && util) return si(c);
  const lugar = una(azar, LUGARES);
  const pieza = { lugar, modelo: piezas[lugar].modelo, estado: 0 };
  const con = mete(c, pieza, { vecino, semilla });
  const regalaron = primera ? [...c.regalaron, vecino] : c.regalaron;
  return { ok: true, coleccion: { ...con, regalaron }, regalo: `g${c.sigue}` };
}

/** Ganaste de a mentís: no cambia nada más que el regalo, si toca. De a devis
 * lo da `termina`.
 * @type {(c: Coleccion, rival: Rival, azar: Azar) => Resultado} */
export function gana(c, rival, azar) {
  if (c.reta) return no("hay-reta");
  const suyo = rivalDe(rival);
  return suyo ? regala(c, suyo, azar) : no("rival-invalido");
}
