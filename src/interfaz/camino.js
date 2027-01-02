// El camino entre pantallas, sobre el historial del navegador: así «atrás» regresa
// una pantalla y no saca del juego (ADR 0020 y 0041). Cada pantalla es una entrada;
// la partida lleva dos: la de abajo recibe el «atrás» y da tiempo de preguntar sin
// haber salido.

/** @typedef {"inicio" | "cuadra" | "vecino" | "rapida" | "taller" | "pintura" | "tesoros" | "pieza" | "acomoda" | "estreno" | "juego"} Pantalla */
/** @typedef {Pick<History, "state" | "pushState" | "replaceState" | "go">} Historia */
/**
 * @typedef {object} Avisos
 * @property {(p: Pantalla, antes: Pantalla) => void} pon  cambió la pantalla
 * @property {() => boolean} enPartida  si salir la tiraría a medias
 * @property {() => void} atras  pidieron salir de la partida: pregunta, o quita
 *   la pregunta si ya estaba
 *
 * @typedef {object} Camino
 * @property {(p: Pantalla) => void} abre
 * @property {(p: Pantalla) => void} cambia  toma el lugar de la de ahora
 * @property {() => void} cierra  una pantalla para atrás
 * @property {(...pila: Pantalla[]) => void} ve  a esa, con estas debajo; Inicio
 *   siempre está hasta abajo
 * @property {() => void} juega  la partida toma el lugar de donde se pidió
 * @property {() => void} sigue
 * @property {() => void} regresa
 * @property {() => void} arranca
 * @property {() => Pantalla} debajo  a cuál se regresa
 */

/** Las que no se pueden abrir solas, al recargar. @type {Pantalla[]} */
const DE_PASO = ["juego", "pieza", "acomoda", "estreno"];
/** @type {Pantalla[]} */
const CASA = ["inicio"];

/** @type {(historia: Historia, on: Avisos) => Camino} */
export function camino(historia, on) {
  /** De Inicio a la que se ve. */
  let pila = CASA;
  // Si se pidió regresar y el navegador no ha llegado.
  let viaja = false;
  const actual = () => pila[pila.length - 1];
  const hondo = () => historia.state?.hondo ?? 0;
  const debe = () => pila.length - 1 + Number(actual() === "juego");
  /** Deja el historial como lo pide la pantalla de ahora. */
  function empareja() {
    if (viaja) return;
    const sobra = hondo() - debe();
    if (sobra > 0) {
      viaja = true;
      historia.go(-sobra);
      return;
    }
    for (let n = hondo() + 1; n <= debe(); n++)
      historia.pushState({ pila: pila.slice(0, n + 1), hondo: n }, "");
    if (historia.state?.pila?.join() !== pila.join())
      historia.replaceState({ pila, hondo: debe() }, "");
  }
  /** @type {(otra: Pantalla[]) => void} */
  function cae(otra) {
    const antes = actual();
    pila = otra;
    if (actual() !== antes) on.pon(actual(), antes);
    empareja();
  }
  return {
    debajo: () => pila[pila.length - 2] ?? "inicio",
    abre(p) {
      if (p !== actual()) cae([...pila, p]);
    },
    cambia: (p) => cae([...pila.slice(0, -1), p]),
    cierra: () => cae(pila.length > 1 ? pila.slice(0, -1) : pila),
    ve: (...otra) => cae([...CASA, ...otra.filter((p) => p !== "inicio")]),
    juega: () =>
      cae([...(pila.length > 1 ? pila.slice(0, -1) : pila), "juego"]),
    sigue: empareja,
    /** El navegador ya se movió: con el botón, el gesto o porque se le pidió. */
    regresa() {
      if (viaja) {
        // Llegó lo que se había pedido. Si en lo que llegaba ya se abrió o se
        // cerró otra, manda la que se ve.
        viaja = false;
        empareja();
        return;
      }
      if (actual() === "juego" && on.enPartida()) {
        on.atras();
        return;
      }
      const n = hondo();
      if (n < debe()) {
        cae(pila.slice(0, Math.min(n + 1, pila.length - 1)));
        return;
      }
      // Hacia adelante, a una que no se puede abrir sola: se queda donde está.
      /** @type {Pantalla[]} */
      const otra = historia.state?.pila ?? CASA;
      if (otra.some((p) => DE_PASO.includes(p))) empareja();
      else cae(otra);
    },
    /** Al recargar, el historial sigue ahí. */
    arranca() {
      /** @type {Pantalla[]} */
      const otra = historia.state?.pila ?? CASA;
      const hasta = otra.findIndex((p) => DE_PASO.includes(p));
      cae(hasta < 0 ? otra : otra.slice(0, hasta));
    },
  };
}
