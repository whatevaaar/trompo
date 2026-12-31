import * as T from "three";
import { armados, armar } from "../piezas/catalogo.js";
import { pinta } from "../piezas/pinta.js";
import { despinta, modelo, pintura } from "./modelo.js";

const MUESTRAS = [12, 35, 43, 73, 81, 94, 127];
const FOTO = 256,
  GRANDE = 512,
  MARGEN = 1.25,
  INCLINA = 0.66,
  PASO = 0.035;
/** @type {T.WebGLRenderer | undefined} */
let motor;
/** @param {ReturnType<typeof pinta>} mia
 * @param {ReturnType<typeof armados>[number]} mio */
export function retratos(mia, mio) {
  const lista = armados();
  const fichas = [
    { p: mia, a: mio },
    ...MUESTRAS.map((s) => ({ p: pinta(s), a: lista[s % lista.length] })),
  ];
  const escena = new T.Scene();
  const SOL = 0xffefd5,
    FUERZA = 2.3,
    BLANCO = 0xffffff,
    TIERRA = 0xffd4ae,
    AMBIENTE = 1.95,
    VARIANTES = 5;
  const luz = new T.DirectionalLight(SOL, FUERZA);
  const SITIO = [-4, 6, 8];
  luz.position.fromArray(SITIO);
  escena.add(luz, new T.HemisphereLight(BLANCO, TIERRA, AMBIENTE));
  const cam = new T.PerspectiveCamera();
  cam.position.z = 20;
  const render = (motor ??= new T.WebGLRenderer({
    alpha: true,
    antialias: true,
  }));
  /** @param {number} id */
  function prepara(id) {
    const { p, a } = fichas[id],
      f = armar(a),
      piel = pintura(p),
      m = modelo(f, piel);
    const radio = Math.max(f.alto / 2, f.radio) * MARGEN;
    cam.fov = T.MathUtils.radToDeg(2 * Math.atan(radio / cam.position.z));
    cam.updateProjectionMatrix();
    const raiz = new T.Group();
    raiz.add(m.grupo);
    escena.add(raiz);
    return {
      /** @param {HTMLCanvasElement} lienzo @param {number} giro @param {number} ladeo */
      pinta(lienzo, giro, ladeo) {
        const lado = lienzo.width;
        if (render.domElement.width !== lado) render.setSize(lado, lado, false);
        m.posa(
          {
            pos: { x: 0, y: f.cm - f.alto / 2, z: 0 },
            eje: { x: 0, y: 1, z: 0 },
            fase: Math.PI / 2 + giro,
            giro: 0,
          },
          0,
        );
        raiz.rotation.z = ladeo;
        render.render(escena, cam);
        const g = lienzo.getContext("2d");
        g?.clearRect(0, 0, lado, lado);
        g?.drawImage(render.domElement, 0, 0);
      },
      libera() {
        escena.remove(raiz);
        m.libera();
        despinta(piel);
      },
    };
  }
  return {
    grande: GRANDE,
    prepara,
    datos: fichas.map(({ p, a }, id) => ({
      nombre: p.nombre,
      piezas: Object.values(a).join(" · "),
      foto() {
        const l = document.createElement("canvas");
        l.width = l.height = FOTO;
        const vista = prepara(id);
        vista.pinta(l, 0, INCLINA + PASO * ((id % VARIANTES) - 2));
        vista.libera();
        return l;
      },
    })),
  };
}
