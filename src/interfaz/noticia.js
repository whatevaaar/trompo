// Lo que hay que decir de lo guardado (ADR 0039 y 0041): que llegó la campaña, que
// una apuesta de antes se canceló, o que aquí no se puede guardar. Nada se pierde sin
// avisar.
import { VECINOS } from "../piezas/trofeos.js";
import { sabeDeLaCuadra } from "./guardado.js";
/** @import { Archivo, Aviso } from "./archivo.js" */

/** @typedef {{ titulo: string, dice: string[] }} Noticia */
/** @type {Partial<Record<NonNullable<Aviso>, Noticia>>} */
const DE = {
  "sin-lugar": {
    titulo: "Aquí no se guarda",
    dice: [
      "Este navegador no deja guardar. Puedes jugar, pero al cerrar se pierde.",
      "Prueba sin el modo privado, o libera espacio.",
    ],
  },
  futuro: {
    titulo: "Falta actualizar",
    dice: [
      "Lo tuyo lo guardó una versión más nueva y aquí no se toca.",
      "Recarga con internet para seguir. Lo que juegues así no se guarda.",
    ],
  },
  rescatado: {
    titulo: "Algo venía roto",
    dice: ["Parte de lo guardado no se entendió. Lo demás sigue contigo."],
  },
};
/** Para quien ya jugaba. `con`: con quién dejó una apuesta; vacío, con nadie.
 * @type {(con: string) => Noticia} */
export const llegoLaCuadra = (con) => ({
  titulo: "¡Ya hay campaña!",
  dice: [
    "Recorre La cuadra y gánales a todos. Tu trompo y tus piezas siguen contigo.",
    ...(con
      ? [
          `Tu apuesta con ${VECINOS[con] ?? "ese vecino"} se canceló: nadie cobró y tu pieza se queda contigo.`,
        ]
      : []),
  ],
});
/** Qué se dice al abrir, en orden. @type {(aviso: Aviso, deAntes: { jugaba: boolean, cancelada: string }, sabe: boolean) => Noticia[]} */
export function queSeDice(aviso, { jugaba, cancelada }, sabe) {
  const suya = aviso ? DE[aviso] : undefined;
  const nueva = jugaba && !sabe && aviso !== "futuro";
  return [
    ...(suya ? [suya] : []),
    ...(nueva ? [llegoLaCuadra(cancelada)] : []),
  ];
}

const NO_GUARDA = "No se pudo guardar: dura hasta que cierres";

/** @param {(texto: string) => void} avisa */
export function noticias(avisa) {
  const caja = /** @type {HTMLDialogElement} */ (
    document.getElementById("noticia")
  );
  const titulo = /** @type {HTMLElement} */ (
    document.getElementById("noticia-titulo")
  );
  const cuerpo = /** @type {HTMLElement} */ (
    document.getElementById("noticia-dice")
  );
  /** @type {Noticia[]} */
  let faltan = [];
  // Hasta que se abra: ahí se dice completo.
  let avisado = true;
  function sigue() {
    const [una, ...resto] = faltan;
    faltan = resto;
    if (!una) return;
    titulo.textContent = una.titulo;
    cuerpo.replaceChildren(
      ...una.dice.map((d) => {
        const p = document.createElement("p");
        p.textContent = d;
        return p;
      }),
    );
    caja.showModal();
  }
  return {
    /** @type {(archivo: Pick<Archivo, "aviso" | "deAntes">) => void} */
    alAbrir(archivo) {
      const aviso = archivo.aviso();
      avisado = aviso === "sin-lugar" || aviso === "futuro";
      const deAntes = archivo.deAntes();
      faltan = queSeDice(aviso, deAntes, sabeDeLaCuadra.recuerda());
      // Hasta que la leyó: si recarga antes, se le vuelve a decir.
      const leida = () => {
        if (!faltan.length && deAntes.jugaba) sabeDeLaCuadra.guarda(true);
      };
      caja.addEventListener("submit", leida);
      caja.addEventListener("close", () => {
        leida();
        sigue();
      });
      sigue();
    },
    /** Algo no se pudo guardar. Se dice una vez. */
    noGuarda() {
      if (avisado) return;
      avisado = true;
      avisa(NO_GUARDA);
    },
  };
}
