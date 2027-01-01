// Lo que solo pasa en «La bolita» (ADR 0036): quién sacó a quién, sus cerillos y
// lo que dice la caja al acabar. Las reglas son de `src/partida/puntos.js`.
import { siente } from "./efectos/haptica.js";
import { PUNTOS } from "./partida/puntos.js";
/** @import { Dice } from "./dibujo/etiqueta.js" */
/** @import { Oido } from "./efectos/sonido.js" */
/** @import { Salida } from "./partida/fuera.js" */
/** @import { PartidaDe } from "./partida/partida.js" */
/** @import { Ronda, Suceso } from "./partida/ronda.js" */

// Lo que dura el aviso de que alguien salió (s). Mientras, nadie más habla.
const AVISO = 1.7;
const SOLO = {
  detenido: ["Te paraste solo", "se paró solo"],
  rotura: ["Te rompiste", "se rompió"],
  caida: ["Te fuiste pa’ abajo", "se fue pa’ abajo"],
};

/** Cómo salió alguien. `quien`: cómo se llama cada lado; el tuyo es el 0.
 * @type {(s: Pick<Salida, "lado" | "motivo" | "saco">, quien: (i: number) => string) => string} */
export function comoSalio({ lado, motivo, saco }, quien) {
  const [tu, el] = SOLO[motivo];
  if (saco === null) return lado ? `${quien(lado)} ${el}` : tu;
  if (!lado) return `Te sacó ${quien(saco)}`;
  return saco
    ? `${quien(saco)} sacó a ${quien(lado)}`
    : `¡Sacaste a ${quien(lado)}!`;
}
/** Cuántos lleva quien anotó, para quien no ve los cerillos.
 * @type {(lado: number, lleva: number, quien: (i: number) => string) => string} */
const cuantos = (lado, lleva, quien) =>
  `${lado ? `${quien(lado)} lleva` : "Llevas"} ${lleva} de ${PUNTOS.gana}.`;

/** Lo que se imprime en la caja. `cobros`: los puntos de cada lado en esta ronda.
 * @type {(r: Ronda, p: PartidaDe, quien: (i: number) => string, cobros: number[]) => Dice} */
export function comoAcabaron(r, p, quien, cobros) {
  /** @type {(i: number) => string} */
  const nombre = (i) => (i ? quien(i) : "Tú");
  if (p.gana !== null) {
    const gano = p.gana === 0;
    const [primero, ...otros] = p.marcador
      .map((n, i) => ({ n, i }))
      .sort((a, b) => b.n - a.n || a.i - b.i)
      .map(({ n, i }) => `${nombre(i)} ${n}`);
    // De 0 a 3 en una sola ronda: sacó a los dos y quedó girando.
    const barrio = cobros[p.gana] === PUNTOS.gana;
    const gana = barrio ? ["¡Barrida!"] : ["¡Te la", "llevaste!"];
    return {
      gano,
      todo: true,
      titulo: gano ? gana : ["Será a", "la otra"],
      pie: [
        barrio && !gano ? `${quien(p.gana)} barrió` : primero,
        otros.join(" · "),
      ],
    };
  }
  const queda = r.gana ?? 0;
  const cobro = cobros[queda] > 0;
  const suma = cobros
    .flatMap((n, i) => (n ? [`${nombre(i)} +${n}`] : []))
    .join(" · ");
  const pie = queda ? [`${quien(queda)} quedó girando`] : [];
  // Ver cómo se pelean los demás no paga: que se entienda por qué.
  if (!cobro)
    pie.push(queda ? "pero no sacó a nadie" : "Pero no sacaste a nadie");
  return {
    gano: !queda && cobro,
    todo: false,
    titulo: queda ? ["Se te", "apagó"] : ["¡Quedaste", "girando!"],
    pie: [...pie, suma],
  };
}

/**
 * @param {object} on
 * @param {Oido} on.oido
 * @param {(i: number) => string} on.quien
 * @param {(texto: string, s: number, ademas: string) => void} on.avisa  `ademas`:
 *   lo que solo se oye
 * @param {(lleva: number[], fuera: boolean[]) => void} on.pon  los cerillos
 */
export function puntaje({ oido, quien, avisa, pon }) {
  /** @type {number[]} */
  let lleva = [];
  /** @type {boolean[]} */
  let fuera = [];
  /** @type {number[]} */
  let cobros = [];
  /** El punto de quedar girando: prende cuando el otro ya se cayó.
   * @type {{ lado: number, lleva: number } | null} */
  let falta = null;
  /** Hasta cuándo nadie más habla (s de la ronda). */
  let calla = 0;
  /** Lo que se va a decir: la salida llega antes que su punto. */
  let dicho = "";

  /** @type {(lado: number, cuantos: number) => void} */
  function prende(lado, n) {
    lleva[lado] = n;
    pon(lleva, fuera);
    oido.suena({ que: "punto", como: lado ? "suyo" : "mio" });
    if (!lado) siente("punto");
  }
  return {
    /** Otra ronda. @type {(marcador: number[]) => void} */
    empieza(marcador) {
      lleva = [...marcador];
      fuera = marcador.map(() => false);
      cobros = marcador.map(() => 0);
      falta = null;
      calla = 0;
      dicho = "";
      pon(lleva, fuera);
    },
    cobros: () => cobros,
    /** Si se está diciendo que alguien salió. @type {(r: Ronda) => boolean} */
    habla: (r) => r.mundo.t < calla,
    /** @type {(r: Ronda, s: Suceso) => void} */
    oye(r, s) {
      if (s.que === "fuera") {
        fuera[s.lado] = true;
        pon(lleva, fuera);
        calla = r.mundo.t + AVISO;
        dicho = comoSalio(s, quien);
        avisa(dicho, AVISO, "");
        if (!s.lado) siente("teSacan");
      } else if (s.que === "punto") {
        cobros[s.lado]++;
        if (s.motivo === "queda") {
          falta = { lado: s.lado, lleva: s.lleva };
          return;
        }
        prende(s.lado, s.lleva);
        if (dicho) avisa(dicho, AVISO, cuantos(s.lado, s.lleva, quien));
        dicho = "";
      }
    },
    /** Ya se cayó el último. `callado`: lo que sigue ya suena solo.
     * @type {(callado?: boolean) => void} */
    cierra(callado = false) {
      if (!falta) return;
      const { lado, lleva: n } = falta;
      falta = null;
      if (!callado) return prende(lado, n);
      lleva[lado] = n;
      pon(lleva, fuera);
    },
  };
}
