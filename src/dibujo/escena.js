// La escena en Three.js: junta el lugar, el menú, la tarde, la cámara y los
// efectos.
import * as THREE from "three";
import { entre, mezcla } from "../base/num.js";
import { alturaPiso, relieveDe } from "../fisica/relieve.js";
import { calidad } from "./calidad.js";
import { camara } from "./camara.js";
import { cerillera } from "./cerillera/cerillera.js";
import { TITULAR } from "./cerillera/cielo.js";
import { efectos } from "./efectos.js";
import { encuadra, puntas } from "./encuadre.js";
import { ACABADOS } from "./escenarios.js";
import { fotos } from "./fotos.js";
import { marcas } from "./marcas.js";
import { careo } from "./rivales/llegada.js";
import { remate } from "./remate.js";
import { sitio, texturas } from "./sitio.js";
import { tarde } from "./tarde.js";
import { tesoros } from "./tesoros.js";
import { late, ponPunto } from "./tinta.js";
import { tuyo } from "./tuyo.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Cerillera, Puesto } from "./cerillera/cerillera.js" */
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Sitio } from "./sitio.js" */
/** @import { Marcas } from "./marcas.js" */
/** @import { Remate } from "./remate.js" */
/** @import { Tesoros } from "./tesoros.js" */

/**
 * @typedef {object} Escena
 * @property {ReturnType<typeof careo>} careo  el rival, en persona
 * @property {THREE.Scene} escena
 * @property {() => void} mide  ajusta a la ventana
 * @property {(menu: boolean) => void} modo
 * @property {() => Promise<unknown>} prepara  compila lo que se va a ver, sin
 *   trabar la página
 * @property {(tapa: Tapa, ya?: boolean) => void} libre  lo que la página tapa: lo
 *   demás se encuadra en lo que queda
 * @property {(si: boolean) => void} tapa  la página cubre todo: no se dibuja
 * @property {Omit<Cerillera, "marco" | "avanza" | "mide" | "arma" | "cajon" | "lejos" | "trae" | "hayCajon"> & { marco: (clave: string) => { x: number, y: number, w: number, h: number } | null }} menu
 *   `marco`: dónde se ve algo de lo que se toca (px)
 * @property {Pick<Sitio, "cambia" | "listo" | "cual">} lugar  dónde se juega
 * @property {(dt: number, seg: number) => void} pinta
 * @property {(x: number, y: number) => { x: number, z: number, fuera: boolean }} enPiso
 *   qué punto del círculo está en ese pixel; `fuera`, si ahí ya no hay piso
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
 *   lleva la cámara a ella, y cerrarla la regresa al menú
 * @property {(o: THREE.Object3D) => object} encuadre  en el menú, dónde quedan
 *   (px) el letrero y `o`
 * @property {() => void} limpia
 * @property {(p: Vec[], varios?: boolean) => void} sigue  acerca la cámara a estos puntos
 * @property {ReturnType<typeof tuyo>["pon"]} tuyo  cuál es el tuyo, cuando hay tres
 * @property {(p: Vec, alVacio?: boolean) => void} mira  de cerca, al que se cae
 * @property {(p: Vec) => void} asoma  avisa que alguien anda en el filo
 * @property {(p: Vec) => void} azota  el que se cayó pegó hasta abajo
 * @property {Pick<Remate, "prepara" | "sale" | "donde">} remate  la caja que cae al
 *   acabar
 * @property {ReturnType<typeof fotos>["pide"]} foto  de una pieza, un trompo o un
 *   vecino, en ese lienzo
 *
 * @typedef {{ arriba: number, abajo: number, derecha: number }} Tapa  en px
 */

const DPR = 2;
// En el menú hay letra chica: ahí no baja de esto, vaya como vaya el aparato.
const DPR_MENU = 1.5;
// Vueltas para dar con el hoyito, que no es plano.
const BUSCA = 4;
// Cuánto se avanza en la pantalla para saber el rumbo de un trazo (px).
const PASO = 20;
// Qué tan de cerca se mira al que se cae (medio ancho, cm) y qué tan rápido va.
const CAE = { ancho: 9.5, ritmo: 5 };
// Al que se va al vacío se le mira desde la orilla: medio ancho, qué tan rápido,
// qué parte de su distancia, hasta dónde baja la vista (cm) y cuánto más se
// levanta la cámara (rad), si se fue por delante o por atrás.
const VACIO = { ancho: 17, ritmo: 4, entra: 0.9, baja: -12, sube: [0.5, 0.75] };
const ARRIBA = new THREE.Vector3(0, 1, 0);
// De qué parte del viaje a la caja en adelante la alumbra a ella.
const MUDA = 0.3;
// Lo que alumbra el menú: hacia dónde y hasta dónde hay sombra (cm). La caja de
// Tesoros es chica: con poco basta.
const LUZ = {
  menu: { z: 4, alcance: 24, lado: 4 },
  caja: 8,
};
// Lo que se arma de la caja de cerillos por cuadro, ya con el menú a la vista (ms).
const RATO = 5;

/** @type {(canvas: HTMLCanvasElement, puesto: Puesto) => Escena} */
export function creaEscena(canvas, puesto) {
  // Con `alpha`, las fotos se recortan sin fondo (`fotos.js`).
  const como = { canvas, antialias: true, alpha: true };
  const render = new THREE.WebGLRenderer(como);
  const escena = new THREE.Scene();
  const luz = tarde(render, escena);
  const piso = () => relieveDe(lugar.cual());
  const deja = efectos(escena, piso);
  const lugar = sitio(
    puesto.lugar,
    {
      sube: (t) => render.initTexture(t),
      prepara: (o) => render.compileAsync(o, mira.cam, escena),
    },
    (id) => deja.raya(ACABADOS[id].surco),
  );
  const { portada, mesa } = lugar;
  const marca = marcas(escena, piso);
  escena.add(lugar.suelo, mesa);
  const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mira = camara(calma);
  const enRuedo = {
    aterriza: deja.aterriza,
    enfoca: mira.enfoca,
    acostado: mira.acostado,
    aspecto: mira.aspecto,
    piso,
    /** @type {(o: THREE.Object3D) => void} */
    prepara: (o) => void render.compileAsync(o, mira.cam, escena),
  };
  const cierre = remate(calma, enRuedo);
  const sena = tuyo(escena, calma);
  const foto = fotos(render);
  escena.add(cierre.grupo);
  /** Dibuja algo donde nadie lo ve, para que sus programas ya estén listos: si
   * se compilan al abrir la caja, la congelan. Va sin el menú, porque el de la
   * sombra depende de quién se dibuja primero; si es parte de él, con todo.
   * @type {(que: THREE.Object3D) => void} */
  function ensaya(que) {
    /** @type {THREE.Object3D[]} */
    const ocultas = [];
    /** @type {THREE.Object3D[]} */
    const recortadas = [];
    que.traverse((o) => {
      if (o.frustumCulled) recortadas.push(o);
      o.frustumCulled = false;
      if (!o.visible) ocultas.push(o);
      o.visible = true;
    });
    let suyo = false;
    que.traverseAncestors((o) => {
      suyo ||= o === menu.grupo;
    });
    const estaba = menu.grupo.visible;
    menu.grupo.visible = suyo;
    render.render(escena, mira.cam);
    menu.grupo.visible = estaba;
    for (const o of ocultas) o.visible = false;
    for (const o of recortadas) o.frustumCulled = true;
  }
  const caja = tesoros(escena, mira.cam, calma, (que) => {
    if (que instanceof THREE.Object3D) ensaya(que);
    else render.initTexture(que);
  });
  const menu = cerillera(puesto, caja.grupo, calma);
  menu.grupo.add(portada);
  escena.add(menu.grupo);
  const fondo = escena.background;
  /** Qué alumbra la tarde ahora. */
  let alumbra = "";
  /** La luz se muda a medio viaje.
   * @type {(enMenu: boolean) => void} */
  function ilumina(enMenu) {
    const cual = !enMenu ? "mesa" : mira.llego() > MUDA ? "caja" : "portada";
    const donde = `${cual} ${menu.acostado()}`;
    if (donde === alumbra) return;
    alumbra = donde;
    const { alcance } = ACABADOS[lugar.cual()];
    const { z, lado, alcance: cerca } = LUZ.menu;
    if (cual === "mesa") luz.modo(cual, undefined, alcance);
    else if (cual === "caja") luz.modo(cual, caja.grupo.position, LUZ.caja);
    else luz.modo(cual, { x: menu.acostado() ? lado : 0, z }, cerca);
  }

  /** Arma el cajón y lo sube a la tarjeta de video, para que abrirlo no trabe. */
  function* cajon() {
    while (menu.arma()) yield;
    for (const t of texturas([menu.cajon])) {
      yield;
      render.initTexture(t);
    }
    yield;
    void render.compileAsync(menu.cajon, mira.cam, escena);
    yield;
    // Lo que sale de golpe a media pelea: la diana de una picada, las estacas, los
    // gritos. Si se sube ahí, traba el cuadro en que más importa verlo.
    for (const t of [...marca.mapas, ...deja.prepara()]) {
      yield;
      render.initTexture(t);
    }
    yield;
    ensaya(marca.grupo);
  }
  const obra = cajon();
  let [listo, visto] = [false, false];
  /** Un rato de eso. → si falta. */
  function avanzaCajon() {
    // El primer cuadro sale solo: es el que se está esperando.
    const hasta = visto ? performance.now() + RATO : 0;
    if (!visto) void menu.trae().catch(() => {});
    visto = true;
    // Mientras baja, que lo demás no lo espere.
    if (!menu.hayCajon()) return false;
    while (!listo && performance.now() < hasta) listo = !!obra.next().done;
    return !listo;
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
  let tapada = { arriba: 0, abajo: 0, derecha: 0 };
  let cubierta = false;
  function resuelve() {
    const suya = Math.min(DPR, devicePixelRatio);
    const menos = menu.grupo.visible ? Math.min(DPR_MENU, suya) : 0;
    const dpr = Math.max(menos, parte * suya);
    render.setPixelRatio(dpr);
    render.setSize(canvas.clientWidth, canvas.clientHeight, false);
    ponPunto(dpr);
  }
  const reloj = calidad((nivel) => {
    parte = nivel.dpr;
    resuelve();
    luz.sombra(nivel.sombra);
  });

  /** @type {Escena["libre"]} */
  function libre(tapa, ya) {
    tapada = tapa;
    const { clientWidth: w, clientHeight: h } = canvas;
    const { arriba, abajo, derecha } = tapa;
    mira.libre(tapa, ya);
    const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(canvas);
    menu.mide(
      w / h,
      (w - derecha) / (h - arriba - abajo),
      [scrollPaddingTop, scrollPaddingBottom].map(
        (px) => (Number.parseFloat(px) || 0) / h,
      ),
    );
    portada.visible = menu.acostado();
  }

  return {
    escena,
    careo: careo(render, calma),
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
    mira(p, alVacio) {
      if (calma) return;
      if (!alVacio) return mira.enfoca(p, CAE.ancho, CAE.ritmo);
      // Se asoma por la orilla sin bajar con él: mientras más atrás se fue, más
      // desde arriba, para que la losa no lo tape.
      const { ancho, ritmo, entra, baja, sube } = VACIO;
      const lejos = Math.hypot(p.x, p.z) || 1;
      const k = entre((1 - p.z / lejos) / 2, 0, 1);
      const [x, z] = [p.x * entra, p.z * entra];
      const y = Math.max(p.y, baja);
      mira.enfoca({ x, y, z }, ancho, ritmo, mezcla(sube[0], sube[1], k));
    },
    asoma: deja.asoma,
    azota: deja.azota,
    remate: cierre,
    foto: foto.pide,
    sigue: mira.sigue,
    tuyo: sena.pon,
    mide() {
      const { clientWidth: w, clientHeight: h } = canvas;
      resuelve();
      mira.mide(w, h);
      mira.ponCaja(caja.mirada(w / h));
      libre(tapada, true);
    },
    libre,
    tapa(si) {
      cubierta = si;
    },
    menu: {
      ...menu,
      marco: (clave) =>
        menu.marco(clave, mira.cam, canvas.clientWidth, canvas.clientHeight),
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
    prepara: () =>
      Promise.all(
        [menu.grupo, lugar.suelo].map((o) =>
          render.compileAsync(o, mira.cam, escena),
        ),
      ),
    modo(si) {
      menu.grupo.visible = si;
      mesa.visible = !si;
      if (parte < 1) resuelve();
      escena.background = si ? menu.lejos : fondo;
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
      if (menu.grupo.visible) {
        mira.ponMenu(menu.avanza(dt, seg, mira.llego()));
        ilumina(true);
      }
      mira.avanza(dt);
      mira.cam.updateMatrixWorld();
      // Una carga a la vez: el cajón, que se abre con un toque; la mesa, y lo
      // de Tesoros. Es carga, no lentitud del aparato.
      const falta = avanzaCajon() || lugar.avanza();
      if (caja.avanza(dt, mira.llego(), falta) || falta) reloj.olvida();
      marca.avanza(dt, t);
      cierre.avanza(dt, t);
      foto.avanza();
      if (!cubierta) render.render(escena, mira.cam);
    },
    linea,
    encuadre(o) {
      const { clientWidth: w, clientHeight: h } = canvas;
      const { x, y, en } = TITULAR;
      const alto = menu.letrero();
      const titular = [-x, x].flatMap((a) =>
        [-y, y].map((b) => ({ x: a, y: alto + b, z: en[2] })),
      );
      return {
        letrero: encuadra(titular, mira.cam, w, h),
        cosa: encuadra(puntas(o), mira.cam, w, h),
      };
    },
    enPiso(x, y) {
      linea(x, y);
      const rel = piso();
      toca.set(0, 0, 0);
      for (let i = 0; i < BUSCA; i++) {
        // Fuera del círculo el piso sube mucho: se busca a la altura del borde.
        const q = Math.hypot(toca.x, toca.z) || 1;
        const k = Math.min(1, rel.circulo / q);
        plano.set(ARRIBA, -alturaPiso(toca.x * k, toca.z * k, rel));
        rayo.ray.intersectPlane(plano, toca);
      }
      const q = Math.hypot(toca.x, toca.z) || 1;
      const k = Math.min(1, rel.circulo / q);
      const fuera = !!rel.filo && q > rel.filo.radio;
      return { x: toca.x * k, z: toca.z * k, fuera };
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
