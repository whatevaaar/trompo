// El camino entre pantallas, sobre el historial del navegador: así «atrás»
// regresa una pantalla y no saca del juego (ADR 0020).

/** @typedef {"inicio" | "taller" | "reta" | "juego"} Pantalla */
/** @typedef {Pick<History, "state" | "pushState" | "replaceState" | "go">} Historia */
/**
 * @typedef {object} Avisos
 * @property {(p: Pantalla, antes: Pantalla) => void} pon  cambió la pantalla
 * @property {() => boolean} enPartida  si salir la tiraría a medias
 * @property {() => void} atras  pidieron salir de la partida: pregunta, o quita
 *   la pregunta si ya estaba
 */

// Cuántas entradas hay sobre Inicio. La partida lleva dos: la de abajo recibe
// el «atrás» y da tiempo de preguntar sin haber salido.
const MENU = 1;
const PARTIDA = 2;

/** @type {(historia: Historia, on: Avisos) => { abre: (p: Pantalla) => void, juega: () => void, inicio: () => void, sigue: () => void, regresa: () => void, arranca: () => void }} */
export function camino(historia, on) {
  /** @type {Pantalla} */
  let actual = "inicio";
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
  const inicio = () => {
    pon("inicio");
    if (hondo()) historia.go(-hondo());
  };
  /** Deja la partida con sus dos entradas. */
  const sigue = () => {
    for (let n = hondo(); n < PARTIDA; n++) apila("juego", n + 1);
  };
  return {
    inicio,
    sigue,
    abre(p) {
      apila(p, MENU);
      pon(p);
    },
    /** De La reta: su lugar lo toma la partida, y salir da a Inicio. */
    juega() {
      historia.replaceState({ pantalla: "juego", hondo: MENU }, "");
      sigue();
      pon("juego");
    },
    /** El navegador ya se movió: con el botón, el gesto o `inicio`. */
    regresa() {
      if (actual === "juego" && on.enPartida()) return on.atras();
      const p = historia.state?.pantalla ?? "inicio";
      // Una partida que ya no existe no se puede abrir.
      if (p === "juego") inicio();
      else pon(p);
    },
    /** Al recargar, el historial sigue ahí. */
    arranca() {
      if (historia.state?.pantalla) this.regresa();
      else historia.replaceState({ pantalla: "inicio", hondo: 0 }, "");
    },
  };
}
