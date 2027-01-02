// Una partida, de «¡Va!» a lo que queda (ADR 0038 y 0041): quiénes se paran enfrente,
// qué se guarda y cuándo. La de la campaña se guarda al aceptar, al acabar cada ronda
// y al decidirse, siempre antes de enseñarlo; la rápida no guarda nada. Las reglas son
// de `src/partida/`.
import { seLlaman } from "./interfaz/armario.js";
import { pieza } from "./interfaz/dichos.js";
import {
  empieza,
  falta,
  mesaDe,
  pasoDe,
  pide,
  sena,
  sigue,
  termina,
} from "./partida/campana.js";
import {
  armadoDeVecino,
  cosasDe,
  pintaDeVecino,
  semillasDe,
  susSemillas,
  teTocan,
} from "./partida/cuadra.js";
import { MANAS, conMana } from "./partida/manas.js";
import { activo, busca, cajon, danoDe, pon } from "./piezas/juego.js";
/** @import { Estados } from "./dibujo/dano.js" */
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Archivo } from "./interfaz/archivo.js" */
/** @import { Mio } from "./interfaz/mio.js" */
/** @import { EnJuego } from "./interfaz/salida.js" */
/** @import { Quedo } from "./interfaz/pantallas/resultado.js" */
/** @import { Tablero } from "./interfaz/tablero.js" */
/** @import { Paso } from "./piezas/campanas.js" */
/** @import { Cambio, Cual } from "./partida/campana.js" */
/** @import { Mano } from "./partida/manos.js" */
/** @import { Fin, Reto } from "./pelea.js" */
/** @import { Armado } from "./piezas/catalogo.js" */
/** @import { Escenario } from "./piezas/escenarios.js" */
/** @import { Avance, Juego } from "./piezas/juego.js" */
/** @import { Pinta } from "./piezas/pinta.js" */
/** @import { Trompos } from "./trompos.js" */

/** @typedef {"novato" | "aprendiz" | "experto"} Nivel */
const OTRA_PESTANA = "Esa partida ya se acabó en otra pestaña";
const DICE = {
  campana: "El daño se queda hasta que ganes",
  rapida: "Aquí nada se daña ni se pierde",
};
/** Lo que traes golpeado o guardado así. @type {(j: Juego) => boolean} */
const danado = (j) =>
  cajon(j).some((e) => e.estado) ||
  Object.values(danoDe(j, activo(j))).some(Boolean);

/**
 * @param {object} on
 * @param {Archivo} on.archivo
 * @param {Mio} on.mio
 * @param {Escena} on.vista
 * @param {() => Reto} on.reto
 * @param {Armado[]} on.equipo
 * @param {Trompos} on.mesa
 * @param {Tablero} on.tablero
 * @param {(lado: number, p: Pinta) => void} on.repinta
 */
export function retas({
  archivo,
  mio,
  vista,
  reto,
  equipo,
  mesa,
  tablero,
  repinta,
}) {
  const { careo } = vista;
  /** La que se está jugando. `gusto`: contra uno del camino ya vencido.
   * @type {"campana" | "rapida" | "gusto" | ""} */
  let modo = "";
  /** Los de enfrente, por su maña. @type {string[]} */
  let contra = [];
  /** @type {Nivel} */
  let nivel = "novato";
  /** Lo que cambia el paso. @type {Paso["mano"]} */
  let afina;
  /** Con qué se reconoce la guardada: otra pestaña pudo acabarla. */
  let clave = "";
  /** La que se escogió en el camino; vacío, el paso que toca. @type {Cual} */
  let cual = {};
  /** Lo que cambió con la última. @type {Cambio | null} */
  let cambio = null;
  /** @type {Quedo | null} */
  let quedo = null;
  let recado = "";
  /** Cuántas van en cada lugar: los vecinos se turnan.
   * @type {Partial<Record<Escenario, number>>} */
  const turnos = {};

  /** Los sienta a la mesa, cada uno con su trompo.
   * @type {(quienes: string[], semillas: number[]) => void} */
  function sienta(quienes, semillas) {
    contra = quienes;
    if (quienes.length < 2) mesa.deja();
    equipo[0] = mio.armario.armado();
    quienes.forEach((vecino, i) => {
      equipo[i + 1] = armadoDeVecino(vecino);
      repinta(i + 1, pintaDeVecino(vecino, semillas[i]));
    });
    mesa.viste();
    reto().prueba();
    const pintas = mesa.pintas.map((p) => p.pinta);
    tablero.viste(quienes.length > 1 ? pintas : []);
  }
  /** Los sienta antes de jugar y empieza a tallar el daño: el tuyo y lo que les
   * puede pasar (ADR 0030). Al empezar son los mismos, con lo que ya lleven.
   * @type {(quienes: string[], suyo?: Estados) => void} */
  function alista(quienes, suyo = {}) {
    sienta(quienes, semillasDe(mio.pinta(), quienes));
    mesa.raja([suyo, ...quienes.map(() => ({}))]);
  }
  /** A pelear la que está guardada. */
  function arranca() {
    const j = archivo.juego();
    const va = mesaDe(j);
    if (!va) return false;
    modo = "campana";
    clave = sena(j);
    nivel = va.paso.nivel;
    afina = va.paso.mano;
    sienta(
      va.rivales.map((r) => r.vecino),
      va.rivales.map((r) => r.semilla),
    );
    const { marcador, abre, piezas, cuenta } = va;
    const sigue = marcador.some(Boolean);
    const apuesta = j.partida?.mia || danado(j) ? DICE.campana : "";
    const dice = sigue ? `Le siguen: van ${marcador.join(" a ")}` : apuesta;
    reto().otraVez({ marcador, abre, piezas, cuenta }, dice);
    return true;
  }
  /** Quiénes te tocan en la rápida. */
  function quienesRapida() {
    const { donde, enemigos } = archivo.juego().rapida;
    return teTocan(donde, enemigos, turnos[donde] ?? 0);
  }
  function rapida() {
    modo = "rapida";
    nivel = /** @type {Nivel} */ (archivo.juego().rapida.nivel);
    afina = undefined;
    careo.llega(contra);
    const sano = mio.armario.dano() ? DICE.rapida : "";
    reto().otraVez(undefined, sano);
  }
  /** Otra contra quien ya venciste, o una revancha sin qué apostar: con todo sano, y
   * no se guarda nada. */
  function porGusto() {
    const paso = pasoDe(archivo.juego(), cual);
    if (!paso) return false;
    modo = "gusto";
    nivel = paso.nivel;
    afina = paso.mano;
    if (!cual.repite) alista(paso.contra);
    reto().otraVez(undefined, mio.armario.dano() ? DICE.rapida : "");
    return true;
  }
  /** El daño con el que entras: por gusto, ninguno. */
  const conDano = () => (cual.repite ? undefined : mio.armario.dano());
  /** Como acabó, para enseñarlo. @type {(c: Cambio, traia: boolean, guardado: boolean) => void} */
  function anota(c, traia, guardado) {
    cambio = c;
    quedo = {
      gano: c.gano,
      pierde: c.pierde,
      rotas: c.rotas,
      contra,
      danado: c.gano ? traia : danado(archivo.juego()),
      cosas: cosasDe(c),
      guardado,
    };
  }
  /** @type {(f: Fin) => void} */
  function acaba(f) {
    const antes = archivo.juego();
    const traia = danado(antes) || Object.values(f.mias).some(Boolean);
    const r = archivo.haz((j) => termina(j, clave, f));
    clave = "";
    if (r.ok) anota(r.cambio, traia, r.guardado);
    else recado = OTRA_PESTANA;
  }
  return {
    /** Contra quién: el paso que toca, una revancha o uno ya vencido. */
    cual: () => cual,
    /** @type {(otra: Cual) => void} */
    escoge(otra) {
      cual = otra;
    },
    /** Se presentan en grande, antes de jugar. @type {(quienes: string[]) => void} */
    presenta(quienes) {
      alista(quienes, conDano());
      careo.llega(quienes, true);
    },
    /** Cambiaste de trompo sin moverte de ahí. */
    cambiaste: () => alista(contra, conDano()),
    /** Le entras. `mia`: la que se enseñó que pedía. → si se pudo.
     * @type {(mia: string | null) => boolean} */
    entra(mia) {
      const sinApuesta = falta(archivo.juego(), cual) === "falta-apostar";
      if (cual.repite || sinApuesta) {
        const va = porGusto();
        careo.pasa();
        return va;
      }
      const r = archivo.haz((j) =>
        empieza(j, susSemillas(j, quienesToca(j)), mia, cual),
      );
      if (!r.ok) return false;
      const ya = arranca();
      careo.pasa();
      return ya;
    },
    /** La que quedó a medias. */
    sigue() {
      const { partida } = archivo.juego();
      careo.llega(partida?.rivales.map((r) => r.vecino) ?? []);
      return arranca();
    },
    /** La rápida, antes de jugar: los pone en el ruedo. → quiénes son. */
    prepara() {
      const quienes = quienesRapida();
      // Aquí se juega con todo sano.
      alista(quienes);
      return quienes;
    },
    rapida() {
      const { donde } = archivo.juego().rapida;
      turnos[donde] = (turnos[donde] ?? 0) + 1;
      rapida();
    },
    /** Los mismos, otra vez. → si hay que pasar antes con el vecino, porque pide
     * algo. */
    otraVez() {
      vista.limpia();
      if (modo === "rapida" || modo === "gusto") {
        reto().otraVez(undefined, "");
        return false;
      }
      const j = archivo.juego();
      if (falta(j, cual) || pide(j, cual)) return true;
      const r = archivo.haz((j) =>
        empieza(j, susSemillas(j, contra), null, cual),
      );
      cambio = quedo = null;
      if (!r.ok) return true;
      // Lo que se te rompió ya no lo traes.
      const { pinta } = mio.cambio();
      if (pinta) repinta(0, mio.pinta());
      return !arranca();
    },
    /** Ya con la partida decidida: primero se cobra y se guarda. @type {(f: Fin) => void} */
    cobra(f) {
      cambio = quedo = null;
      if (modo === "campana") acaba(f);
    },
    /** Acabó una ronda y falta otra: al volver, se sigue de aquí. Si no se pudo
     * guardar, la partida sigue igual. @type {(a: Avance) => void} */
    anotada(a) {
      if (modo !== "campana") return;
      const r = archivo.haz((j) => sigue(j, clave, a));
      if (r.ok) clave = sena(r.juego);
    },
    /** Cómo juega el de ese lado. @type {(i: number) => Mano} */
    mano: (i) => conMana(nivel, MANAS[contra[i - 1]], equipo.length, afina),
    quedo: () => quedo,
    /** Los trompos que llegaron, para estrenarlos uno por uno. */
    llegaron: () => cambio?.trompos.map((t) => t.id) ?? [],
    /** Si se vino del camino por puro gusto: al acabar se regresa ahí. */
    porGusto: () => modo === "gusto",
    gano: () => !!cambio?.gano,
    /** La pieza que ganaste, a tu trompo. → cómo se llama su botón. */
    ponselo() {
      const nueva = cambio?.gana[0];
      if (!nueva) return "";
      archivo.haz((j) => pon(j, activo(j).id, nueva.lugar, nueva.id));
      return `${nueva.lugar}:${nueva.id}`;
    },
    /** Lo que habrá que decir de regreso en el menú. */
    recado() {
      const dice = recado;
      recado = "";
      return dice;
    },
    /** Se levantan todos. */
    sale() {
      modo = "";
      contra = [];
      cambio = quedo = null;
      careo.quita();
      tablero.viste([]);
      mesa.deja();
      reto().prueba();
    },
    /** Se rinde: cuenta como perder, con el daño que llevaba. */
    raja() {
      if (modo !== "campana") return;
      const { partida } = archivo.juego();
      const mia = busca(archivo.juego(), partida?.mia ?? "");
      const nombre = seLlaman(contra);
      acaba({ gano: false, mias: reto().cuentas()[0] });
      if (mia && cambio) recado = `${nombre} se quedó con tu ${pieza(mia)}`;
    },
    /** Lo que se pierde si te rajas; nada, en la rápida. @returns {EnJuego | null} */
    enJuego() {
      const j = archivo.juego();
      const { partida } = j;
      if (modo !== "campana" || !partida) return null;
      const mia = busca(j, partida.mia ?? "");
      const { marcador } = reto().partida();
      return {
        quien: seLlaman(contra),
        pieza: mia ? `tu ${pieza(mia)}` : "",
        van: marcador.some(Boolean) ? marcador.join(" a ") : "",
      };
    },
  };
  /** @type {(j: Juego) => string[]} */
  function quienesToca(j) {
    return pasoDe(j, cual)?.contra ?? [];
  }
}
/** @typedef {ReturnType<typeof retas>} Retas */
