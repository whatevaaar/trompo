// La escena en Three.js: junta el patio, la tarde, la cámara y los efectos.
import * as THREE from "three";
import { alturaPiso, PISO } from "../fisica/mundo.js";
import { calidad } from "./calidad.js";
import { TITULAR } from "./barda.js";
import { camara } from "./camara.js";
import { efectos } from "./efectos.js";
import { encuadra, puntas } from "./encuadre.js";
import { ACABADOS } from "./escenarios.js";
import { marcas } from "./marcas.js";
import { retrato } from "./rivales/retrato.js";
import { remate } from "./remate.js";
import { sitio } from "./sitio.js";
import { tarde } from "./tarde.js";
import { EN, tesoros } from "./tesoros.js";
import { late, ponPunto } from "./tinta.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Sitio } from "./sitio.js" */
/** @import { Marcas } from "./marcas.js" */
/** @import { Remate } from "./remate.js" */
/** @import { Tesoros } from "./tesoros.js" */

/**
 * @typedef {object} Escena
 * @property {ReturnType<typeof retrato>} retrato
 * @property {THREE.Scene} escena
 * @property {(tapa: { abajo: number, lado: number }) => void} mide  ajusta a la
 *   ventana; `tapa`, lo que cubre el menú (px)
 * @property {(portada: boolean) => void} modo
 * @property {Pick<Sitio, "cambia" | "listo" | "cual">} lugar  dónde se juega
 * @property {(dt: number, seg: number) => void} pinta
 * @property {(x: number, y: number) => { x: number, z: number }} enPiso  qué
 *   punto del círculo está en ese pixel
 * @property {(x: number, y: number) => { de: Vec, hacia: Vec }} linea  del ojo
 *   a ese pixel
 * @property {(desde: Vec, dx: number, dy: number) => { x: number, z: number }} rumbo
 *   hacia dónde del piso va un trazo del dedo (px), visto desde ese punto
 * @property {(donde: Vec, fuerza: number) => void} golpe
 * @property {(donde: Vec) => void} arranca  la tierra que levanta quien se avienta
 * @property {(lado: number, p: Vec | null) => void} rastro  la punta en el piso
 * @property {(cual: "rebota" | "pica", donde: Vec) => void} jugada
 * @property {Marcas["meta"]} meta
 * @property {Marcas["cae"]} cae
 * @property {Marcas["planta"]} planta
 * @property {Tesoros & { asoma: (x: number, y: number) => void }} caja  abrirla
 *   lleva la cámara a ella, y cerrarla la regresa a la portada
 * @property {(o: THREE.Object3D, desde?: number) => object} encuadre  en la
 *   portada, por dónde va el vaivén y dónde quedan (px) el letrero y `o`, de
 *   la altura `desde` para abajo
 * @property {() => void} limpia
 * @property {(p: Vec[]) => void} sigue  acerca la cámara a estos puntos
 * @property {(p: Vec) => void} mira  de cerca, al que se cae
 * @property {Pick<Remate, "prepara" | "sale">} remate  la caja que cae al acabar
 */

const DPR = 2;
// Vueltas para dar con el hoyito, que no es plano.
const BUSCA = 4;
// Cuánto se avanza en la pantalla para saber el rumbo de un trazo (px).
const PASO = 20;
// Qué tan de cerca se mira al que se cae (medio ancho, cm) y qué tan rápido va.
const CAE = { ancho: 9.5, ritmo: 5 };
const ARRIBA = new THREE.Vector3(0, 1, 0);
// De qué parte del viaje a la caja en adelante la alumbra a ella.
const MUDA = 0.3;

/** @type {(canvas: HTMLCanvasElement, donde: Escenario) => Escena} */
export function creaEscena(canvas, donde) {
  const render = new THREE.WebGLRenderer({ canvas, antialias: true });
  const escena = new THREE.Scene();
  const luz = tarde(render, escena);
  const deja = efectos(escena);
  const lugar = sitio(
    donde,
    {
      sube: (t) => render.initTexture(t),
      prepara: (o) => render.compileAsync(o, mira.cam, escena),
    },
    (id) => deja.raya(ACABADOS[id].surco),
  );
  const { portada, mesa } = lugar;
  const marca = marcas(escena);
  escena.add(lugar.suelo, portada, mesa);
  const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mira = camara(calma);
  const cierre = remate(calma, {
    aterriza: deja.aterriza,
    enfoca: mira.enfoca,
    acostado: mira.acostado,
    prepara: (o) => void render.compileAsync(o, mira.cam, escena),
  });
  escena.add(cierre.grupo);
  /** Dibuja algo donde nadie lo ve, para que sus programas ya estén listos: si
   * se compilan al abrir la caja, la congelan. Va sin la portada, porque el de
   * la sombra depende de quién se dibuja primero.
   * @type {(que: THREE.Object3D) => void} */
  function ensaya(que) {
    /** @type {THREE.Object3D[]} */
    const ocultas = [];
    que.traverse((o) => {
      o.frustumCulled = false;
      if (!o.visible) ocultas.push(o);
      o.visible = true;
    });
    const estaba = portada.visible;
    portada.visible = false;
    render.render(escena, mira.cam);
    portada.visible = estaba;
    for (const o of ocultas) o.visible = false;
    que.traverse((o) => (o.frustumCulled = true));
  }
  const caja = tesoros(escena, mira.cam, calma, (que) => {
    if (que instanceof THREE.Object3D) ensaya(que);
    else render.initTexture(que);
  });
  /** Qué alumbra la tarde ahora. */
  let alumbra = "";
  /** La luz se muda a medio viaje.
   * @type {(portada: boolean) => void} */
  function ilumina(portada) {
    const cual = !portada ? "mesa" : mira.llego() > MUDA ? "caja" : "portada";
    if (cual === alumbra) return;
    alumbra = cual;
    const { alcance } = ACABADOS[lugar.cual()];
    if (cual === "mesa") luz.modo(cual, undefined, alcance);
    else luz.modo(cual, cual === "caja" ? EN : undefined);
  }

  const rayo = new THREE.Raycaster();
  const plano = new THREE.Plane();
  const toca = new THREE.Vector3();
  /** @type {Escena["linea"]} */
  function linea(x, y) {
    const { clientWidth: w, clientHeight: h } = canvas;
    const en = new THREE.Vector2((2 * x) / w - 1, 1 - (2 * y) / h);
    rayo.setFromCamera(en, mira.cam);
    return { de: rayo.ray.origin, hacia: rayo.ray.direction };
  }
  let parte = 1;
  function resuelve() {
    const dpr = parte * Math.min(DPR, devicePixelRatio);
    render.setPixelRatio(dpr);
    render.setSize(canvas.clientWidth, canvas.clientHeight, false);
    ponPunto(dpr);
  }
  const reloj = calidad((nivel) => {
    parte = nivel.dpr;
    resuelve();
    luz.sombra(nivel.sombra);
  });

  return {
    escena,
    retrato: retrato(render, calma),
    lugar,
    golpe: deja.golpe,
    arranca: deja.arranca,
    rastro: deja.rastro,
    jugada: deja.jugada,
    meta: marca.meta,
    cae: marca.cae,
    planta: marca.planta,
    limpia() {
      deja.limpia();
      marca.limpia();
      cierre.quita();
    },
    // Con menos movimiento, la cámara se queda donde estaba.
    mira(p) {
      if (!calma) mira.enfoca(p, CAE.ancho, CAE.ritmo);
    },
    remate: cierre,
    sigue: mira.sigue,
    mide(tapa) {
      resuelve();
      mira.mide(canvas.clientWidth, canvas.clientHeight, tapa);
      mira.ponCaja(caja.mirada(canvas.clientWidth / canvas.clientHeight));
    },
    caja: {
      ...caja,
      asoma: mira.asoma,
      abre(suyo, orden) {
        mira.haciaCaja(true);
        reloj.olvida();
        return caja.abre(suyo, orden);
      },
      cierra() {
        mira.haciaCaja(false);
        caja.cierra();
      },
    },
    modo(si) {
      portada.visible = si;
      mesa.visible = !si;
      ilumina(si);
      reloj.olvida();
      mira.modo(si);
    },
    pinta(dt, seg) {
      reloj.cuadro(performance.now());
      // Con menos movimiento, la tinta no tiembla y el aire se queda quieto.
      const t = calma ? 0 : seg;
      late(t);
      luz.mece(t);
      deja.avanza(dt);
      mira.avanza(dt, t);
      if (portada.visible) ilumina(true);
      mira.cam.updateMatrixWorld();
      // Pintar la caja es una carga, no lentitud del aparato.
      if (caja.avanza(dt, mira.llego())) reloj.olvida();
      if (lugar.avanza()) reloj.olvida();
      marca.avanza(dt, t);
      cierre.avanza(dt, t);
      render.render(escena, mira.cam);
    },
    linea,
    encuadre(o, desde) {
      const { clientWidth: w, clientHeight: h } = canvas;
      const [a, b] = TITULAR;
      // Las cuatro esquinas: de lado, dos no bastan.
      const titular = [a, b, { ...a, y: b.y }, { ...b, y: a.y }];
      return {
        vaiven: mira.vaiven(),
        letrero: encuadra(titular, mira.cam, w, h),
        cosa: encuadra(puntas(o), mira.cam, w, h, desde),
      };
    },
    enPiso(x, y) {
      linea(x, y);
      toca.set(0, 0, 0);
      for (let i = 0; i < BUSCA; i++) {
        // Fuera del círculo el piso sube mucho: se busca a la altura del borde.
        const q = Math.min(PISO.circulo, Math.hypot(toca.x, toca.z));
        plano.set(ARRIBA, -alturaPiso(q, 0));
        rayo.ray.intersectPlane(plano, toca);
      }
      const k = Math.min(1, PISO.circulo / (Math.hypot(toca.x, toca.z) || 1));
      return { x: toca.x * k, z: toca.z * k };
    },
    rumbo(desde, dx, dy) {
      // Solo importa la dirección: con un paso corto basta y nunca pasa del
      // horizonte.
      const { clientWidth: w, clientHeight: h } = canvas;
      const paso = PASO / Math.hypot(dx, dy);
      plano.set(ARRIBA, -desde.y);
      const p = new THREE.Vector3(desde.x, desde.y, desde.z).project(mira.cam);
      const en = new THREE.Vector2(
        p.x + (2 * dx * paso) / w,
        p.y - (2 * dy * paso) / h,
      );
      rayo.setFromCamera(en, mira.cam);
      rayo.ray.intersectPlane(plano, toca);
      return { x: toca.x - desde.x, z: toca.z - desde.z };
    },
  };
}
