// El ciclo de la partida: a quién le toca, los relojes de cada ronda, la acción
// paso a paso y cómo acaba. Las reglas son de `src/partida/`.
import { SIN_JALAR } from "./entrada/gesto.js";
import { DT } from "./fisica/mundo.js";
import { guardaPistas, recuerdaPistas } from "./interfaz/guardado.js";
import { pistas } from "./interfaz/pistas.js";
import { peor } from "./partida/apuesta.js";
import { estado, sanas } from "./partida/dano.js";
import { zonaDe } from "./partida/lanzar.js";
import { PIENSA, piensa, tiroDe } from "./partida/manos.js";
import { anota, partida } from "./partida/partida.js";
import { avanza, ronda, tira } from "./partida/ronda.js";
import { LUGARES } from "./piezas/catalogo.js";
import { cierres, estaCerca, jalaste, relata, zumbidos } from "./sucesos.js";
/** @import { Azar } from "./base/rng.js" */
/** @import { Fin } from "./partida/apuesta.js" */
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Relieve } from "./fisica/relieve.js" */
/** @import { Oido } from "./efectos/sonido.js" */
/** @import { Jalon } from "./entrada/gesto.js" */
/** @import { Piezas } from "./partida/dano.js" */
/** @import { Mano } from "./partida/manos.js" */
/** @import { Armado } from "./piezas/catalogo.js" */
/** @import { Avance } from "./piezas/coleccion.js" */

const ESPERA = {
  // Cuánto tarda el rival en lanzar (s) y cuánto tienes tú para responder.
  rival: [0.9, 1.8],
  tuya: 7,
  // Lo que dura un aviso.
  aviso: 1.4,
};
/**
 * @typedef {"arma" | "apuesta" | "lanza" | "juega" | "acabo" | "premio" | "fin"} Fase
 * @typedef {object} Pone
 * @property {Escena} vista
 * @property {Oido} oido
 * @property {() => string} rival  cómo se llama
 * @property {Azar} rand
 * @property {[Armado, Armado]} equipo  lo que trae cada quien; puede cambiar
 * @property {() => Mano} suMano
 * @property {() => boolean} zurda
 * @property {() => Relieve} relieve  el piso de donde se juega
 * @property {(donde: string, texto: string) => void} escribe  en ese elemento
 * @property {(texto: string, s?: number) => void} avisa
 * @property {(f: Fase) => void} ponFase
 * @property {(piezas: Piezas[]) => void} raja  cómo se ven las de cada quien
 * @property {(f: Fin) => void} cobra  se decidió la partida: antes de enseñarlo
 * @property {(a: Avance) => void} anotada  acabó una ronda y la partida sigue: antes
 *   de enseñarlo
 * @property {() => void} luego  ya se vio el remate de la partida
 */
/** @param {Pone} on */
export function pelea({
  vista,
  oido,
  rival,
  rand,
  equipo,
  suMano,
  zurda,
  relieve,
  escribe,
  avisa,
  ponFase,
  raja,
  cobra,
  anotada,
  luego,
}) {
  let p = partida(0);
  /** Lo peor que ha estado cada pieza de cada quien. */
  let cuenta = [sanas(), sanas()];
  let r = ronda(equipo[0], equipo[1]);
  let sobra = 0;
  let piensaEn = 0;
  /** Lo que falta (s) para el tiro que se espera. */
  let falta = 0;
  /** Lo que falta (s) para que siga la acción tras un golpe fuerte. */
  let pausa = 0;
  /** Dónde va a caer tu tiro (cm). */
  let meta = { x: 0, z: 0 };

  function marcador() {
    escribe("marcador", p.marcador.join(" – "));
    p.piezas.forEach((piezas, i) => {
      const mal = LUGARES.filter((l) => piezas[l]);
      const como = mal.map((l) => estado(l, piezas[l])).join(", ");
      escribe(`piezas-${i}`, como || "todo sano");
    });
  }
  const maestro = pistas(recuerdaPistas(), {
    dice: (texto) => escribe("consejo", texto),
    guarda: guardaPistas,
  });
  const zumban = zumbidos(oido);
  const cierre = cierres({ vista, oido });
  const sucede = relata({
    vista,
    oido,
    avisa: (texto) => avisa(texto, ESPERA.aviso),
    marcador() {
      marcador();
      raja(p.piezas);
    },
    pausa: (s) => (pausa = Math.max(pausa, s)),
    toca: maestro.toca,
    salio: maestro.salio,
  });

  /** `dice`: lo que hay que saber antes de lanzar. Si toca una pista, ella gana.
   * @type {(dice?: string) => void} */
  function otraRonda(dice = "") {
    r = ronda(equipo[0], equipo[1], p.piezas, relieve());
    sobra = piensaEn = pausa = 0;
    meta = { x: 0, z: 0 };
    vista.limpia();
    raja(p.piezas);
    escribe("consejo", dice);
    const mia = p.abre === 0;
    falta = mia ? Infinity : ESPERA.rival[0];
    avisa(mia ? "Tú abres: apunta y jala la cuerda" : "Abre el rival");
    ponFase("lanza");
    marcador();
    if (r.mundo.relieve.filo) maestro.toca("orilla");
  }
  /** @type {(t: Jalon) => void} */
  function lanzoYo(t) {
    const mano = zurda() ? -1 : 1;
    tira(r, 0, { ...meta, ...t, mano, ladeo: rand() * 2 * Math.PI });
    avisa(jalaste(oido, zonaDe(t.jalon)), ESPERA.aviso);
    ponFase("juega");
    const [a, b] = ESPERA.rival;
    falta = r.lados[1].lanzado ? Infinity : a + rand() * (b - a);
  }
  /** Llegó la hora del tiro que se esperaba. */
  function toca() {
    if (!r.lados[1].lanzado) {
      tira(r, 1, tiroDe(r, 1, suMano(), rand));
      falta = r.lados[0].lanzado ? Infinity : ESPERA.tuya;
      if (!r.lados[0].lanzado) avisa("¡Te toca! Apunta y jala la cuerda");
    } else lanzoYo(SIN_JALAR);
  }
  /** @returns {[Piezas, Piezas]} */
  const cuentas = () => [
    peor(cuenta[0], p.piezas[0]),
    peor(cuenta[1], p.piezas[1]),
  ];
  function acaba() {
    maestro.calla();
    // Antes de anotar: ahí la rota se cambia por un repuesto (ADR 0031).
    cuenta = cuentas();
    anota(p, r);
    const [mias, suyas] = cuenta;
    if (p.gana !== null) cobra({ gano: !p.gana, mias, suyas });
    else {
      const { marcador, abre, piezas } = p;
      anotada({ marcador, abre, piezas, cuenta: [mias, suyas] });
    }
    cierre.empieza(r, p, rival());
    avisa("");
    ponFase("acabo");
  }
  /** El remate, y lo que sigue. @type {(dt: number) => void} */
  function cierra(dt) {
    const hora = cierre.avanza(r, dt);
    if (hora === "sigue") otraRonda();
    if (hora !== "remate") return;
    marcador();
    avisa(cierre.letrero());
    escribe("consejo", "Toca para seguir");
    if (p.gana !== null) luego();
  }
  /** @type {(dt: number) => void} */
  function juega(dt) {
    falta -= dt;
    if (falta <= 0) toca();
    maestro.avanza(dt);
    if (estaCerca(r)) maestro.toca("latigazo");
    pausa -= dt;
    if (pausa > 0) return;
    for (sobra += dt; sobra >= DT && r.gana === null; sobra -= DT) {
      avanza(r, (s) => sucede(r, p.piezas, s));
      piensaEn -= DT;
      if (piensaEn > 0 || !r.lados[1].lanzado) continue;
      piensa(r, 1, suMano(), rand);
      piensaEn = PIENSA;
    }
    if (r.gana !== null) acaba();
  }

  /** Una partida desde ahí; sin decir, de 0 a 0 y con todo sano.
   * @type {(va?: Partial<Avance>) => void} */
  function nueva(va = {}) {
    const {
      marcador: m,
      abre = rand() < 1 / 2 ? 0 : 1,
      piezas,
      cuenta: q,
    } = va;
    p = partida(abre);
    if (m) p.marcador = [m[0], m[1]];
    if (piezas) p.piezas = [{ ...piezas[0] }, { ...piezas[1] }];
    cuenta = (q ?? p.piezas).map((e) => ({ ...e }));
  }
  return {
    ronda: () => r,
    partida: () => p,
    meta: () => meta,
    /** @type {(m: { x: number, z: number }) => void} */
    apunta: (m) => void (meta = m),
    lanzoYo,
    cuentas,
    /** Los trompos del taller, sin partida. @type {(piezas?: [Piezas, Piezas]) => void} */
    prueba(piezas) {
      nueva({ abre: 0, piezas });
      r = ronda(equipo[0], equipo[1]);
      marcador();
    },
    /** @type {(va?: Partial<Avance>, dice?: string) => void} */
    otraVez(va, dice) {
      nueva(va);
      otraRonda(dice);
    },
    /** Un cuadro. @type {(f: string | undefined, dt: number) => void} */
    avanza(f, dt) {
      if (f === "lanza" || f === "juega") juega(dt);
      else if (f === "acabo" || f === "premio" || f === "fin") cierra(dt);
    },
    adelanta: cierre.adelanta,
    /** @type {(f: string | undefined) => void} */
    zumba: (f) => zumban(f === "arma" ? null : r, cierre.zumba),
  };
}
/** @typedef {ReturnType<typeof pelea>} Reto */
