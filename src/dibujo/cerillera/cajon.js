// El cajón de la caja de cerillos: el forro, la solapa del frente y lo que trae
// de cada lado. Bajo la funda va aplastado, y se levanta al salir: así nada la
// atraviesa.
import * as THREE from "three";
import { ESCENARIOS } from "../../piezas/escenarios.js";
import { mezcla, rampa } from "../../base/num.js";
import { ROTA } from "../../piezas/estados.js";
import { cara, CARTON, cosa } from "./cosas.js";
import { lija } from "./fosforo.js";
import { CUELGAN, modos } from "./modos.js";
import { pago } from "./pago.js";
import { tuTrompo } from "./piezas.js";
import { advertencia, laReta } from "./reta.js";
import { solapa as solapaDe } from "./solapa.js";
/** @import { Blanco, Casilla } from "./casilla.js" */
/** @import { Hilera } from "./hilera.js" */
/** @import { TuTrompo } from "./piezas.js" */
/** @import { Puesto } from "./cerillera.js" */
/** @import { Lugar } from "../../piezas/catalogo.js" */
/** @import { Devis } from "../../piezas/trofeos.js" */

const { smoothstep } = THREE.MathUtils;

const CAJON = { w: 13.8, h: 5.7, d: 10.2, g: 0.3, piso: 4.15 };
const { w: W, h: H, d: D, g: R } = CAJON;
const SOLAPA = {
  h: 5.8,
  g: 0.3,
  // Se desdobla, para leerse de cara (rad).
  abre: 0.72,
  px: 80,
  pega: 0.1,
  baja: 0.1,
  // Qué tan adelante va: bajo la funda y afuera.
  z: [-0.35, 0.1],
};
// Lo que se pinta de las ganadas por cuadro (ms).
const RATO = 4;
const APLASTA = { cajon: 0.42, solapa: 0.5, sale: [0.5, 0.92] };
/** La reta que quedó pendiente. @type {(d: Devis) => string} */
export const espera = ({ espera }) => `Te espera ${espera}`;
/** @typedef {{ grupo: THREE.Group, casillas: Casilla[] }} Lado */

/**
 * @typedef {object} Recorre  las hileras que no caben, por su lugar
 * @property {(cual: string, dx: number) => void} lleva
 * @property {(cual: string, vx: number) => void} suelta
 * @property {(clave: string) => void} asoma  hasta que esa se vea completa
 * @property {() => { pintadas: boolean, vivas: number[] }} ganadas  si ya no falta
 *   pintar ninguna de las que se ven, y cuántas están armadas en cada hilera
 */
/** @param {boolean} calma */
export function cajon(calma) {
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
  const { h, g: grueso, px, pega } = SOLAPA;
  const plana = { px, plana: true, maciza: true };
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
  const juega = cara(W - pega, h - pega, lija("¡Éntrale!"), plana).malla;
  for (const m of [suya.malla, juega]) {
    m.position.set(0, -h / 2, pega / 2);
    solapa.add(m);
  }
  // Lo que hay que saber: del lugar, y de la pieza escogida.
  const [ojo, dice] = [advertencia(), advertencia()];
  for (const { malla } of [ojo, dice]) {
    malla.position.set(0, -h, pega);
    solapa.add(malla);
  }
  const va = modos(calma);
  va.grupo.position.set(0, -h, pega);
  solapa.add(va.grupo);
  grupo.add(solapa);

  /** @type {{ trompo: TuTrompo, reta: Lado, pago: ReturnType<typeof pago> } | null} */
  let lados = null;
  /** @type {Puesto | null} */
  let puesto = null;

  function* arma() {
    const trompo = yield* tuTrompo(R, calma);
    yield;
    const reta = yield* laReta(R, calma);
    yield;
    lados = { trompo, reta, pago: pago(R, calma) };
    for (const { grupo: g } of Object.values(lados)) {
      g.position.y = CAJON.piso - R;
      grupo.add(g);
    }
    marca();
    // Una cosa por paso: repintar todas las escogidas a la vez se nota.
    yield;
  }
  const obra = arma();
  let hecho = false;
  let pintado = false;
  /** @returns {Hilera[]} */
  const hileras = () =>
    lados ? [...Object.values(lados.trompo.hileras), lados.pago.hilera] : [];
  /** La que se recorre, por lo que trae. @type {(cual: string) => Hilera | undefined} */
  const hileraDe = (cual) =>
    cual === "paga"
      ? lados?.pago.hilera
      : lados?.trompo.hileras[/** @type {Lugar} */ (cual)];
  const casillas = () =>
    lados
      ? [
          ...lados.trompo.casillas,
          ...lados.reta.casillas,
          ...va.casillas,
          ...hileras().flatMap((h) => h.casillas()),
        ]
      : [];
  /** Si es lo escogido. @type {(q: Puesto, grupo: string, id: string) => boolean} */
  function esSuya({ cajon: c, ...q }, grupo, id) {
    if (grupo === "paga") return !!c.banca?.van.includes(id);
    // La rota no se pone, pero se ve cuál tocaste.
    if (Object.hasOwn(c.puestas, grupo))
      return (
        c.puestas[/** @type {Lugar} */ (grupo)] === id ||
        (c.banca?.pieza.id === id && c.banca.pieza.estado === ROTA)
      );
    return /** @type {any} */ (q)[grupo] === id;
  }
  function marca() {
    if (!puesto) return;
    const { nombre, mano, lugar, cajon: c, devis, bolita, va: como } = puesto;
    suya.pinta(nombre, c);
    va.pon(como, devis, bolita);
    ojo.dice(devis.espera ? espera(devis) : ESCENARIOS[lugar].aviso);
    ojo.malla.position.y = -h - (bolita.hay ? CUELGAN : 0);
    dice.dice(c.dice);
    if (!lados) return;
    lados.trompo.cuerda(mano);
    lados.trompo.pon(c.ganadas);
    if (c.paga && c.banca) lados.pago.pon(c.banca);
    else lados.pago.quita();
    marcaCasillas();
  }
  function marcaCasillas() {
    for (const c of casillas()) {
      const [grupo, id] = c.clave.split(":");
      if (id && puesto) c.marca(esSuya(puesto, grupo, id));
    }
  }
  /** Pinta un rato las ganadas que se ven. */
  function pinta() {
    const hasta = performance.now() + RATO;
    let falta = true;
    while (falta && performance.now() < hasta)
      falta =
        !!lados &&
        (lados.pago.pinta() ||
          Object.values(lados.trompo.hileras).some((h) => h.pinta()));
    pintado = !falta;
  }
  return {
    grupo,
    solapa: /** @type {Blanco} */ ({
      de: solapa,
      caja: [-W / 2, -h, 0, W / 2, 0, 0],
    }),
    /** Lo que se toca de Tu trompo que no es una casilla.
     * @type {(clave: string) => Blanco | undefined} */
    blanco(clave) {
      const [grupo, cual] = clave.split(":");
      if (grupo !== "hilera") return suya.blanco(clave);
      const h = hileraDe(cual);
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
      for (const [lugar, h] of Object.entries(lados?.trompo.hileras ?? {})) {
        const valor = puesto?.cajon.puestas[/** @type {Lugar} */ (lugar)];
        h.asoma(valor ?? "", true);
        h.mece();
      }
    },
    lija: { de: juega, w: W - pega, h: h - pega },
    aviso: ojo.blanco,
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
    /** `x`: de -1, la reta, a 1, tu trompo.
     * @type {(x: number, dt: number, seg: number) => void} */
    avanza(x, dt, seg) {
      const tuyo = x > 0;
      if (lados) {
        const paga = !!puesto?.cajon.paga;
        lados.trompo.grupo.visible = tuyo && !paga;
        lados.pago.grupo.visible = tuyo && paga;
        lados.reta.grupo.visible = !tuyo;
      }
      suya.malla.visible = tuyo;
      juega.visible = va.grupo.visible = !tuyo;
      ojo.malla.visible = !tuyo && ojo.hay();
      dice.malla.visible = tuyo && dice.hay();
      const [desde, hasta] = APLASTA.sale;
      const k = smoothstep(rampa(Math.abs(x), desde, hasta), 0, 1);
      grupo.scale.y = mezcla(APLASTA.cajon, 1, k);
      solapa.scale.y = mezcla(APLASTA.solapa, 1, k);
      solapa.rotation.x = -SOLAPA.abre * k;
      solapa.position.z = D / 2 + mezcla(SOLAPA.z[0], SOLAPA.z[1], k);
      if (!lados) return;
      const { trompo, reta, pago: p } = lados;
      for (const c of [...trompo.casillas, ...reta.casillas, ...va.casillas])
        c.avanza(dt, seg);
      const nacio = [...Object.values(trompo.hileras), p].map((h) =>
        h.avanza(dt, seg),
      );
      if (nacio.includes(true)) marcaCasillas();
      if (hecho) pinta();
    },
  };
}
/** @typedef {ReturnType<typeof cajon>} Cajon */
