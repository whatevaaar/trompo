// La reta, de la lija al cobro (ADR 0031 y 0034): quién sale, si va de a mentís o
// de a devis, el trato, y qué se guarda y cuándo. Las reglas son de
// `src/partida/`; lo tuyo, de `src/interfaz/armario.js`.
import { bolita } from "./bolita.js";
import { cobro } from "./cobro.js";
import { llena } from "./interfaz/llena.js";
import { comoEs, trato } from "./interfaz/trato.js";
import {
  antojo,
  apuesta,
  danoDe,
  deshace,
  desdeDonde,
  sigue,
  termina,
} from "./partida/apuesta.js";
import { estado, sanas } from "./partida/dano.js";
import { MANAS, conMana } from "./partida/manas.js";
import { MANOS } from "./partida/manos.js";
import { loQueCambio } from "./partida/premios.js";
import { gana } from "./partida/regalo.js";
import { busca, no, porLugar } from "./piezas/coleccion.js";
import { contraria, pinta } from "./piezas/pinta.js";
/** @import { Azar } from "./base/rng.js" */
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Oido } from "./efectos/sonido.js" */
/** @import { EnJuego } from "./interfaz/salida.js" */
/** @import { Mio } from "./interfaz/mio.js" */
/** @import { Tablero } from "./interfaz/tablero.js" */
/** @import { Eleccion } from "./interfaz/opciones.js" */
/** @import { Fin } from "./partida/apuesta.js" */
/** @import { Mano } from "./partida/manos.js" */
/** @import { Fase, Reto } from "./pelea.js" */
/** @import { Armado, Lugar } from "./piezas/catalogo.js" */
/** @import { Avance, Coleccion, Ejemplar, Resultado, Rival } from "./piezas/coleccion.js" */
/** @import { Pinta } from "./piezas/pinta.js" */
/** @import { Trompos } from "./trompos.js" */

/** @typedef {keyof typeof MANOS} Nivel */
// Lo que dura un aviso ya en el menú (s).
const AVISO = 3.2;
const NO_GUARDA = "No se pudo guardar: tu reta sigue pendiente";
const DICE = {
  devis: "De a devis: el daño se queda",
  sano: "De a mentís: todo entra sano",
  sinGanadas: "Ya no traes ganadas: va de a mentís",
};
/** Con qué se reconoce la reta que se está jugando: otra pestaña pudo acabarla, y
 * hasta empezar otra igual. @type {(c: Coleccion) => string} */
const clave = (c) => JSON.stringify([c.sigue, c.reta]);

/** Cómo va la reta guardada, primero lo tuyo: «0 a 1». @type {(c: Coleccion) => string} */
const van = (c) => (desdeDonde(c)?.marcador ?? [0, 0]).join(" a ");

/**
 * @param {object} on
 * @param {Mio} on.mio
 * @param {Eleccion} on.elige
 * @param {Escena} on.vista
 * @param {Oido} on.oido
 * @param {Azar} on.rand
 * @param {() => number} on.semilla
 * @param {() => Reto} on.reto
 * @param {Armado[]} on.equipo
 * @param {Trompos} on.mesa
 * @param {Tablero} on.tablero
 * @param {(lado: number, p: Pinta) => void} on.repinta
 * @param {() => string | undefined} on.fase
 * @param {(f: Fase) => void} on.ponFase
 * @param {(texto: string, s?: number) => void} on.avisa
 * @param {(donde: string, texto: string) => void} on.escribe
 * @param {() => void} on.cambia   vuelve a leer lo tuyo y lo pone en el menú
 * @param {() => void} on.inicio   al menú
 */
export function retas({
  mio,
  elige,
  vista,
  oido,
  rand,
  semilla,
  reto,
  equipo,
  mesa,
  tablero,
  repinta,
  fase,
  ponFase,
  avisa,
  escribe,
  cambia,
  inicio,
}) {
  const { armario } = mio;
  const { pintas, viste } = mesa;
  const tres = bolita({
    vista,
    mesa,
    equipo,
    tablero,
    semilla,
    reto,
    danado: () => armario.devis().dano,
  });
  /** El vecino de enfrente. */
  let el = { nombre: "", mana: "chicharo" };
  /** La que se juega de a devis; vacía, de a mentís o ya cobrada. */
  let jugada = "";
  /** Lo que hay que decir de regreso en el menú. */
  let recado = "";
  /** @type {(e: Ejemplar) => string} */
  const comoEsta = (e) => estado(e.lugar, e.estado);

  /** @returns {Rival} */
  const rival = () => ({
    vecino: el.mana,
    semilla: pintas[1].pinta.semilla,
    piezas: porLugar((l) => ({ modelo: equipo[1][l], estado: 0 })),
  });
  /** @type {(l: Lugar) => Ejemplar} */
  const suya = (l) => ({
    id: l,
    lugar: l,
    ...rival().piezas[l],
    origen: { vecino: el.mana, semilla: pintas[1].pinta.semilla },
    inicial: false,
  });
  const muestra = cobro({
    vista,
    oido,
    dice(frase, pie) {
      escribe("premio-dice", frase);
      escribe("premio-pie", pie);
    },
    acabo: () => sobra.revisa() || ponFase("fin"),
  });
  const sobra = llena({
    armario,
    foto: vista.foto,
    estado: comoEsta,
    listo() {
      if (fase() === "premio") ponFase("fin");
      else if (fase() === "arma") cambia();
    },
  });
  const hoja = trato({
    foto: vista.foto,
    estado: comoEsta,
    acaba(quiero) {
      if (fase() !== "apuesta") return;
      if (!quiero) return inicio();
      const mia = pedida;
      // Si otra pestaña te cambió las piezas, ya no es el trato que viste.
      const r = armario.fija((c) =>
        antojo(c, el.mana)?.id === mia
          ? apuesta(c, rival(), quiero, {
              donde: vista.lugar.cual(),
              nivel: elige.de("rival"),
            })
          : no("no-existe"),
      );
      if (r?.ok) return empieza(r.coleccion);
      recado = r ? "Cambiaste de piezas: otra vez" : "No se pudo guardar";
      inicio();
    },
  });
  /** La que pidió en la hoja. */
  let pedida = "";

  /** A pelear. `c`: la colección con la reta ya guardada; sin ella, de a mentís.
   * @type {(c?: Coleccion, dice?: string) => void} */
  function empieza(c, dice) {
    const va = c && desdeDonde(c);
    jugada = c && va ? clave(c) : "";
    const deMentis = armario.devis().dano ? DICE.sano : "";
    const deVeras = c?.reta?.avance ? `Le siguen: van ${van(c)}` : DICE.devis;
    reto().otraVez(va ?? undefined, dice ?? (jugada ? deVeras : deMentis));
  }
  function propone() {
    const c = armario.lee();
    jugada = "";
    avisa("");
    vista.limpia();
    reto().prueba([danoDe(c), sanas()]);
    ponFase("apuesta");
  }
  /** Quién se para enfrente. @type {(suya: Pinta) => void} */
  function enfrente(suya) {
    equipo[1] = MANAS[el.mana].armado;
    repinta(1, { ...suya, nombre: el.nombre });
  }
  /** De a devis, si así se escogió y se puede. */
  function empiezaOtra(dice = "") {
    const { hay, falta } = armario.devis();
    if (elige.de("va") === "devis" && hay && !falta) propone();
    else empieza(undefined, dice || undefined);
  }
  /** Del menú a la mesa. */
  function juega() {
    const c = armario.lee();
    const { reta } = c;
    const { lugar } = vista;
    if (reta && reta.donde !== lugar.cual()) {
      // La dejó otra pestaña: primero, su lugar.
      cambia();
      lugar.listo(juega);
      return;
    }
    if (!reta && elige.de("va") === "bolita") return tres.juega();
    el = vista.careo.llega(lugar.cual(), reta?.rival.vecino);
    enfrente(
      reta ? pinta(reta.rival.semilla) : contraria(pintas[0].pinta, semilla),
    );
    viste();
    if (reta) empieza(c);
    else empiezaOtra();
  }
  /** Ya con la partida decidida: primero se cobra y se guarda. @type {(f: Fin) => void} */
  function cobra(f) {
    const antes = armario.lee();
    /** @type {Resultado | null} */
    let r = null;
    if (jugada)
      r = armario.fija((c) =>
        clave(c) === jugada ? termina(c, f, rand) : no("sin-reta"),
      );
    else if (f.gano) r = armario.fija((c) => gana(c, rival(), rand));
    if (jugada && !r) recado = NO_GUARDA;
    jugada = "";
    muestra.prepara(
      r?.ok ? loQueCambio(antes, r, f.mias) : { premios: [], rotas: [] },
      el.nombre,
    );
  }
  return {
    juega,
    cobra,
    /** Acabó una ronda y falta otra: al volver, se sigue de aquí. Si no se pudo
     * guardar, la partida sigue igual. @type {(a: Avance) => void} */
    anotada(a) {
      if (!jugada) return;
      const r = armario.fija((c) =>
        clave(c) === jugada ? sigue(c, a) : no("sin-reta"),
      );
      // La reta guardada ya es otra: con esta se reconoce para cobrarla.
      if (r?.ok) jugada = clave(r.coleccion);
    },
    /** Cómo juega el de ese lado. @type {(i: number) => Mano} */
    mano: (i) =>
      conMana(
        /** @type {Nivel} */ (elige.de("rival")),
        MANAS[tres.va() ? tres.mana(i) : el.mana],
        equipo.length,
      ),
    /** Ya se vio el remate: lo que cambió de manos, y a seguir. */
    luego() {
      if (tres.va()) return ponFase("fin");
      if (!muestra.hay()) {
        if (!sobra.revisa()) ponFase("fin");
        if (recado) escribe("premio-dice", recado);
        recado = "";
        return;
      }
      muestra.empieza(
        reto()
          .ronda()
          .lados.map((l) => l.trompo.pos),
      );
      ponFase("premio");
    },
    /** Un cuadro, ya sin presentación. @type {(f: string | undefined, dt: number) => void} */
    avanza(f, dt) {
      if (f === "premio" && !sobra.abierta()) muestra.avanza(dt);
      if (f !== "apuesta" || hoja.abierto()) return;
      const mia = antojo(armario.lee(), el.mana);
      if (!mia) return inicio();
      pedida = mia.id;
      hoja.abre({ vecino: el.mana, mia, suyas: porLugar(suya) });
    },
    adelanta: muestra.adelanta,
    /** Los mismos, con lo que traes ahora. */
    otraVez() {
      const queria = elige.de("va");
      muestra.quita();
      vista.limpia();
      const { pinta: otra, algo } = mio.cambio();
      if (otra) repinta(0, mio.pinta());
      equipo[0] = armario.armado();
      if (tres.va()) return tres.otraVez(algo);
      const [mia, suya] = pintas.map((p) => p.pinta);
      const choca = mia.colores.base === suya.colores.base;
      if (choca) enfrente(contraria(mia, semilla));
      if (algo || choca) viste();
      ajusta();
      const ya = queria === elige.de("va");
      empiezaOtra(ya ? "" : DICE.sinGanadas);
    },
    /** Lo que se quedó sin caber. */
    revisa: sobra.revisa,
    /** De regreso en el menú. */
    sale() {
      tres.quita();
      hoja.cierra();
      muestra.quita();
      cambia();
      if (recado) avisa(recado, AVISO);
      recado = "";
      sobra.revisa();
    },
    /** Se rinde: paga lo apostado, con el daño que llevaba. */
    raja() {
      const c = armario.lee();
      const mia = busca(c, c.reta?.mia ?? "");
      const [mias, suyas] = reto().cuentas();
      const r = armario.fija((c) =>
        clave(c) === jugada
          ? termina(c, { gano: false, mias, suyas }, rand)
          : no("sin-reta"),
      );
      if (r?.ok && mia) recado = `${el.nombre} se llevó tu ${mia.lugar}`;
      if (!r) recado = NO_GUARDA;
      jugada = "";
    },
    /** Lo que se pierde si te rajas. @returns {EnJuego | null} */
    enJuego() {
      const c = armario.lee();
      const mia = jugada && c.reta ? busca(c, c.reta.mia) : null;
      if (!mia) return null;
      const ya = { ...mia, estado: reto().cuentas()[0][mia.lugar] };
      const pieza = `tu ${comoEs(ya, comoEsta)}`;
      return { quien: el.nombre, pieza, van: van(c) };
    },
    ajusta,
  };
  /** La reta pendiente manda en lo que se escoge; y de a devis, solo si se puede. */
  function ajusta() {
    let { reta } = armario.lee();
    // Ese vecino o ese nivel ya no existen: cada quien con lo suyo.
    if (
      reta &&
      !(Object.hasOwn(MANAS, reta.rival.vecino) && reta.nivel in MANOS)
    ) {
      armario.fija(deshace);
      reta = null;
    }
    if (reta) {
      elige.pon("lugar", reta.donde);
      elige.pon("rival", reta.nivel);
      elige.pon("va", "devis");
      vista.lugar.cambia(reta.donde);
      return;
    }
    const { hay, falta } = armario.devis();
    const va = elige.de("va");
    if (va === "devis" && (!hay || falta)) elige.pon("va", "mentis");
    const b = mio.bolita();
    if (va === "bolita" && (!b.hay || b.falta)) elige.pon("va", "mentis");
  }
}
