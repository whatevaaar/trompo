// El taller y la mesa de pintura (ADR 0042). Lo suyo baja aparte, en cuanto se ve el
// menú: aquí queda la puerta, para que abrirlos no espere ni truene si no ha llegado.
import { $, escribe } from "./pagina.js";
/** @import { Pantalla } from "./camino.js" */
/** @import { Banco, Pedidos } from "./banco/banco.js" */

const MIAS = ["taller", "pintura"];
const NO_LLEGO = "No llegó el taller. Revisa tu internet y vuelve a entrar.";

/** Su estilo, que también baja aparte. @type {() => Promise<void>} */
function estilo() {
  const ya = document.getElementById("estilo-banco");
  if (ya) return Promise.resolve();
  const link = document.createElement("link");
  Object.assign(link, {
    id: "estilo-banco",
    rel: "stylesheet",
    href: document.querySelector("main")?.dataset.banco,
  });
  return new Promise((ok, mal) => {
    link.onload = () => ok();
    link.onerror = () => {
      // Para que la próxima vez se vuelva a pedir.
      link.remove();
      mal(new Error("No llegó el estilo"));
    };
    document.head.append(link);
  });
}

/** @param {Pedidos} on */
export function taller(on) {
  /** @type {Banco | null} */
  let banco = null;
  /** @type {Pantalla} */
  let pantalla = "inicio";
  /** Lo que hay que enseñar al abrir. */
  let nuevo = "";

  async function trae() {
    const [m] = await Promise.all([import("./banco/banco.js"), estilo()]);
    banco ??= m.banco(on);
  }
  function entra() {
    banco?.pon(pantalla, nuevo);
    if (MIAS.includes(pantalla)) nuevo = "";
  }
  return {
    /** Que vaya bajando. */
    alista: () => void trae().catch(() => {}),
    /** Cambió la pantalla. @type {(p: Pantalla) => void} */
    pon(p) {
      pantalla = p;
      if (banco || !MIAS.includes(p)) return entra();
      const falta = $(`${p}-falta`);
      trae().then(
        () => {
          escribe(falta, "");
          entra();
        },
        () => escribe(falta, NO_LLEGO),
      );
    },
    /** Al abrir, a la vista: «cuerpo:g3», o una pintura. @type {(que: string) => void} */
    ensena: (que) => void (nuevo = que),
    /** Lo tuyo cambió. */
    dice: () => banco?.dice(),
  };
}
