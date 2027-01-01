// El camino entre pantallas, sobre el historial del navegador: así «atrás»
// regresa una pantalla y no saca del juego (ADR 0025).

/** @typedef {"inicio" | "taller" | "paga" | "reta" | "juego" | "tesoros" | "pieza" | "acomoda"} Pantalla */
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
 * @property {() => void} juega
 * @property {() => void} inicio
 * @property {() => void} sigue
 * @property {() => void} regresa
 * @property {() => void} arranca
 */

// Cuántas entradas hay sobre Inicio. La partida lleva dos: la de abajo recibe
// el «atrás» y da tiempo de preguntar sin haber salido.
const MENU = 1;
const PARTIDA = 2;
/** @type {Record<Pantalla, number>} */
const HONDO = {
  inicio: 0,
  taller: MENU,
  paga: MENU + 1,
  reta: MENU,
  juego: PARTIDA,
  tesoros: MENU,
  pieza: MENU + 1,
  acomoda: MENU + 1,
};
/** Las que van encima de otra, y sin ella no se abren.
 * @type {Partial<Record<Pantalla, Pantalla>>} */
const BAJO = { paga: "taller", pieza: "tesoros", acomoda: "tesoros" };

/** @type {(historia: Historia, on: Avisos) => Camino} */
export function camino(historia, on) {
  /** @type {Pantalla} */
  let actual = "inicio";
  // Si se pidió regresar y el navegador no ha llegado.
  let viaja = false;
  const hondo = () => historia.state?.hondo ?? 0;
  /** @type {(pantalla: Pantalla, hondo: number) => void} */
  const apila = (pantalla, hondo) =>
    historia.pushState({ pantalla, hondo }, "");
  /** @type {(p: Pantalla) => void} */
  const pon = (p) => {
    if (p === actual) return;
    const antes = actual;
    actual = p;
    on.pon(p, antes);
  };
  /** Deja el historial como lo pide la pantalla de ahora. */
  const empareja = () => {
    if (viaja) return;
    const debe = HONDO[actual];
    const sobra = hondo() - debe;
    if (sobra > 0) {
      viaja = true;
      return historia.go(-sobra);
    }
    for (let n = hondo() + 1; n <= debe; n++)
      apila(n < debe ? (BAJO[actual] ?? actual) : actual, n);
    if (historia.state?.pantalla !== actual)
      historia.replaceState({ pantalla: actual, hondo: debe }, "");
  };
  /** @type {(p: Pantalla) => void} */
  const cae = (p) => {
    pon(p);
    empareja();
  };
  const inicio = () => cae("inicio");
  /** Deja la partida con sus dos entradas. */
  const sigue = () => {
    for (let n = hondo(); n < PARTIDA; n++) apila("juego", n + 1);
  };
  return {
    inicio,
    sigue,
    abre(p) {
      if (p === actual) return;
      apila(p, HONDO[p]);
      pon(p);
    },
    cambia(p) {
      historia.replaceState({ pantalla: p, hondo: HONDO[p] }, "");
      pon(p);
    },
    cierra: () => cae(BAJO[actual] ?? "inicio"),
    /** De La reta, su lugar lo toma la partida; de Inicio, va encima. De las dos,
     * salir da a Inicio. */
    juega() {
      if (hondo() >= MENU)
        historia.replaceState({ pantalla: "juego", hondo: MENU }, "");
      sigue();
      pon("juego");
    },
    /** El navegador ya se movió: con el botón, el gesto o `inicio`. */
    regresa() {
      if (viaja) {
        // Llegó lo que se había pedido. Si en lo que llegaba ya se abrió o se
        // cerró otra, manda la que se ve.
        viaja = false;
        return empareja();
      }
      if (actual === "juego" && on.enPartida()) return on.atras();
      /** @type {Pantalla} */
      const p = historia.state?.pantalla ?? "inicio";
      // Una partida que ya no existe no se puede abrir; una pieza, tampoco.
      if (p === "juego") inicio();
      else if (p !== actual) cae(BAJO[p] ?? p);
    },
    /** Al recargar, el historial sigue ahí. */
    arranca() {
      if (historia.state?.pantalla) this.regresa();
      else historia.replaceState({ pantalla: "inicio", hondo: 0 }, "");
    },
  };
}
