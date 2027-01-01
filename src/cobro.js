// Enseña lo que cambió de manos al acabar la partida (ADR 0034). Ya está cobrado
// y guardado: aquí solo se ve, se oye, se siente y se lee, una pieza tras otra.
import { siente } from "./efectos/haptica.js";
import { estado } from "./partida/dano.js";
import { ROTA } from "./piezas/estados.js";
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Oido } from "./efectos/sonido.js" */
/** @import { Cambio, Premio } from "./partida/premios.js" */
/** @import { Lugar } from "./piezas/catalogo.js" */

const TIEMPO = {
  // Se ve primero quién ganó. La pieza pega con el último acorde del remate (s).
  espera: 1.5,
  // Lo que se queda cada una antes de la que sigue; la última ya no se va.
  queda: 2.8,
  ultima: 1.2,
  // Antes de esto un toque todavía es para la de antes.
  atiende: 0.35,
};
/** @type {Record<Lugar, string>} */
const LA = { punta: "la punta", cuerpo: "el cuerpo", cabeza: "la cabeza" };

/** La frase, y dónde quedó. @type {(p: Premio, quien: string) => [string, string]} */
export function comoSeDice({ como, pieza, cabe }, quien) {
  const { lugar, estado: n } = pieza;
  const cual = n ? estado(lugar, n) : lugar;
  if (como === "pierdes")
    return [`Se llevó tu ${cual}`, "Te queda una de las de siempre"];
  const frase =
    como === "regalo"
      ? `${quien} te regala su ${cual}`
      : `Te llevas su ${cual}`;
  if (!cabe) return [frase, "Ya no cabe: escoge cuál se va"];
  if (n === ROTA) return [frase, "Se repara en Tu trompo"];
  return [frase, "Ya está en Tu trompo"];
}
/** Las tuyas que se rompieron. @type {(rotas: Lugar[]) => string} */
export const seRompio = (rotas) =>
  rotas.length
    ? `Se te rompió ${rotas.map((l) => LA[l]).join(" y ")}: se repara en Tu trompo`
    : "";

/**
 * @param {object} on
 * @param {Escena} on.vista
 * @param {Oido} on.oido
 * @param {(frase: string, pie: string) => void} on.dice
 * @param {() => void} on.acabo  ya se enseñó todo
 */
export function cobro({ vista, oido, dice, acabo }) {
  /** @type {Cambio} */
  let cambio = { premios: [], rotas: [] };
  let quien = "";
  /** La que se está viendo; antes de la primera, -1. */
  let i = -1;
  let t = 0;
  /** @type {{ x: number, z: number }[]} */
  let trompos = [];

  function sale() {
    i++;
    t = 0;
    const p = cambio.premios[i];
    const gana = p.como !== "pierdes";
    vista.premio.sale(i, gana, vista.remate.donde(), trompos);
    oido.suena({ que: "premio", como: gana ? "ganas" : "pierdes" });
    siente(gana ? "premio" : "seVa");
    const [frase, pie] = comoSeDice(p, quien);
    const rotas = i ? "" : seRompio(cambio.rotas);
    dice(frase, rotas ? `${pie}. ${rotas}` : pie);
  }
  const ultima = () => i === cambio.premios.length - 1;
  function sigue() {
    if (ultima()) acabo();
    else sale();
  }
  const falta = () => {
    if (i < 0) return TIEMPO.espera;
    return ultima() ? TIEMPO.ultima : TIEMPO.queda;
  };
  return {
    hay: () => cambio.premios.length > 0,
    /** Con la partida ya cobrada, antes del remate. `de`: contra quién.
     * @type {(c: Cambio, de: string) => void} */
    prepara(c, de) {
      cambio = c;
      quien = de;
      vista.premio.prepara(c.premios.map((p) => p.pieza));
    },
    /** @type {(donde: { x: number, z: number }[]) => void} */
    empieza(donde) {
      [i, t] = [-1, 0];
      trompos = donde;
    },
    /** @type {(dt: number) => void} */
    avanza(dt) {
      t += dt;
      if (t >= falta()) sigue();
    },
    /** Un toque pasa a la que sigue. */
    adelanta() {
      if (t >= TIEMPO.atiende) sigue();
    },
    quita() {
      cambio = { premios: [], rotas: [] };
      dice("", "");
    },
  };
}
