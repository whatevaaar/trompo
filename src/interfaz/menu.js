// El menú (ADR 0041): qué pantalla se ve, cómo se pasa de una a otra y lo que se pide
// en cada una, con el dedo o con el teclado. Hacerlo le toca a quien lo usa.
import { caja } from "./caja.js";
import { camino } from "./camino.js";
import { $ } from "./pagina.js";
import { raspar } from "./raspar.js";
import { salida } from "./salida.js";
import { taller } from "./taller.js";
import { telon } from "./telon.js";
/** @import { Dibujo, Tuyos } from "./caja.js" */
/** @import { Pantalla } from "./camino.js" */
/** @import { Cerillo, Roce } from "./raspar.js" */
/** @import { EnJuego } from "./salida.js" */
/** @import { Pedidos as DelTaller } from "./banco/banco.js" */

/**
 * @typedef {object} Propios
 * @property {(haz: () => void) => void} listo  en cuanto el lugar esté puesto
 * @property {(de: string) => void} alista  desde ahí se va a otro lugar: que se arme
 * @property {(de: string) => void} entra   rasparon en esa pantalla
 * @property {(p: Pantalla, antes: Pantalla) => void} ve  cambió la pantalla: que se
 *   ponga lo suyo
 * @property {(tapa: { arriba: number, abajo: number, derecha: number }, ya: boolean) => void} libre
 *   lo que tapa la página (px)
 * @property {() => void} otraVez    los mismos trompos y el mismo rival
 * @property {() => Pantalla[]} afuera  a dónde se sale de ésta; vacío, a Inicio
 * @property {() => void} sale       se acabó la partida, o se dejó
 * @property {() => void} ponselo    lo que ganaste, a tu trompo
 * @property {() => EnJuego | null} enJuego  lo que se pierde si te rajas
 * @property {() => boolean} decidida  ya se sabe quién ganó la partida
 * @property {() => void} raja  se rinde
 * @property {(r: Roce) => void} roza  cada cuadro, lo que raspa el cerillo
 * @property {(que: "corre" | "chispa" | "prende" | "llamarada") => void} avisa  que se
 *   oiga y se sienta
 * @property {Cerillo} cerillo
 * @property {Dibujo} caja  quién dibuja la caja de Tesoros
 * @property {Tuyos} tuyos
 * @property {{ ve: (p: string) => void }} cerillera  quien dibuja el menú
 * @typedef {Propios & Omit<DelTaller, "abre" | "cierra" | "mide">} Pedidos
 */

// Al regresar, el foco va al botón de donde saliste.
/** @type {Partial<Record<Pantalla, string>>} */
const DE = {
  taller: "al-taller",
  pintura: "a-pintura",
  cuadra: "a-cuadra",
  rapida: "a-rapida",
  tesoros: "a-tesoros",
  pieza: "a-tesoros",
  acomoda: "a-tesoros",
};
/** Las que son página. */
const PAGINAS = [
  "inicio",
  "cuadra",
  "vecino",
  "rapida",
  "estreno",
  "taller",
  "pintura",
];
/** Las que se ven sobre el ruedo; las demás, sobre el menú. */
const EN_RUEDO = ["vecino", "rapida", "juego"];
/** Donde tu trompo va entre el título y lo de abajo. */
const EN_BANCO = ["taller", "pintura"];
/** Lo que ocupa el marcador (px): la caja del remate va abajo de él. */
const MARCADOR = 84;
const ACOSTADO = matchMedia("(min-aspect-ratio: 1/1)");

/** @param {Pedidos} on */
export function menu(on) {
  const { cerillera, cerillo } = on;
  const cubre = telon();
  const secciones = PAGINAS.map($);
  /** @type {Pantalla} */
  let pantalla = "inicio";
  let enPartida = false;

  /** Lo que tapa la página, para encuadrar en lo que queda. @type {(ya: boolean) => void} */
  function mide(ya) {
    const hoja = document.querySelector(
      pantalla === "juego" ? "#fin" : `#${pantalla} > .pie`,
    );
    const tapa = { arriba: 0, abajo: 0, derecha: 0 };
    const esta = pantalla !== "juego" || conHoja();
    // Mientras entra va de camino: cuenta dónde se queda.
    if (pantalla === "juego" && esta) tapa.arriba = MARCADOR;
    const titulo = document.querySelector(`#${pantalla} > .cabecera`);
    if (EN_BANCO.includes(pantalla) && titulo instanceof HTMLElement)
      tapa.arriba = titulo.offsetHeight;
    if (esta && hoja instanceof HTMLElement && hoja.offsetHeight) {
      if (ACOSTADO.matches) tapa.derecha = hoja.offsetWidth;
      else tapa.abajo = $("mesa").clientHeight - hoja.offsetTop;
    }
    on.libre(tapa, ya);
  }
  const conHoja = () =>
    document.body.dataset.fase === "fin" && !$("resultado").hidden;

  /** @type {(p: Pantalla, antes: Pantalla) => void} */
  function muestra(p, antes) {
    pantalla = p;
    document.body.dataset.pantalla = p;
    for (const s of secciones) s.hidden = s.id !== p;
    cerillera.ve(p);
    on.ve(p, antes);
    suTaller.pon(p);
    const suya = document.getElementById(p);
    if (suya && PAGINAS.includes(p)) lijas.muda(suya);
    // Con otro fondo no hay de dónde venir: se encuadra de una vez.
    mide(p !== "juego" && enRuedo(p) !== enRuedo(antes));
  }
  const enRuedo = (/** @type {Pantalla} */ p) => EN_RUEDO.includes(p);

  const va = camino(history, {
    pon(p, antes) {
      if (antes === "juego") {
        enPartida = false;
        on.sale();
      } else if (p !== "juego") on.avisa("corre");
      if (enRuedo(p) !== enRuedo(antes)) cubre.corta();
      const enCaja = tesoros.pon(p);
      muestra(p, antes);
      if (enCaja) return;
      // El foco sigue a la pantalla: a su título, o al botón de donde saliste.
      if (p === "juego") return $("salir").focus();
      const boton = document.getElementById(DE[antes] ?? "");
      if (boton?.offsetParent && $(p).contains(boton)) boton.focus();
      else if (p === "inicio") $("jugar").focus();
      else $(p).querySelector("h2")?.focus();
    },
    enPartida: aMedias,
    atras() {
      if (!suSalida.abierta()) return suSalida.pregunta();
      // Sin esperar a que el navegador avise que cerró: puede venir otro atrás.
      suSalida.cierra();
      va.sigue();
    },
  });
  const suTaller = taller({
    ...on,
    abre: va.abre,
    cierra: va.cierra,
    mide: () => mide(false),
  });
  const suSalida = salida({
    enJuego: on.enJuego,
    raja: on.raja,
    sale: () => va.ve(...on.afuera()),
    sigue: va.sigue,
  });
  const tesoros = caja(on.caja, on.tuyos, va);
  const lijas = raspar({
    cerillo,
    cubre,
    pantalla: () => pantalla,
    listo: on.listo,
    avisa: on.avisa,
    alista: on.alista,
    entra: on.entra,
  });
  /** Si salir la tiraría: la que ya se ganó o se perdió, no. */
  function aMedias() {
    return enPartida && !on.decidida();
  }
  /** Por una puerta: lo suyo crece desde donde se tocó, si cambia el fondo.
   * @type {(p: Pantalla, boton: HTMLElement) => Promise<void>} */
  async function abre(p, boton) {
    if (enRuedo(p) === enRuedo(pantalla)) return va.abre(p);
    const de = pantalla;
    const { x, y, width, height } = boton.getBoundingClientRect();
    on.alista(p);
    await cubre.crece({ x: x + width / 2, y: y + height / 2 });
    on.listo(() => {
      if (pantalla === de) va.abre(p);
      cubre.abre();
    });
  }

  addEventListener("popstate", va.regresa);
  /** @type {[string, Pantalla][]} */ ([
    ["a-tesoros", "tesoros"],
    ["a-rapida", "rapida"],
    ["a-cuadra", "cuadra"],
    ["al-taller", "taller"],
  ]).forEach(([id, p]) =>
    $(id).addEventListener("click", () => void abre(p, $(id))),
  );
  for (const b of document.querySelectorAll(".echa"))
    b.addEventListener("click", on.echa);
  for (const b of document.querySelectorAll(".atras"))
    b.addEventListener("click", va.cierra);
  addEventListener("keydown", (e) => {
    const mia = PAGINAS.includes(pantalla);
    const estorba = document.querySelector("dialog[open]");
    if (e.key === "Escape" && mia && !estorba) va.cierra();
  });
  $("salir").addEventListener("click", () =>
    aMedias() ? suSalida.pregunta() : va.ve(...on.afuera()),
  );
  $("otra-vez").addEventListener("click", on.otraVez);
  $("ponselo").addEventListener("click", on.ponselo);
  $("a-inicio").addEventListener("click", () => va.ve(...on.afuera()));
  new ResizeObserver(() => mide(true)).observe($("mesa"));

  return {
    va,
    arranca() {
      muestra("inicio", "inicio");
      va.arranca();
      suTaller.alista();
    },
    /** La partida cambió de fase. @type {(f: string) => void} */
    fase(f) {
      enPartida = f === "lanza" || f === "juega" || f === "acabo";
      if (f === "fin") {
        mide(false);
        $(conHoja() ? "fin-titulo" : "otra-vez").focus();
      } else if (f === "lanza") mide(false);
    },
    /** Lo de esa pantalla cambió de tamaño. */
    mide: () => mide(false),
    /** Si se está preguntando. */
    pausa: suSalida.abierta,
    cual: () => pantalla,
    cuadro: () => on.roza(cerillo.roce()),
    dice: suTaller.dice,
    ensena: suTaller.ensena,
  };
}
/** @typedef {ReturnType<typeof menu>} Menu */
