// El ciclo de la partida: a quién le toca, los relojes de cada ronda, la acción
// paso a paso y cómo acaba. Las reglas son de `src/partida/`.
import { SIN_JALAR } from "./entrada/gesto.js";
import { giro } from "./fisica/cuerpo.js";
import { DT } from "./fisica/mundo.js";
import { guardaPistas, recuerdaPistas } from "./interfaz/guardado.js";
import { pistas } from "./interfaz/pistas.js";
import { estado, peor, sanas } from "./partida/dano.js";
import { zonaDe } from "./partida/lanzar.js";
import { PIENSA, piensa, tiroDe } from "./partida/manos.js";
import { anota, partidaDe } from "./partida/partida.js";
import { SEGUIDO, avanza, rondaDe, tira, turnos } from "./partida/ronda.js";
import { LUGARES } from "./piezas/catalogo.js";
import { puntaje } from "./puntaje.js";
import { cierres, estaCerca, jalaste, relata, zumbidos } from "./sucesos.js";
/** @import { Azar } from "./base/rng.js" */
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Relieve } from "./fisica/relieve.js" */
/** @import { Oido } from "./efectos/sonido.js" */
/** @import { Jalon } from "./entrada/gesto.js" */
/** @import { Tablero } from "./interfaz/tablero.js" */
/** @import { Piezas } from "./partida/dano.js" */
/** @import { Mano } from "./partida/manos.js" */
/** @import { Armado } from "./piezas/catalogo.js" */
/** @import { Avance } from "./piezas/juego.js" */

const ESPERA = {
  // Cuánto tarda el rival en lanzar (s) y cuánto tienes tú para responder.
  rival: [0.9, 1.8],
  tuya: 7,
  // Lo que dura un aviso.
  aviso: 1.4,
};
// Ya fuera de la bolita, cuántas veces más rápido va lo que falta. Son los mismos
// pasos: acaba igual. De cada diez veces, en nueve tarda menos de 4 s.
const APURA = 4;
const ABRES = "Tú abres: apunta y jala para un lado";
const TE_TOCA = "¡Te toca! Apunta y jala para un lado";
// Antes de esto (s) un toque todavía es de tu pelea.
const ATIENDE = 0.5;
/**
 * @typedef {"arma" | "mira" | "lanza" | "juega" | "acabo" | "fin"} Fase  `mira`: el
 *   ruedo puesto, antes de jugar
 * @typedef {{ gano: boolean, mias: Piezas }} Fin  `mias`: lo peor que llegó a estar
 *   cada una de las tuyas
 * @typedef {object} Pone
 * @property {Escena} vista
 * @property {Oido} oido
 * @property {(i: number) => string} rival  cómo se llama ese lado
 * @property {Azar} rand
 * @property {Armado[]} equipo  lo que trae cada quien; puede cambiar. Con tres, es
 *   la bolita (ADR 0036)
 * @property {(i: number) => Mano} suMano
 * @property {Tablero} tablero  el marcador de la bolita
 * @property {() => boolean} zurda
 * @property {() => Relieve} relieve  el piso de donde se juega
 * @property {(donde: string, texto: string) => void} escribe  en ese elemento
 * @property {(texto: string, s?: number, ademas?: string) => void} avisa  `ademas`:
 *   lo que solo se oye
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
  tablero,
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
  let p = partidaDe(equipo.length, 0);
  /** Lo peor que ha estado cada pieza de cada quien. */
  /** @type {Piezas[]} */
  let cuenta = [sanas(), sanas()];
  let r = rondaDe(equipo);
  const bolita = () => r.lados.length > 2;
  /** Los que faltan por lanzar, en orden. @type {number[]} */
  let faltan = [];
  /** A cuál vecino le toca pensar primero: se turnan (ADR 0035). */
  let vez = 0;
  /** Ya te sacaron y lo que falta va aprisa; y cuánto llevas mirando (s). */
  let [aprisa, mirando] = [false, 0];
  let sobra = 0;
  let piensaEn = 0;
  /** Lo que falta (s) para el tiro que se espera. */
  let falta = 0;
  /** Lo que falta (s) para que siga la acción tras un golpe fuerte. */
  let pausa = 0;
  /** Dónde va a caer tu tiro (cm). */
  let meta = { x: 0, z: 0 };

  /** @type {Tablero["pon"]} */
  const pon = (...como) => tablero.pon(...como);
  const puntos = puntaje({ oido, quien: rival, avisa, pon });
  /** Tu daño, en corto: lo peor que traes. */
  function miDano() {
    const mal = LUGARES.filter((l) => p.piezas[0][l]).sort(
      (a, b) => p.piezas[0][b] - p.piezas[0][a],
    );
    return mal.length ? estado(mal[0], p.piezas[0][mal[0]]) : "";
  }
  function marcador() {
    if (bolita()) return tablero.danado(miDano());
    escribe("marcador", p.marcador.join(" – "));
    p.piezas.forEach((piezas, i) => {
      const mal = LUGARES.filter((l) => piezas[l]);
      const como = mal.map((l) => estado(l, piezas[l])).join(", ");
      escribe(`piezas-${i}`, como || "todo sano");
    });
  }
  /** En la bolita, lo que una pista tapó mientras se leía. */
  let fondo = "";
  const maestro = pistas(recuerdaPistas(), {
    dice: (texto) => escribe("consejo", texto || fondo),
    guarda: guardaPistas,
  });
  const zumban = zumbidos(oido);
  const cierre = cierres({ vista, oido });
  const sucede = relata({
    vista,
    oido,
    avisa(texto) {
      if (!puntos.habla(r)) avisa(texto, ESPERA.aviso);
    },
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
    r = rondaDe(equipo, p.piezas, relieve(), p.marcador);
    sobra = piensaEn = pausa = mirando = 0;
    aprisa = false;
    faltan = turnos(p.abre, equipo.length);
    meta = { x: 0, z: 0 };
    vista.limpia();
    raja(p.piezas);
    escribe("consejo", dice);
    fondo = bolita() ? dice : "";
    const mia = p.abre === 0;
    falta = mia ? Infinity : ESPERA.rival[0];
    const quien = bolita() ? rival(p.abre) : "el rival";
    avisa(mia ? ABRES : `Abre ${quien}`);
    ponFase("lanza");
    marcador();
    if (r.mundo.relieve.filo) maestro.toca("orilla");
    if (!bolita()) return;
    puntos.empieza(p.marcador);
    maestro.toca("bolita");
  }
  /** A quién le toca ahora, y cuánto se le espera. */
  function sigue() {
    const van = equipo.length - faltan.length;
    if (!faltan.length) falta = Infinity;
    else if (faltan[0]) {
      const [a, b] = van > 1 ? SEGUIDO : ESPERA.rival;
      falta = a + rand() * (b - a);
    } else {
      falta = ESPERA.tuya;
      avisa(TE_TOCA);
    }
  }
  /** @type {(t: Jalon) => void} */
  function lanzoYo(t) {
    const mano = zurda() ? -1 : 1;
    tira(r, 0, { ...meta, ...t, mano, ladeo: rand() * 2 * Math.PI });
    avisa(jalaste(oido, zonaDe(t.jalon)), ESPERA.aviso);
    ponFase("juega");
    fondo = "";
    faltan = faltan.filter((i) => i);
    sigue();
  }
  /** Lo que va a pasar si sueltas para ese lado; 0, ya no estás jalando. Contra uno
   * que ya gira, cómo le vas a pegar (ADR 0043). @type {(lado: -1 | 0 | 1) => void} */
  function tantea(lado) {
    // Ya salió, o salió solo por tardarse.
    if (r.lados[0].lanzado) return;
    if (!lado) return avisa(r.lados.some((l) => l.lanzado) ? TE_TOCA : ABRES);
    const el = bolita() ? null : r.lados[1];
    if (!el?.lanzado)
      return avisa(`Gira a la ${lado < 0 ? "izquierda" : "derecha"}`);
    const igual = Math.sign(giro(el.trompo)) === lado;
    avisa(igual ? "Mismo giro: pegas derecho" : "Giro contrario: sale de lado");
  }
  /** Llegó la hora del tiro que se esperaba. */
  function toca() {
    const i = faltan[0];
    if (!i) return lanzoYo(SIN_JALAR);
    faltan.shift();
    tira(r, i, tiroDe(r, i, suMano(i), rand));
    sigue();
  }
  /** Los vecinos que ya lanzaron y siguen, piensan; si son dos, se turnan quién
   * primero. */
  function piensan() {
    const suyos = turnos(vez % (equipo.length - 1), equipo.length - 1)
      .map((k) => k + 1)
      .filter((i) => r.lados[i].lanzado && !r.lados[i].fuera);
    if (!suyos.length) return;
    for (const i of suyos) piensa(r, i, suMano(i), rand);
    vez++;
    piensaEn = PIENSA;
  }
  /** Si ya te sacaron y los demás siguen. */
  const meSacaron = () => !!r.lados[0].fuera && r.gana === null;
  const cuentas = () => cuenta.map((c, i) => peor(c, p.piezas[i]));
  /** Si ya se decidió, se cobra; si no, se guarda por dónde va. */
  function guarda() {
    const { gana, marcador, abre, piezas } = p;
    if (gana !== null) cobra({ gano: !gana, mias: cuenta[0] });
    else anotada({ marcador, abre, piezas, cuenta });
  }
  function acaba() {
    maestro.calla();
    // Antes de anotar: ahí la rota se cambia por un repuesto (ADR 0031).
    cuenta = cuentas();
    anota(p, r);
    guarda();
    cierre.empieza(r, p, rival, puntos.cobros());
    avisa("");
    ponFase("acabo");
  }
  /** El remate, y lo que sigue. @type {(dt: number) => void} */
  function cierra(dt) {
    const hora = cierre.avanza(r, dt);
    if (hora === "sigue") otraRonda();
    if (hora === "tumba") puntos.cierra();
    if (hora !== "remate") return;
    puntos.cierra(true);
    marcador();
    avisa(cierre.letrero());
    escribe("consejo", "Toca para seguir");
    if (p.gana !== null) luego();
  }
  /** @type {(dt: number) => void} */
  function juega(dt) {
    if (meSacaron()) {
      mirando += dt;
      if (aprisa) dt *= APURA;
    }
    falta -= dt;
    if (falta <= 0) toca();
    maestro.avanza(dt);
    if (estaCerca(r)) maestro.toca("latigazo");
    pausa -= dt;
    if (pausa > 0) return;
    for (sobra += dt; sobra >= DT && r.gana === null; sobra -= DT) {
      avanza(r, (s) => {
        sucede(r, p.piezas, s);
        puntos.oye(r, s);
      });
      piensaEn -= DT;
      if (piensaEn <= 0) piensan();
    }
    if (r.gana !== null) acaba();
  }

  /** Una partida desde ahí; sin decir, de 0 a 0 y con todo sano.
   * @type {(va?: Partial<Avance>) => void} */
  function nueva(va = {}) {
    const {
      marcador: m,
      abre = Math.floor(rand() * equipo.length),
      piezas,
      cuenta: q,
    } = va;
    p = partidaDe(equipo.length, abre);
    if (m) p.marcador = [...m];
    if (piezas) p.piezas = piezas.map((e) => ({ ...e }));
    cuenta = (q ?? p.piezas).map((e) => ({ ...e }));
  }
  return {
    ronda: () => r,
    partida: () => p,
    meta: () => meta,
    /** @type {(m: { x: number, z: number }) => void} */
    apunta: (m) => void (meta = m),
    lanzoYo,
    tantea,
    cuentas,
    /** Los trompos del taller, sin partida. */
    prueba() {
      nueva({ abre: 0 });
      r = rondaDe(equipo);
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
      else if (f === "acabo" || f === "fin") cierra(dt);
    },
    adelanta: cierre.adelanta,
    /** Si solo estás mirando y un toque todavía lo puede apurar. */
    meSacaron,
    esperando: () => meSacaron() && !aprisa && mirando > ATIENDE,
    /** Lo que falta, más rápido. */
    apura() {
      if (meSacaron() && mirando > ATIENDE) aprisa = true;
    },
    /** Quién se ve como ganador: el de la partida, o el que quedó girando. */
    gana: () => p.gana ?? r.gana,
    /** @type {(f: string | undefined) => void} */
    zumba: (f) => zumban(f === "arma" || f === "mira" ? null : r, cierre.zumba),
  };
}
/** @typedef {ReturnType<typeof pelea>} Reto */
