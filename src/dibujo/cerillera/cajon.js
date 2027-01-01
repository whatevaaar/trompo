// El cajón de la caja de cerillos: el forro, la solapa del frente y las piezas de
// tu trompo. Bajo la funda va aplastado, y se levanta al salir: así nada la
// atraviesa.
import * as THREE from "three";
import { mezcla, rampa } from "../../base/num.js";
import { ROTA } from "../../piezas/estados.js";
import { CARTON, cosa } from "./cosas.js";
import { tuTrompo } from "./piezas.js";
import { advertencia, solapa as solapaDe } from "./solapa.js";
/** @import { Blanco } from "./casilla.js" */
/** @import { Hilera } from "./hilera.js" */
/** @import { TuTrompo } from "./piezas.js" */
/** @import { Puesto } from "./cerillera.js" */
/** @import { Lugar } from "../../piezas/catalogo.js" */

const { smoothstep } = THREE.MathUtils;

const CAJON = { w: 13.8, h: 5.7, d: 10.2, g: 0.3, piso: 4.15 };
const { w: W, h: H, d: D, g: R } = CAJON;
const SOLAPA = {
  h: 5.8,
  g: 0.3,
  // Se desdobla, para leerse de cara (rad).
  abre: 0.72,
  pega: 0.1,
  baja: 0.1,
  // Qué tan adelante va: bajo la funda y afuera.
  z: [-0.35, 0.1],
};
// Lo que se pinta de las ganadas por cuadro (ms).
const RATO = 4;
const APLASTA = { cajon: 0.42, solapa: 0.5, sale: [0.5, 0.92] };

/**
 * @typedef {object} Recorre  las hileras que no caben, por su lugar
 * @property {(cual: string, dx: number) => void} lleva
 * @property {(cual: string, vx: number) => void} suelta
 * @property {(clave: string) => void} asoma  hasta que esa se vea completa
 * @property {() => { pintadas: boolean, vivas: number[] }} ganadas  si ya no falta
 *   pintar ninguna de las que se ven, y cuántas están armadas en cada hilera
 */
/** @param {Puesto} inicial @param {boolean} calma */
export function cajon(inicial, calma) {
  const grupo = new THREE.Group();
  const paredes = [
    { caja: [W, CAJON.piso, D], en: [0, CAJON.piso / 2, 0] },
    ...[-1, 1].flatMap((s) => [
      { caja: [W, H, R], en: [0, H / 2, (s * (D - R)) / 2] },
      { caja: [R, H, D], en: [(s * (W - R)) / 2, H / 2, 0] },
    ]),
  ];
  grupo.add(cosa(paredes.map((p) => ({ ...p, color: CARTON.forro }))));

  const solapa = new THREE.Group();
  solapa.position.y = H - SOLAPA.baja;
  const { h, g: grueso, pega } = SOLAPA;
  solapa.add(
    cosa([
      {
        caja: [W, h, grueso],
        en: [0, -h / 2, -grueso / 2],
        color: CARTON.caja,
      },
    ]),
  );
  const suya = solapaDe(W, h, pega);
  suya.malla.position.set(0, -h / 2, pega / 2);
  // Lo que hay que saber de la pieza escogida.
  const dice = advertencia();
  dice.malla.position.set(0, -h, pega);
  solapa.add(suya.malla, dice.malla);
  grupo.add(solapa);

  /** @type {TuTrompo | null} */
  let trompo = null;
  let puesto = inicial;

  function* arma() {
    const suyo = yield* tuTrompo(R, calma, puesto.cajon.iniciales);
    yield;
    trompo = suyo;
    suyo.grupo.position.y = CAJON.piso - R;
    grupo.add(suyo.grupo);
    marca();
    yield;
  }
  const obra = arma();
  let hecho = false;
  let pintado = false;
  /** @returns {Hilera[]} */
  const hileras = () => (trompo ? Object.values(trompo.hileras) : []);
  /** @type {(cual: string) => Hilera | undefined} */
  const hileraDe = (cual) => trompo?.hileras[/** @type {Lugar} */ (cual)];
  const casillas = () => [
    ...(trompo?.casillas ?? []),
    ...hileras().flatMap((h) => h.casillas()),
  ];
  function marca() {
    const { nombre, mano, cajon: c } = puesto;
    suya.pinta(nombre);
    dice.dice(c.dice);
    if (!trompo) return;
    trompo.cuerda(mano);
    trompo.pon(c.ganadas);
    marcaCasillas();
  }
  function marcaCasillas() {
    const { puestas, mirada } = puesto.cajon;
    for (const c of casillas()) {
      const [grupo, id] = c.clave.split(":");
      if (!id) continue;
      // La rota no se pone, pero se ve cuál tocaste.
      const rota = mirada?.id === id && mirada.estado === ROTA;
      c.marca(puestas[/** @type {Lugar} */ (grupo)] === id || rota);
    }
  }
  /** Pinta un rato las ganadas que se ven. */
  function pinta() {
    const hasta = performance.now() + RATO;
    let falta = true;
    while (falta && performance.now() < hasta)
      falta = hileras().some((h) => h.pinta());
    pintado = !falta;
  }
  return {
    grupo,
    /** Lo que se toca de Tu trompo que no es una casilla.
     * @type {(clave: string) => Blanco | undefined} */
    blanco(clave) {
      if (clave === "nombrar") return suya.blanco;
      const [grupo, cual] = clave.split(":");
      const h = grupo === "hilera" ? hileraDe(cual) : undefined;
      return h?.sobra() ? h.blanco() : undefined;
    },
    /** Con qué se recorren. Lo del dedo va en partes del ancho de la pantalla, que
     * son tantos cm. @type {(ancho: () => number) => Recorre} */
    hilera: (ancho) => ({
      lleva: (cual, dx) => hileraDe(cual)?.lleva(dx * ancho()),
      suelta: (cual, vx) => hileraDe(cual)?.suelta(vx * ancho()),
      asoma(clave) {
        const [cual, valor] = clave.split(":");
        hileraDe(cual)?.asoma(valor);
      },
      ganadas: () => ({
        pintadas: hecho && pintado,
        vivas: hileras().map((h) => h.vivas()),
      }),
    }),
    /** Al abrirla, lo puesto a la vista. */
    abre() {
      for (const [lugar, h] of Object.entries(trompo?.hileras ?? {})) {
        h.asoma(puesto.cajon.puestas[/** @type {Lugar} */ (lugar)], true);
        h.mece();
      }
    },
    /** Arma otra pieza de lo de adentro. → si falta algo. */
    arma() {
      hecho ||= !!obra.next().done;
      return !hecho;
    },
    casillas,
    /** @type {(q: Puesto) => void} */
    pinta(q) {
      puesto = q;
      marca();
    },
    /** `x`: de 0, cerrada, a 1, abierta. @type {(x: number, dt: number, seg: number) => void} */
    avanza(x, dt, seg) {
      dice.malla.visible = dice.hay();
      const [desde, hasta] = APLASTA.sale;
      const k = smoothstep(rampa(x, desde, hasta), 0, 1);
      grupo.scale.y = mezcla(APLASTA.cajon, 1, k);
      solapa.scale.y = mezcla(APLASTA.solapa, 1, k);
      solapa.rotation.x = -SOLAPA.abre * k;
      solapa.position.z = D / 2 + mezcla(SOLAPA.z[0], SOLAPA.z[1], k);
      if (!trompo) return;
      for (const c of trompo.casillas) c.avanza(dt, seg);
      const nacio = hileras().map((h) => h.avanza(dt, seg));
      if (nacio.includes(true)) marcaCasillas();
      if (hecho) pinta();
    },
  };
}
/** @typedef {ReturnType<typeof cajon>} Cajon */
