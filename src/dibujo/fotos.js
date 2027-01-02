// Las fotos recortadas que se pegan en la página: una pieza con la pintura y el daño
// que trae, un trompo completo o la estampa de un vecino (ADR 0034 y 0041). Las toma
// el mismo contexto de WebGL, en una esquina del lienzo de la mesa que ella tapa
// enseguida, como el retrato del rival (ADR 0027).
import * as THREE from "three";
import { armar } from "../piezas/catalogo.js";
import { LUZ, SIN_TINTE, oro, papel } from "../piezas/tintas.js";
import { mide, pieza, suelta } from "./cerillera/trofeo.js";
import { adelanta, cargaGubia, estaMal, hayGubia } from "./dano.js";
import { despinta, modelo, pinturaChica } from "./modelo.js";
import { vecinos } from "./rivales/llegada.js";
/** @import { Armado } from "../piezas/catalogo.js" */
/** @import { Ejemplar, Estados } from "../piezas/coleccion.js" */
/** @import { Pinta } from "../piezas/pinta.js" */
/** @import { Sellos } from "../piezas/sello.js" */
/** @import { G } from "./lienzo.js" */
/** @import { Vecinos } from "./rivales/llegada.js" */

// Desde qué tan arriba se toma (rad): de lado, una cabeza es pura raya.
const CAMARA = {
  campo: 24,
  sube: { punta: 0.3, cuerpo: 0.3, cabeza: 0.72, trompo: 0.22 },
  aire: { punta: 1, cuerpo: 1, cabeza: 1, trompo: 0.9 },
};
/** Las piezas de un mismo lugar, a la misma escala: así se ve cuál es ancha. Lo que se ve
 * a lo alto (cm). */
const IGUAL = { punta: 3, cuerpo: 5.6, cabeza: 2.7 };
const SOL = { fuerza: 2.6, desde: [-0.7, 1, 1], cielo: 1.1 };
/** El contorno, en partes de la foto: en chico va más grueso. */
const FILO = { pieza: 0.028, trompo: 0.02 };
/** Los pixeles que se le dan por cada uno de la página. */
const NITIDEZ = 2;
/** Lo que se les dedica por cuadro (ms). */
const RATO = 6;
/** Un cuarto de vuelta: el nombre, de frente. */
const DE_FRENTE = Math.PI / 2;

/** Un trompo completo. `vueltas`: en cuántas fotos se le da la vuelta, en cuadrícula.
 * @typedef {{ pinta: Pinta, armado: Armado, dano?: Estados, sellos?: Sellos, vueltas?: number }} Suyo */
/** `tuya`: la pinta del trompo donde va esa pieza.
 * @typedef {{ pieza: Ejemplar, tuya?: Pinta }
 *   | { trompo: Suyo }
 *   | { vecino: string, es?: "dorada" | "normal" | "falta" }} Que  `falta`: todavía no
 *   es estampa, es su puro retrato
 * @typedef {{ lienzo: HTMLCanvasElement, que: Que }} Pedido
 * @typedef {object} Posa
 * @property {THREE.Group} grupo
 * @property {keyof typeof CAMARA.sube} como
 * @property {number} filo
 * @property {number} [cabe]  lo que se ve a lo alto (cm); sin decir, lo que mida
 * @property {() => void} suelta
 * @property {(k: number) => void} [gira]  que se vea a esa parte de la vuelta
 * @property {number} [vueltas]
 */
/** @type {(e: Ejemplar, tuya?: Pinta) => Generator<void, Posa>} */
function* dePieza(e, tuya) {
  const { grupo, pasos } = pieza(e, true, tuya);
  if (pasos) yield* pasos;
  return {
    grupo,
    como: e.lugar,
    filo: FILO.pieza,
    cabe: tuya && IGUAL[e.lugar],
    suelta: () => suelta(grupo),
  };
}
/** @type {(t: Suyo) => Generator<void, Posa>} */
function* deTrompo({ pinta, armado, dano, sellos, vueltas }) {
  const piel = yield* pinturaChica(pinta);
  yield;
  const m = modelo(armar(armado), piel, sellos);
  if (estaMal(dano)) {
    m.raja(dano, true);
    // La fila es una sola: si otro va antes, también avanza.
    while (!m.tallado()) {
      adelanta(0);
      yield;
    }
  }
  const [pos, eje] = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
  ];
  const gira = (/** @type {number} */ k) =>
    m.posa({ pos, eje, fase: -DE_FRENTE - k * 2 * Math.PI, giro: 0 }, 0);
  gira(0);
  // Parado no corta el aire: esas rayas no cuentan para el encuadre.
  for (const o of m.grupo.children) if (!o.visible) o.scale.setScalar(0);
  return {
    grupo: m.grupo,
    como: "trompo",
    filo: FILO.trompo,
    gira,
    vueltas,
    suelta() {
      m.grupo.removeFromParent();
      m.libera();
      despinta(piel);
    },
  };
}

/** Lo que mide: el de la página, lo que se ve; el que no está en ella, lo que trae.
 * @type {(lienzo: HTMLCanvasElement) => { ancho: number, alto: number, nitidez: number }} */
function tamano(lienzo) {
  const si = lienzo.isConnected || !("suelto" in lienzo.dataset);
  return {
    ancho: si ? lienzo.clientWidth : lienzo.width,
    alto: si ? lienzo.clientHeight : lienzo.height,
    nitidez: si ? Math.min(NITIDEZ, devicePixelRatio) : 1,
  };
}
/** @type {(que: Que) => boolean} */
const esDanada = (que) =>
  "pieza" in que
    ? que.pieza.estado > 0
    : "trompo" in que && estaMal(que.trompo.dano);

/** @param {THREE.WebGLRenderer} render
 * @param {() => Promise<Vecinos>} [trae]  de dónde bajan los vecinos */
export function fotos(render, trae = vecinos) {
  const escena = new THREE.Scene();
  const sol = new THREE.DirectionalLight(SIN_TINTE, SOL.fuerza);
  sol.position.fromArray(SOL.desde);
  escena.add(sol, new THREE.HemisphereLight(SIN_TINTE, LUZ.suelo, SOL.cielo));
  const cam = new THREE.PerspectiveCamera(CAMARA.campo);
  const [vista, corte] = [new THREE.Vector4(), new THREE.Vector4()];
  /** El de los vecinos, en cuanto bajan, y quién es quién.
   * @type {{ dibujo: ReturnType<Vecinos["retrato"]>, conocido: Vecinos["conocido"] } | null} */
  let caras = null;
  /** Las de los vecinos que los esperan. @type {Pedido[]} */
  let esperan = [];
  /** @type {(p: Pedido) => Promise<void>} */
  async function espera(p) {
    esperan.push(p);
    if (esperan.length > 1) return;
    const { conocido, retrato } = await trae();
    caras = { conocido, dibujo: retrato(render) };
    faltan = [...esperan, ...faltan];
    esperan = [];
  }
  /** A quién avisarle que ya salió. @type {WeakMap<HTMLCanvasElement, () => void>} */
  const avisan = new WeakMap();
  /** @type {Pedido[]} */
  let faltan = [];
  /** No se pudieron bajar: la próxima vez que se pidan, se intenta otra vez. */
  function noLlegaron() {
    for (const { lienzo } of esperan) delete lienzo.dataset.foto;
    esperan = [];
  }
  /** Las de una hoja que se quitó antes de su foto: se toman si regresa.
   * @type {Pedido[]} */
  let escondidas = [];
  function regresan() {
    const ya = escondidas.filter((p) => tamano(p.lienzo).ancho);
    faltan.push(...ya);
    escondidas = escondidas.filter(
      (p) => p.lienzo.isConnected && !ya.includes(p),
    );
  }
  /** La que se está pintando.
   * @type {{ pedido: Pedido, pasos: Generator<void, Posa> } | null} */
  let va = null;

  /** @type {(p: Posa) => void} */
  function posa({ grupo, como, filo, cabe }) {
    grupo.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const grueso = o.material.uniforms?.grueso;
      if (grueso) grueso.value = filo;
    });
    const { centro, tam } = mide(grupo);
    const { campo } = CAMARA;
    const [sube, aire] = [CAMARA.sube[como], CAMARA.aire[como]];
    const medio = Math.tan((campo * Math.PI) / 360);
    const suyo = Math.max(
      tam.y * Math.cos(sube) + tam.z * Math.sin(sube),
      tam.x / cam.aspect,
    );
    const alto = cabe ? cabe / Math.min(1, cam.aspect) : suyo * aire;
    const largo = alto / 2 / medio + tam.z / 2;
    cam.position.set(
      centro.x,
      centro.y + largo * Math.sin(sube),
      centro.z + largo * Math.cos(sube),
    );
    cam.lookAt(centro);
  }
  /** Le da a ese lienzo su tamaño. → con qué pintar; nada, si ya no se ve.
   * @type {(lienzo: HTMLCanvasElement) => G | null} */
  function abre(lienzo) {
    const { domElement: mesa } = render;
    const { ancho, alto, nitidez } = tamano(lienzo);
    const w = Math.min(mesa.width, Math.round(ancho * nitidez));
    const h = Math.min(mesa.height, Math.round(alto * nitidez));
    if (!w || !h) return null;
    [lienzo.width, lienzo.height] = [w, h];
    return lienzo.getContext("2d");
  }
  /** @type {(lienzo: HTMLCanvasElement, p: Posa) => void} */
  function toma(lienzo, p) {
    const g = abre(lienzo);
    if (!g) return;
    const { width: w, height: h } = lienzo;
    const { domElement: mesa } = render;
    const { vueltas = 1, gira } = p;
    const columnas = Math.ceil(Math.sqrt(vueltas));
    if (vueltas > 1) {
      lienzo.width = w * columnas;
      lienzo.height = h * Math.ceil(vueltas / columnas);
    }
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    escena.add(p.grupo);
    posa(p);
    const px = render.getPixelRatio();
    const claro = render.getClearAlpha();
    render.getViewport(vista);
    render.getScissor(corte);
    const recorta = render.getScissorTest();
    try {
      render.setViewport(0, 0, w / px, h / px);
      render.setScissor(0, 0, w / px, h / px);
      render.setScissorTest(true);
      render.setClearAlpha(0);
      for (let i = 0; i < vueltas; i++) {
        if (i) gira?.(i / vueltas);
        render.render(escena, cam);
        const [x, y] = [(i % columnas) * w, Math.floor(i / columnas) * h];
        g.drawImage(mesa, 0, mesa.height - h, w, h, x, y, w, h);
      }
    } finally {
      render.setClearAlpha(claro);
      render.setViewport(vista);
      render.setScissor(corte);
      render.setScissorTest(recorta);
    }
    lienzo.dataset.lista = "";
    avisan.get(lienzo)?.();
  }
  /** La estampa de un vecino, o su puro retrato si todavía no te la da.
   * @type {(lienzo: HTMLCanvasElement, quien: string, es?: string) => void} */
  function retrata(lienzo, quien, es) {
    const g = abre(lienzo);
    const ficha = caras?.conocido(quien);
    if (!g || !ficha || !caras) return;
    const { dibujo } = caras;
    dibujo.elige(ficha);
    dibujo.pinta(g, {
      t: 0,
      cual: "reposo",
      k: 1,
      nitidez: tamano(lienzo).nitidez,
      hoja: es === "dorada" ? oro.base : papel.base,
      sola: es === "falta",
    });
    dibujo.elige(null);
    lienzo.dataset.lista = "";
    avisan.get(lienzo)?.();
  }
  /** Un paso de la que sigue. */
  function toca() {
    if (!va) {
      const [pedido, ...resto] = faltan;
      if (!pedido) return;
      faltan = resto;
      const { lienzo, que } = pedido;
      if (!tamano(lienzo).ancho) return void escondidas.push(pedido);
      if ("vecino" in que && !caras)
        return void espera(pedido).catch(noLlegaron);
      if ("vecino" in que) return retrata(lienzo, que.vecino, que.es);
      const pasos =
        "pieza" in que ? dePieza(que.pieza, que.tuya) : deTrompo(que.trompo);
      va = { pedido, pasos };
    }
    const { value, done } = va.pasos.next();
    if (!done) return;
    // Si en lo que salía ya pidieron otra, esta no va.
    const { lienzo, que } = va.pedido;
    if (lienzo.dataset.foto === JSON.stringify(que)) {
      if (tamano(lienzo).ancho) toma(lienzo, value);
      else escondidas.push(va.pedido);
    }
    value.suelta();
    va = null;
  }
  /** Un paso. → si queda algo. Cada uno acaba la que va o saca otra de la fila: la de
   * un lienzo escondido y la que espera a los vecinos salen de ella. */
  function paso() {
    toca();
    return !!va || faltan.length > 0;
  }
  return {
    /** Lo mismo que ya trae ese lienzo no se toma otra vez. `lista`: ya salió. @type {(lienzo: HTMLCanvasElement, que: Que, lista?: () => void) => void} */
    pide(lienzo, que, lista) {
      if (lista) avisan.set(lienzo, lista);
      const clave = JSON.stringify(que);
      if (lienzo.dataset.foto === clave) return;
      lienzo.dataset.foto = clave;
      delete lienzo.dataset.lista;
      escondidas = escondidas.filter((p) => p.lienzo !== lienzo);
      const encola = () =>
        (faltan = [
          ...faltan.filter((p) => p.lienzo !== lienzo),
          { lienzo, que },
        ]);
      if (!esDanada(que) || hayGubia()) return void encola();
      // Sin con qué tallar saldría sana, y así se quedaría.
      faltan = faltan.filter((p) => p.lienzo !== lienzo);
      void cargaGubia().then(() => {
        if (lienzo.dataset.foto === clave) encola();
      });
    },
    /** Un rato de las que siguen, antes de dibujar la mesa. */
    avanza() {
      regresan();
      const hasta = performance.now() + RATO;
      let queda = true;
      while (queda && performance.now() < hasta) queda = paso();
    },
  };
}
