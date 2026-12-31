// El ciclo de la partida: a quién le toca, los relojes de cada ronda, la acción
// paso a paso y cómo acaba. Las reglas son de `src/partida/`.
import { siente } from "./efectos/haptica.js";
import { SIN_JALAR } from "./entrada/gesto.js";
import { DT } from "./fisica/mundo.js";
import { guardaPistas, recuerdaPistas } from "./interfaz/guardado.js";
import { pistas } from "./interfaz/pistas.js";
import { estado } from "./partida/dano.js";
import { zonaDe } from "./partida/lanzar.js";
import { PIENSA, piensa, tiroDe } from "./partida/manos.js";
import { anota, partida } from "./partida/partida.js";
import { avanza, ronda, tira } from "./partida/ronda.js";
import { LUGARES } from "./piezas/catalogo.js";
import { estaCerca, relata } from "./sucesos.js";
/** @import { Azar } from "./base/rng.js" */
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Jalon } from "./entrada/gesto.js" */
/** @import { Mano } from "./partida/manos.js" */
/** @import { Armado } from "./piezas/catalogo.js" */

const ESPERA = {
  // Cuánto tarda el rival en lanzar (s) y cuánto tienes tú para responder.
  rival: [0.9, 1.8],
  tuya: 7,
  // Pausa después de una ronda (s), y lo que dura un aviso.
  ronda: 2.2,
  aviso: 1.4,
};
const JALASTE = {
  corto: "Jalón corto: firme, con poco giro",
  bueno: "¡Buen jalón!",
  madre: "¡Con madre! Sale bravo y ladeado",
};

/**
 * @typedef {"arma" | "lanza" | "juega" | "acabo" | "fin"} Fase
 * @typedef {object} Pone
 * @property {Escena} vista
 * @property {Azar} rand
 * @property {[Armado, Armado]} equipo  lo que trae cada quien; puede cambiar
 * @property {() => Mano} suMano
 * @property {() => boolean} zurda
 * @property {(donde: string, texto: string) => void} escribe  en ese elemento
 * @property {(texto: string, s?: number) => void} avisa
 * @property {(f: Fase) => void} ponFase
 */
/** @param {Pone} on */
export function pelea({
  vista,
  rand,
  equipo,
  suMano,
  zurda,
  escribe,
  avisa,
  ponFase,
}) {
  let p = partida(0);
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
  const sucede = relata({
    vista,
    avisa: (texto) => avisa(texto, ESPERA.aviso),
    marcador,
    pausa: (s) => (pausa = Math.max(pausa, s)),
    toca: maestro.toca,
    salio: maestro.salio,
  });

  function otraRonda() {
    r = ronda(equipo[0], equipo[1], p.piezas);
    sobra = piensaEn = pausa = 0;
    meta = { x: 0, z: 0 };
    vista.limpia();
    const mia = p.abre === 0;
    falta = mia ? Infinity : ESPERA.rival[0];
    avisa(mia ? "Tú abres: apunta y jala la cuerda" : "Abre el rival");
    ponFase("lanza");
    marcador();
  }
  /** @type {(t: Jalon) => void} */
  function lanzoYo(t) {
    const mano = zurda() ? -1 : 1;
    tira(r, 0, { ...meta, ...t, mano, ladeo: rand() * 2 * Math.PI });
    const zona = zonaDe(t.jalon);
    siente(zona);
    avisa(JALASTE[zona], ESPERA.aviso);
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
  function acaba() {
    const como = r.motivo === "rotura" ? "Se rompió" : "Se detuvo";
    const gane = r.gana === 0;
    maestro.calla();
    anota(p, r);
    marcador();
    if (p.gana === null) avisa(`${como} ${gane ? "el suyo" : "el tuyo"}`);
    else avisa(`${gane ? "Ganaste" : "Perdiste"} la partida`);
    ponFase(p.gana === null ? "acabo" : "fin");
    falta = ESPERA.ronda;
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

  return {
    ronda: () => r,
    partida: () => p,
    meta: () => meta,
    /** @type {(m: { x: number, z: number }) => void} */
    apunta: (m) => void (meta = m),
    lanzoYo,
    /** Los trompos del taller, sin partida. */
    prueba() {
      r = ronda(equipo[0], equipo[1]);
    },
    otraVez() {
      p = partida(rand() < 1 / 2 ? 0 : 1);
      otraRonda();
    },
    /** Un cuadro. @type {(f: string | undefined, dt: number) => void} */
    avanza(f, dt) {
      if (f === "lanza" || f === "juega") juega(dt);
      else if (f === "acabo") {
        falta -= dt;
        if (falta <= 0) otraRonda();
      }
    },
  };
}
