// El taller de hoy (ADR 0025 y 0032): la caja de cerillos abierta, con las piezas que
// tienes, su nombre y la cuerda. Todo lo suyo entra y sale por aquí: otra pantalla que
// cumpla con `pon`, `cuadro` y `dice` toma su lugar sin tocar lo demás (ADR 0041).
import { LUGARES } from "../piezas/catalogo.js";
import { gesto } from "./arrastre.js";
import { bautizo } from "./bautizo.js";
import { acomoda, blancos, llena } from "./blancos.js";
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Ejemplar } from "../piezas/coleccion.js" */
/** @import { Armario } from "./armario.js" */
/** @import { Marco } from "./blancos.js" */

/**
 * @typedef {object} Cerillera  quien la dibuja y la mueve. Los recorridos van en
 *   partes del ancho de la pantalla
 * @property {(p: string) => void} ve
 * @property {(p: string) => boolean} llego  si ya se alcanza lo de esa pantalla
 * @property {(clave: string) => Marco | null} marco  dónde se ve algo (px)
 * @property {(clave: string) => void} brinca
 * @property {(dx: number) => void} lleva  el dedo trae la funda
 * @property {(vx: number) => boolean} suelta  → si se queda abierta
 * @property {Recorre} hilera
 *
 * @typedef {object} Recorre  una hilera de piezas que no cabe, por su lugar
 * @property {(cual: string, dx: number) => void} lleva  lo que se movió el dedo
 * @property {(cual: string, vx: number) => void} suelta
 * @property {(clave: string) => void} asoma  corre hasta que esa se vea
 *
 * @typedef {object} Pedidos
 * @property {Armario} armario
 * @property {(e: Ejemplar) => string} estado
 * @property {(como?: string) => void} cambia  algo de tu trompo o de su cajón;
 *   `como` suena, si cambió él
 * @property {() => void} otraMano
 * @property {(nombre: string) => void} nombra
 * @property {() => void} otraPinta
 * @property {() => void} echa  a girar tu trompo
 * @property {Cerillera} cerillera
 */

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
/** @type {(grupo: string) => grupo is Lugar} */
const esPieza = (grupo) => LUGARES.includes(/** @type {Lugar} */ (grupo));
// Bajar el dedo así (px) cierra la caja.
const BAJA = 50;

/** @param {Pedidos} on @param {() => void} cierra */
export function taller(on, cierra) {
  const { cerillera, armario } = on;
  const rotula = bautizo((n) => on.nombra(n));
  let puesto = false;
  let nombre = "";
  /** La que hay que enseñar al abrir. */
  let nueva = "";
  llena();
  const coloca = blancos(cerillera.marco);

  // --- El dedo ---
  /** De dónde salió, y qué trae: la funda, una hilera o nada. */
  let [x0, y0] = [0, 0];
  let trae = "";
  /** La hilera donde cayó el dedo, si es de las que corren, y dónde iba. */
  let [hilera, xa] = ["", 0];
  /** @type {(x: number, y: number) => string} */
  const hileraEn = (x, y) =>
    LUGARES.find((cual) => {
      const m = cerillera.marco(`hilera:${cual}`);
      return m && x > m.x && x < m.x + m.w && y > m.y && y < m.y + m.h;
    }) ?? "";
  gesto(
    $("menu"),
    {
      empieza(x, y) {
        [x0, y0, trae] = [x, y, ""];
        [hilera, xa] = [puesto ? hileraEn(x, y) : "", x];
      },
      arranca() {},
      mueve(x, y) {
        if (!puesto) return;
        const [dx, dy] = [x - x0, y - y0];
        const corre = hilera ? "hilera" : "funda";
        trae ||= Math.abs(dx) > Math.abs(dy) ? corre : "nada";
        if (trae === "funda") cerillera.lleva(dx / innerWidth);
        else if (trae === "hilera")
          cerillera.hilera.lleva(hilera, (x - xa) / innerWidth);
        xa = x;
      },
      suelta(x, y, vx) {
        if (trae === "funda" && !cerillera.suelta(vx / innerWidth)) cierra();
        else if (trae === "hilera")
          cerillera.hilera.suelta(hilera, vx / innerWidth);
        else if (trae === "nada" && y - y0 > BAJA) cierra();
      },
      toca() {
        if (puesto) cierra();
      },
      corta() {
        if (trae === "funda") cerillera.suelta(0);
        if (trae === "hilera") cerillera.hilera.suelta(hilera, 0);
      },
    },
    true,
  );

  // --- Los botones ---
  $("cierra-taller").addEventListener("click", cierra);
  $("echa").addEventListener("click", on.echa);
  $("otra-pinta").addEventListener("click", () => {
    cerillera.brinca("otra-pinta");
    on.otraPinta();
  });
  $("mano").addEventListener("click", on.otraMano);
  $("nombrar").addEventListener("click", () => rotula.abre(nombre));
  $("taller").addEventListener("click", (e) => {
    const o = /** @type {HTMLElement} */ (e.target);
    const clave = o.dataset?.de;
    if (!clave) return;
    // También la que ya estaba: brinca, y así se nota que se tocó.
    cerillera.brinca(clave);
    cerillera.hilera.asoma(clave);
    const [grupo, valor] = clave.split(":");
    if (!esPieza(grupo)) return;
    // La que se puede poner lo dice «change», que llega después.
    const suelta = o instanceof HTMLButtonElement;
    if (!suelta && !armario.trae(grupo, valor)) return;
    armario.toca(grupo, valor);
    on.cambia();
  });
  $("taller").addEventListener("change", ({ target }) => {
    const { name, value } = /** @type {HTMLInputElement} */ (target);
    if (!esPieza(name)) return;
    armario.pon(name, value);
    on.cambia("pieza");
    cerillera.hilera.asoma(`${name}:${value}`);
  });
  // Con el teclado, la que está fuera de la hilera se asoma.
  $("taller").addEventListener("focusin", ({ target }) => {
    const o = /** @type {HTMLElement} */ (target);
    if (o.dataset.de && o.matches(":focus-visible"))
      cerillera.hilera.asoma(o.dataset.de);
  });

  return {
    /** Se abre o se cierra. @type {(si: boolean) => void} */
    pon(si) {
      if (!si) rotula.cierra();
      if (si && !puesto) {
        armario.abre();
        on.cambia();
      }
      puesto = si;
      $("taller").hidden = !si;
      if (si && nueva) cerillera.hilera.asoma(nueva);
      nueva = "";
    },
    /** Al abrir, a la vista. @type {(clave: string) => void} */
    ensena: (clave) => void (nueva = clave),
    cuadro() {
      // Lo de adentro no se toca hasta que la funda lo destapa.
      $("taller").classList.toggle("lista", cerillera.llego("taller"));
      coloca();
    },
    /** Lo tuyo, para quien no lo ve.
     * @type {(q: { nombre: string, puso: string, deSuyo: string, mano: string, sePinta: boolean }) => void} */
    dice({ nombre: suyo, puso, deSuyo, mano, sePinta }) {
      nombre = puso;
      const c = armario.cajon();
      acomoda(c, on.estado);
      if ($("taller-dice").textContent !== c.dice)
        $("taller-dice").textContent = c.dice;
      $("nombrar").ariaLabel = `${suyo}: cámbiale el nombre`;
      $("echa").ariaLabel = `Echar a girar a ${suyo}`;
      $("mano").ariaLabel = `Cuerda ${mano}: cámbiala de mano`;
      $("otra-pinta").ariaDisabled = String(!sePinta);
      rotula.sugiere(deSuyo);
    },
  };
}
