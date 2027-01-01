// El menú: la caja de cerillos y la salida de la partida (ADR 0025). Dice qué se
// pidió, con el dedo o con el teclado; hacerlo le toca a quien lo usa.
import { ESCENARIOS } from "../piezas/escenarios.js";
import { gesto, sinDedo } from "./arrastre.js";
import { bautizo } from "./bautizo.js";
import { blancos, llena } from "./blancos.js";
import { sabeRaspar } from "./guardado.js";
import { caja } from "./caja.js";
import { camino } from "./camino.js";
import { telon } from "./telon.js";
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Marco } from "./blancos.js" */
/** @import { Dibujo } from "./caja.js" */
/** @import { Pantalla } from "./camino.js" */
/** @import { Eleccion } from "./opciones.js" */

/** Las pantallas que son la caja de cerillos: cerrada, y abierta de cada lado.
 * @typedef {"inicio" | "taller" | "reta"} Caja */
/**
 * @typedef {object} Cerillera  quien la dibuja y la mueve. Los recorridos van en
 *   partes del ancho de la pantalla
 * @property {(p: Caja | "tesoros") => void} ve
 * @property {(p: string) => boolean} llego  si ya se alcanza lo de esa pantalla
 * @property {(clave: string) => Marco | null} marco  dónde se ve algo (px)
 * @property {(clave: string) => void} brinca
 * @property {(dx: number) => void} lleva  el dedo trae la funda
 * @property {(vx: number) => Caja | "tesoros"} suelta  → en cuál queda
 * @property {Cerillo} cerillo
 *
 * @typedef {object} Cerillo  dónde va el dedo se dice en partes de la lija
 * @property {(u: number, v: number) => void} toma
 * @property {(u: number, v: number) => void} lleva
 * @property {() => void} suelta
 * @property {() => void} brinca  lo tocaron sin raspar
 * @property {() => void} prende  se raspa solo
 * @property {() => void} apaga
 * @property {(si: boolean) => void} sabe  si ya no hay que enseñarle
 * @property {() => Roce} roce
 * @property {() => number} ganas  con cuántas prendió, de 0 a 1
 * @property {(f: () => void) => void} alPrender
 *
 * @typedef {{ rapidez: number, calor: number, corrio: number }} Roce  cómo va
 *   raspando: cm/s, de 0 a 1, y cm
 *
 * @typedef {object} Pedidos
 * @property {(grupo: string, id: string) => void} escoge
 * @property {() => void} otraMano
 * @property {(nombre: string) => void} nombra
 * @property {() => void} otraPinta
 * @property {() => void} echa  a girar tu trompo
 * @property {(haz: () => void) => void} listo  en cuanto el lugar esté puesto
 * @property {() => void} juega      partida nueva, contra lo que diga La reta
 * @property {() => void} otraVez    los mismos trompos y el mismo rival
 * @property {() => void} sale
 * @property {(r: Roce) => void} roza  cada cuadro, lo que raspa el cerillo
 * @property {(que: "corre" | "chispa" | "prende" | "llamarada") => void} avisa  que se oiga y se
 *   sienta
 * @property {Cerillera} cerillera
 * @property {Dibujo} caja  quién dibuja la caja de Tesoros
 *
 * @typedef {object} Menu
 * @property {() => void} arranca
 * @property {(f: string) => void} fase   la partida cambió de fase
 * @property {() => boolean} pausa  si se está preguntando
 * @property {() => void} cuadro
 * @property {(suyo: string) => void} dice  lo escogido, para quien no lo ve;
 *   `suyo`, el nombre de su pinta
 */

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
// Al volver a Inicio, el foco va al botón de donde saliste.
/** @type {Partial<Record<Pantalla, string>>} */
const DE = {
  taller: "a-taller",
  reta: "a-reta",
  tesoros: "a-tesoros",
  pieza: "a-tesoros",
  acomoda: "a-tesoros",
};
/** @type {string[]} */
const MIAS = ["inicio", "taller", "reta"];
const LIJAS = ["jugar", "entrale"];
// Bajar el dedo así (px) cierra la caja.
const BAJA = 50;
// Dos toques al cerillo antes de esto (ms) lo prenden, y con estas ganas ya es
// llamarada.
const SEGUIDO = 3000;
const LLAMARADA = 0.5;

/** @type {(elige: Eleccion, on: Pedidos) => Menu} */
export function menu(elige, on) {
  const { cerillera } = on;
  const { cerillo } = cerillera;
  const salida = /** @type {HTMLDialogElement} */ ($("salida"));
  const pantallas = MIAS.map($);
  const rotula = bautizo((n) => on.nombra(n));
  const cubre = telon();
  /** @type {Pantalla} */
  let pantalla = "inicio";
  let enPartida = false;
  /** Si ya se raspó, y falta entrar. */
  let raspado = false;
  llena(elige);
  const coloca = blancos(cerillera.marco);

  /** @type {(p: Pantalla) => void} */
  function muestra(p) {
    pantalla = p;
    for (const s of pantallas) s.hidden = s.id !== p;
    $("menu").hidden = !MIAS.includes(p);
    if (p !== "juego")
      cerillera.ve(MIAS.includes(p) ? /** @type {Caja} */ (p) : "tesoros");
  }
  const va = camino(history, {
    pon(p, antes) {
      rotula.cierra();
      if (antes === "juego") {
        enPartida = false;
        cerillo.apaga();
        on.sale();
      } else if (p !== "juego") on.avisa("corre");
      const enCaja = tesoros.pon(p);
      muestra(p);
      if (enCaja) return;
      coloca();
      // El foco sigue a la pantalla: a su título, o al botón de donde saliste.
      if (p === "inicio") $(DE[antes] ?? "jugar").focus();
      else if (p === "juego") $("salir").focus();
      else $(p).querySelector("h2")?.focus();
    },
    enPartida: () => enPartida,
    atras() {
      if (!salida.open) return pregunta();
      // Sin esperar a que el navegador avise que cerró: puede venir otro atrás.
      salida.close();
      va.sigue();
    },
  });
  const tesoros = caja(on.caja, va);
  function pregunta() {
    salida.returnValue = "";
    salida.showModal();
  }
  /** @type {(p: string) => void} */
  function abre(p) {
    if (p === "inicio") va.cierra();
    else va.abre(/** @type {Pantalla} */ (p));
  }

  // --- Jugar: se raspa, prende y, detrás de la llama, empieza ---
  function raspa() {
    if (raspado) return;
    raspado = true;
    cerillo.prende();
  }
  let tocado = -Infinity;
  /** Un toque enseña cómo se raspa; dos seguidos lo hacen por ti. Sin dedo, a la
   * primera. @type {(e: MouseEvent) => void} */
  function toca(e) {
    const ya = e.timeStamp - tocado < SEGUIDO;
    if (raspado) return;
    if (sinDedo(e) || ya) return raspa();
    tocado = e.timeStamp;
    cerillo.brinca();
    on.avisa("chispa");
  }
  cerillo.sabe(sabeRaspar.recuerda());
  cerillo.alPrender(() => {
    // Con el dedo: ya aprendió.
    if (!raspado) {
      sabeRaspar.guarda(true);
      cerillo.sabe(true);
    }
    raspado = true;
    tocado = -Infinity;
    const de = pantalla;
    const ganas = cerillo.ganas();
    on.avisa(ganas > LLAMARADA ? "llamarada" : "prende");
    // Recién cambiado, el lugar puede tardar un instante. Si mientras tanto te
    // regresas, ya no se juega.
    on.listo(async () => {
      const sigue = () => pantalla === de;
      if (sigue()) await cubre.cierra(cerillera.marco("llama"), ganas);
      raspado = false;
      if (sigue()) {
        // Primero la partida: su «Salir», que recibe el foco, sale con ella.
        on.juega();
        va.juega();
      } else cerillo.apaga();
      cubre.abre();
    });
  });

  // --- El dedo ---
  let boton = "";
  /** De dónde salió, y qué trae: la funda, el cerillo o nada. */
  let [x0, y0] = [0, 0];
  let trae = "";
  /** Dónde va el dedo en la lija. @type {(x: number, y: number) => [number, number]} */
  const enLija = (x, y) => {
    const m = cerillera.marco(boton);
    return m ? [(x - m.x) / m.w, (y - m.y) / m.h] : [1, 1];
  };
  gesto(
    $("menu"),
    {
      empieza(x, y, cual) {
        [x0, y0, boton, trae] = [x, y, cual, ""];
        if (LIJAS.includes(cual) && !raspado) cerillo.toma(...enLija(x, y));
      },
      arranca() {},
      mueve(x, y) {
        const [dx, dy] = [x - x0, y - y0];
        if (raspado) return;
        if (!trae && LIJAS.includes(boton)) trae = "cerillo";
        trae ||= Math.abs(dx) > Math.abs(dy) ? "funda" : "nada";
        if (trae === "cerillo") cerillo.lleva(...enLija(x, y));
        else if (trae === "funda") cerillera.lleva(dx / innerWidth);
      },
      suelta(x, y, vx) {
        if (trae === "funda") {
          const a = cerillera.suelta(vx / innerWidth);
          if (a !== pantalla) abre(a);
        } else if (trae === "nada" && y - y0 > BAJA) abre("inicio");
      },
      toca: () => abre("inicio"),
      corta() {
        cerillo.suelta();
        if (trae === "funda") cerillera.suelta(0);
      },
      alza: cerillo.suelta,
    },
    true,
  );

  // --- Los botones ---
  addEventListener("popstate", va.regresa);
  for (const p of ["taller", "reta", "tesoros"])
    $(`a-${p}`).addEventListener("click", () => abre(p));
  for (const id of LIJAS) $(id).addEventListener("click", toca);
  for (const id of ["cierra-taller", "cierra-reta"])
    $(id).addEventListener("click", va.cierra);
  $("echa").addEventListener("click", on.echa);
  $("otra-pinta").addEventListener("click", () => {
    cerillera.brinca("otra-pinta");
    on.otraPinta();
  });
  $("mano").addEventListener("click", on.otraMano);
  $("nombrar").addEventListener("click", () => rotula.abre(elige.nombre()));
  $("menu").addEventListener("click", (e) => {
    if (!(e.target instanceof HTMLInputElement)) return;
    // También la que ya estaba: brinca, y así se nota que se tocó.
    cerillera.brinca(e.target.dataset.de ?? "");
  });
  $("menu").addEventListener("change", ({ target }) => {
    const { name, value } = /** @type {HTMLInputElement} */ (target);
    on.escoge(name, value);
  });
  addEventListener("keydown", (e) => {
    if (!MIAS.includes(pantalla) || document.querySelector("dialog[open]"))
      return;
    if (e.key === "Escape") abre("inicio");
    // Con el lugar o el rival escogido, «Entrar» es entrarle.
    const enOpcion = e.target instanceof HTMLInputElement;
    if (e.key === "Enter" && pantalla === "reta" && enOpcion) raspa();
  });
  $("salir").addEventListener("click", pregunta);
  salida.addEventListener("close", () => {
    if (salida.returnValue === "salir") va.inicio();
    else va.sigue();
  });
  $("otra-vez").addEventListener("click", () => {
    on.otraVez();
    $("salir").focus();
  });
  $("a-inicio").addEventListener("click", va.inicio);

  return {
    arranca() {
      muestra("inicio");
      va.arranca();
    },
    fase(f) {
      enPartida = f !== "arma" && f !== "fin";
      if (f === "fin") $("otra-vez").focus();
    },
    pausa: () => salida.open,
    cuadro() {
      if (!MIAS.includes(pantalla)) return;
      // Lo de adentro no se toca hasta que la funda lo destapa.
      $(pantalla).classList.toggle("lista", cerillera.llego(pantalla));
      coloca();
      on.roza(cerillo.roce());
    },
    dice(suyo) {
      const nombre = elige.nombre() || suyo;
      const { vamos } =
        ESCENARIOS[/** @type {Escenario} */ (elige.de("lugar"))];
      const contra = `${vamos.toLowerCase()}, contra ${elige.de("rival")}`;
      $("jugar").ariaLabel = `Jugar, ${contra}`;
      $("entrale").ariaLabel = `Éntrale, ${contra}`;
      $("nombrar").ariaLabel = `${nombre}: cámbiale el nombre`;
      $("echa").ariaLabel = `Echar a girar a ${nombre}`;
      $("mano").ariaLabel = `Cuerda ${elige.de("mano")}: cámbiala de mano`;
      rotula.sugiere(suyo);
    },
  };
}
