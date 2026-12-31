// El cajón de la caja de cerillos: el forro, la solapa del frente y lo que trae
// de cada lado. Bajo la funda va aplastado, y se levanta al salir: así nada la
// atraviesa.
import * as THREE from "three";
import { OFICIOS } from "../../piezas/tintas.js";
import { mezcla, rampa } from "../../base/num.js";
import { cara, CARTON, cosa, en, escribe, traza } from "./cosas.js";
import { lija } from "./fosforo.js";
import { tuTrompo } from "./piezas.js";
import { advertencia, laReta } from "./reta.js";
/** @import { Blanco, Casilla } from "./casilla.js" */
/** @import { Dibuja } from "./cosas.js" */
/** @import { Puesto } from "./cerillera.js" */

const { fondo, texto, mio } = OFICIOS;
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
const APLASTA = { cajon: 0.42, solapa: 0.5, sale: [0.5, 0.92] };
const PLACA = {
  marcos: [
    { orilla: 0.1, w: 0.28, color: texto },
    { orilla: 0.42, w: 0.1, color: fondo },
  ],
  letra: { x: 0.5, y: 0.52, px: 0.5, ancho: 4 },
  lapiz: { x: 1.6, gira: -0.8, k: [1, 1.2], w: 0.13 },
};
/** Con lápiz: ese nombre se puede cambiar. @type {(nombre: string) => Dibuja} */
const placa = (nombre) => (g, w, h) => {
  g.fillStyle = mio;
  g.fillRect(0, 0, w, h);
  for (const { orilla, w: grueso, color } of PLACA.marcos) {
    g.strokeStyle = color;
    g.lineWidth = grueso;
    g.strokeRect(orilla, orilla, w - 2 * orilla, h - 2 * orilla);
  }
  const { letra, lapiz } = PLACA;
  escribe(g, nombre, w / 2 - letra.x, h * letra.y, {
    px: h * letra.px,
    ancho: w - letra.ancho,
    color: fondo,
    letra: "rotulo",
  });
  en(g, w - lapiz.x, h / 2, lapiz.k[0], lapiz.k[1], () => {
    g.rotate(lapiz.gira);
    traza(g, [
      ["M-.95 0L-.5 -.24H.85V.24H-.5Z", CARTON.crudo, texto, lapiz.w],
      ["M-.95 0L-.5 -.24V.24Z", fondo, texto, lapiz.w],
    ]);
  });
};
/** @typedef {{ grupo: THREE.Group, casillas: Casilla[] }} Lado */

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
  const nombre = cara(W - pega, h - pega, null, plana);
  const juega = cara(W - pega, h - pega, lija("¡Éntrale!"), plana).malla;
  for (const m of [nombre.malla, juega]) {
    m.position.set(0, -h / 2, pega / 2);
    solapa.add(m);
  }
  const ojo = advertencia();
  ojo.malla.position.set(0, -h, pega);
  solapa.add(ojo.malla);
  grupo.add(solapa);

  /** @type {{ trompo: Lado & { cuerda: (mano: string) => void }, reta: Lado } | null} */
  let lados = null;
  /** @type {Puesto | null} */
  let puesto = null;
  let escrito = "";

  function* arma() {
    const trompo = yield* tuTrompo(R, calma);
    yield;
    const reta = yield* laReta(R, calma);
    for (const { grupo: g } of [trompo, reta]) {
      g.position.y = CAJON.piso - R;
      grupo.add(g);
    }
    lados = { trompo, reta };
    marca();
    // Una cosa por paso: repintar todas las escogidas a la vez se nota.
    yield;
  }
  const obra = arma();
  let hecho = false;
  const casillas = () =>
    lados ? [...lados.trompo.casillas, ...lados.reta.casillas] : [];
  function marca() {
    if (!puesto) return;
    if (escrito !== puesto.nombre) nombre.pinta(placa(puesto.nombre));
    escrito = puesto.nombre;
    lados?.trompo.cuerda(puesto.mano);
    ojo.dice(puesto.lugar);
    for (const c of casillas()) {
      const [grupo, id] = c.clave.split(":");
      if (id) c.marca(/** @type {any} */ (puesto)[grupo] === id);
    }
  }
  return {
    grupo,
    solapa: /** @type {Blanco} */ ({
      de: solapa,
      caja: [-W / 2, -h, 0, W / 2, 0, 0],
    }),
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
        lados.trompo.grupo.visible = tuyo;
        lados.reta.grupo.visible = !tuyo;
      }
      nombre.malla.visible = tuyo;
      juega.visible = !tuyo;
      ojo.malla.visible = !tuyo && ojo.hay();
      const [desde, hasta] = APLASTA.sale;
      const k = smoothstep(rampa(Math.abs(x), desde, hasta), 0, 1);
      grupo.scale.y = mezcla(APLASTA.cajon, 1, k);
      solapa.scale.y = mezcla(APLASTA.solapa, 1, k);
      solapa.rotation.x = -SOLAPA.abre * k;
      solapa.position.z = D / 2 + mezcla(SOLAPA.z[0], SOLAPA.z[1], k);
      for (const c of casillas()) c.avanza(dt, seg);
    },
  };
}
/** @typedef {ReturnType<typeof cajon>} Cajon */
