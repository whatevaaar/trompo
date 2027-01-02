// La caja de Tesoros: qué hace el dedo, el teclado y «atrás» con ella
// (ADR 0021). En qué paso va lo dice el camino; dibujarla le toca a otro.
import { cambia, HUECO } from "./acomodo.js";
import { gesto } from "./arrastre.js";
import { aprendeACerrar, sabeCerrar, vecesEnCaja } from "./guardado.js";
import { danado } from "./dichos.js";
import { comoSeLeen } from "./opciones.js";
/** @import { Armado } from "../piezas/catalogo.js" */
/** @import { Estados } from "../piezas/coleccion.js" */
/** @import { Camino, Pantalla } from "./camino.js" */

/**
 * @typedef {{ nombre: string, armado: Armado, dano: Estados, activo: boolean }} Ejemplar
 *   `activo`: con el que juegas
 * @typedef {object} Tuyos  tus trompos y dónde va cada uno
 * @property {() => Ejemplar[]} todos
 * @property {() => number[]} orden  cuál va en cada lugar, por su número en la lista
 * @property {(i: number, j: number) => boolean} mueve  → si quedó guardado
 * @property {(cual: number) => string} juega  con ése. → por qué no se pudo
 * @property {() => Pegada[]} estampas  las de los vecinos, pegadas en la tapa
 * @property {() => Apartado[]} faltan  los trompos que se ganan y no has ganado
 *
 * @typedef {{ vecino: string, nombre: string, es: "normal" | "dorada" | null }} Pegada
 * @typedef {{ quien: string, dice: string }} Apartado  de quién es, y cómo se gana
 *
 * @typedef {object} Dibujo  la caja de verdad. Los trompos van por su número en la
 *   lista. Los pixeles, desde la esquina de la pantalla
 * @property {(orden: number[]) => void} abre
 * @property {() => void} cierra
 * @property {(suyas: Pegada[], faltan: string[]) => void} pega
 * @property {(i: number) => string} apartado  de quién es el que va en ese lugar
 * @property {(orden: number[]) => void} acomoda
 * @property {(id: number) => void} mira  trae uno a la cámara; -1, lo regresa
 * @property {(y: number, x: number) => void} gira  el que se mira (rad)
 * @property {(vy: number, vx: number) => void} suelta  con ese vuelo (rad/s)
 * @property {(x: number, y: number) => boolean} sobre  si cae en el que se mira
 * @property {(id: number, x: number, y: number) => boolean} toma  → si pudo
 * @property {(x: number, y: number) => number} lleva  → sobre qué lugar va
 * @property {() => void} deja
 * @property {(i: number) => void} senala
 * @property {(x: number, y: number) => number} lugarEn
 * @property {(x: number, y: number) => number} trompoEn  el lugar del trompo que
 *   se ve ahí, aunque la caja siga abriéndose; si no hay, como `lugarEn`
 * @property {(i: number) => { x: number, y: number, w: number, h: number }} marco
 * @property {(x: number, y: number) => void} asoma  de -1 a 1
 * @property {(x: number, y: number) => boolean} tomaTapa  → si estaba ahí
 * @property {(y: number) => void} llevaTapa
 * @property {(cuenta: boolean) => boolean} sueltaTapa  → si se va a cerrar; si
 *   no `cuenta`, se abre
 * @property {() => void} bajaTapa  se cierra con su peso
 * @property {() => void} cabecea
 * @property {(x: number, y: number) => boolean} afuera  ni caja ni tapa
 * @property {(f: (paso: "golpe" | "cerrada") => void) => void} alCerrar
 * @property {(cual: "toma" | "cae" | "tapa") => void} siente
 */

const MIA = ["tesoros", "pieza", "acomoda"];
const NADIE = -1;
// Las primeras veces se dice qué hacer; después estorba.
const VECES = { usar: 3, cerrar: 8 };
const PISTA = "Toca para mirar · Arrastra para acomodar";
const CIERRA = "Baja la tapa para cerrar";
// Cuándo se dice cómo cerrar (ms): si nadie hace nada, en cuanto usó la caja, o
// si ya solo falta eso.
const LUEGO = { quieto: 5000, uso: 900, falta: 1600 };
// Tan cerca de la orilla de la pantalla (px), el gesto es del teléfono.
const ORILLA = 20;
const TEMPORAL = "Este acomodo no se va a guardar";
// Lo que gira por cada pantalla de ancho (rad), y por cada flecha.
const VUELTA = 5;
const FLECHA = Math.PI / 12;

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** Las de la tapa, para quien no las ve. @type {(suyas: Pegada[]) => string} */
export function seOyen(suyas) {
  const hay = suyas.filter((s) => s.es);
  const faltan = suyas.filter((s) => !s.es).map((s) => s.nombre);
  const van = hay.map((s) => s.nombre + (s.es === "dorada" ? ", dorada" : ""));
  return [
    hay.length ? `Estampas en la tapa: ${van.join("; ")}.` : "",
    faltan.length ? `Faltan: ${faltan.join(", ")}.` : "",
  ]
    .join(" ")
    .trim();
}
/** @type {(dibujo: Dibujo, tuyos: Tuyos, va: Camino) => { pon: (p: Pantalla) => boolean }} */
export function caja(dibujo, tuyos, va) {
  const seccion = $("tesoros");
  const rotulo = $("rotulo");
  const pista = $("pista");
  /** @type {Pantalla} */
  let pantalla = "inicio";
  /** @type {Ejemplar[]} */
  let ejemplares = [];
  /** @type {number[]} */
  let orden = tuyos.orden();
  /** El lugar del que se mira o se mueve. */
  let tomado = 0;
  let dice = "";
  /** Si ya sabe cerrarla con la mano, y cuándo se le va a decir. */
  let sabe = false;
  let reloj = 0;
  /** Si los botones ya van siguiendo a la caja. */
  let sigo = false;

  const lugares = orden.map((_, i) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.addEventListener("click", () => toca(i));
    boton.addEventListener("focus", () => {
      coloca();
      if (pantalla === "acomoda") dibujo.senala(i);
    });
    return boton;
  });
  $("lugares").append(...lugares);

  /** Cada botón, encima de su lugar: ahí lo buscan el teclado y la voz. */
  function coloca() {
    lugares.forEach((b, i) => {
      const { x, y, w, h } = dibujo.marco(i);
      b.style.translate = `${x}px ${y}px`;
      b.style.width = `${w}px`;
      b.style.height = `${h}px`;
    });
  }
  /** Mientras la caja esté a la vista, los botones van con ella: la cámara se
   * mueve, y un cuadro puede tardar más que su viaje. */
  function sigue() {
    if (sigo) return;
    sigo = true;
    const cuadro = () => {
      sigo = MIA.includes(pantalla);
      if (!sigo) return;
      coloca();
      requestAnimationFrame(cuadro);
    };
    cuadro();
  }
  function rotula() {
    const eligiendo = pantalla === "acomoda";
    lugares.forEach((boton, i) => {
      const id = orden[i];
      const quien = dibujo.apartado(i);
      const hueco = quien ? `Apartado para ${quien}` : "Hueco";
      const nombre = ejemplares[id]?.nombre ?? hueco;
      boton.ariaLabel = `${nombre}, lugar ${i + 1}`;
      boton.ariaPressed = eligiendo && i === tomado ? "true" : null;
      // Un hueco solo sirve de destino.
      boton.disabled = id === HUECO && !eligiendo && !quien;
    });
    $("lugares").hidden = pantalla === "pieza";
    const e = ejemplares[orden[tomado]];
    rotulo.hidden = pantalla !== "pieza";
    if (pantalla === "pieza") {
      rotulo.children[0].textContent = e.nombre;
      const mal = danado(e.dano);
      rotulo.children[1].textContent = mal
        ? `${mal} · se compone cuando ganes`
        : comoSeLeen(e.armado);
      $("juega-con").hidden = e.activo;
    }
    $("con-el").hidden = pantalla !== "pieza";
    $("volver").ariaLabel =
      pantalla === "tesoros" ? "Cerrar la caja" : "Regresar a la caja";
    pista.textContent = eligiendo
      ? `¿A qué lugar va ${e.nombre}?`
      : pantalla === "tesoros"
        ? dice
        : "";
  }
  /** Con la tapa en movimiento, la pista estorba. */
  function calla() {
    if (!dice) return;
    dice = "";
    rotula();
  }
  /** Dentro de un rato, dice cómo se cierra. @type {(ms: number) => void} */
  function delata(ms) {
    clearTimeout(reloj);
    if (sabe || dice === CIERRA) return;
    reloj = window.setTimeout(() => {
      if (pantalla !== "tesoros" || lleva >= 0 || jala || dice === TEMPORAL)
        return;
      dice = CIERRA;
      rotula();
      dibujo.cabecea();
    }, ms);
  }
  /** @type {(i: number, j: number) => void} */
  function mueve(i, j) {
    if (i === j) return;
    orden = cambia(orden, i, j);
    tomado = j;
    if (!tuyos.mueve(i, j)) dice = TEMPORAL;
    dibujo.acomoda(orden);
    dibujo.siente("cae");
    delata(LUEGO.uso);
    rotula();
    lugares[j].focus();
  }
  /** @type {(i: number) => void} */
  function toca(i) {
    if (pantalla === "acomoda") {
      if (i >= 0) mueve(tomado, i);
      va.cierra();
    } else if (i >= 0 && orden[i] !== HUECO) {
      tomado = i;
      va.abre("pieza");
    } else if (i >= 0 && dibujo.apartado(i)) {
      const quien = dibujo.apartado(i);
      dice = tuyos.faltan().find((f) => f.quien === quien)?.dice ?? "";
      rotula();
    }
  }

  let lleva = NADIE;
  /** Si el dedo trae la tapa. */
  let jala = false;
  /** @type {(x: number, y: number) => boolean} */
  const enOrilla = (x, y) =>
    Math.min(x, y, innerWidth - x, innerHeight - y) < ORILLA;
  function sueltaTapa(cuenta = true) {
    if (jala && !dibujo.sueltaTapa(cuenta)) delata(LUEGO.falta);
    jala = false;
  }
  dibujo.alCerrar((paso) => {
    if (paso === "golpe") {
      dibujo.siente("tapa");
      aprendeACerrar();
    } else if (pantalla === "tesoros") va.cierra();
  });
  gesto(seccion, {
    // Manda dónde empieza: en un trompo, se lleva el trompo; en la tapa, la tapa.
    empieza(x, y) {
      if (pantalla !== "tesoros") return;
      const i = dibujo.trompoEn(x, y);
      lleva = i >= 0 && orden[i] !== HUECO ? i : NADIE;
      jala = i < 0 && !enOrilla(x, y) && dibujo.tomaTapa(x, y);
    },
    arranca(x, y) {
      if (pantalla !== "tesoros" || lleva < 0) return;
      if (dibujo.toma(orden[lleva], x, y)) dibujo.siente("toma");
      else lleva = NADIE;
    },
    mueve(x, y, dx, dy) {
      if (jala) {
        calla();
        dibujo.llevaTapa(y);
        return;
      }
      if (pantalla === "pieza") {
        const k = VUELTA / Math.min(innerWidth, innerHeight);
        dibujo.gira(dx * k, dy * k);
      } else if (pantalla === "tesoros" && lleva >= 0) dibujo.lleva(x, y);
      dibujo.asoma((2 * x) / innerWidth - 1, (2 * y) / innerHeight - 1);
    },
    suelta(x, y, vx, vy) {
      sueltaTapa();
      if (pantalla === "pieza") {
        const k = VUELTA / Math.min(innerWidth, innerHeight);
        dibujo.suelta(vx * k, vy * k);
      } else if (lleva >= 0) {
        const j = dibujo.lleva(x, y);
        dibujo.deja();
        if (j >= 0) mueve(lleva, j);
      }
      lleva = NADIE;
      dibujo.asoma(0, 0);
    },
    toca(x, y) {
      lleva = NADIE;
      sueltaTapa();
      if (pantalla === "pieza") {
        if (!dibujo.sobre(x, y)) va.cierra();
        return;
      }
      if (pantalla === "acomoda") return toca(dibujo.lugarEn(x, y));
      // Primero los trompos: si ya se ve, se abre.
      const i = dibujo.trompoEn(x, y);
      if (i < 0 && dibujo.afuera(x, y)) {
        calla();
        dibujo.bajaTapa();
      } else toca(i);
    },
    corta() {
      sueltaTapa(false);
      if (pantalla === "pieza") dibujo.suelta(0, 0);
      else if (lleva >= 0) dibujo.deja();
      lleva = NADIE;
      dibujo.asoma(0, 0);
    },
  });
  $("volver").addEventListener("click", va.cierra);
  $("mudar").addEventListener("click", () => va.cambia("acomoda"));
  $("juega-con").addEventListener("click", () => {
    dice = tuyos.juega(orden[tomado]);
    ejemplares = tuyos.todos();
    va.cierra();
  });
  // Al taller va el que traes: con éste, desde ahora.
  $("caja-taller").addEventListener("click", () => {
    dice = tuyos.juega(orden[tomado]);
    if (dice) va.cierra();
    else va.cambia("taller");
  });
  addEventListener("keydown", (e) => {
    if (!MIA.includes(pantalla)) return;
    if (e.key === "Escape") va.cierra();
    const lado = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
    if (pantalla !== "pieza" || !lado) return;
    dibujo.gira(lado * FLECHA, 0);
    dibujo.suelta(0, 0);
  });
  function abre() {
    const veces = vecesEnCaja();
    const falta = veces > VECES.usar;
    sabe = sabeCerrar() || veces > VECES.cerrar;
    dice = falta ? "" : PISTA;
    delata(falta ? LUEGO.falta : LUEGO.quieto);
    orden = tuyos.orden();
    ejemplares = tuyos.todos();
    const estampas = tuyos.estampas();
    dibujo.pega(
      estampas,
      tuyos.faltan().map((f) => f.quien),
    );
    $("estampas").textContent = seOyen(estampas);
    dibujo.abre(orden);
    seccion.hidden = false;
    sigue();
    seccion.querySelector("h2")?.focus();
  }
  return {
    /** → si esa pantalla es de la caja. */
    pon(p) {
      const antes = pantalla;
      pantalla = p;
      const era = MIA.includes(antes);
      if (!MIA.includes(p)) {
        if (era) dibujo.cierra();
        clearTimeout(reloj);
        jala = false;
        seccion.hidden = true;
        return false;
      }
      if (!era) abre();
      dibujo.mira(p === "pieza" ? orden[tomado] : NADIE);
      dibujo.senala(p === "acomoda" ? tomado : NADIE);
      rotula();
      if (p === "pieza") rotulo.focus();
      // El foco se queda con el trompo que se miraba o se movía.
      else if (era) {
        lugares[tomado].focus();
        delata(LUEGO.uso);
      }
      return true;
    },
  };
}
