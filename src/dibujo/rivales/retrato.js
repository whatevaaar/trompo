import {
  Color,
  Scene,
  PerspectiveCamera,
  HemisphereLight,
  DirectionalLight,
  Vector4,
} from "three";
import { LUZ, SIN_TINTE, TINTAS } from "../../piezas/tintas.js";
import { crearRival } from "./busto.js";
/** @import {Ficha} from './busto.js' */
/** @import {WebGLRenderer} from 'three' */
const plano = {
  campo: 27,
  distancia: 11.4,
  alto: 1.48,
  centro: 0.84,
  luz: 2.2,
  cielo: 1.16,
};
/** @type {(gana:number|null)=>number} */
export const reaccion = (gana) => (gana === null ? 0 : gana === 1 ? 1 : 2);
/** La estampa comparte el contexto del patio y no recibe gestos.
 * @param {WebGLRenderer} render
 * @param {boolean} calma */
export function retrato(render, calma) {
  const escena = new Scene(),
    cam = new PerspectiveCamera(plano.campo, 1);
  escena.background = new Color(TINTAS.papel);
  cam.position.set(0, plano.alto, plano.distancia);
  cam.lookAt(0, plano.centro, 0);
  const sol = new DirectionalLight(SIN_TINTE, plano.luz);
  sol.position.set(-1, 1, 1);
  escena.add(sol, new HemisphereLight(SIN_TINTE, LUZ.suelo, plano.cielo));
  const vista = new Vector4(),
    corte = new Vector4();
  /** @type {ReturnType<typeof crearRival>|undefined} */
  let actor;
  let tiempo = 0;
  return {
    /** @param {Ficha|null} ficha */
    elige(ficha) {
      if (actor) {
        escena.remove(actor.raiz);
        actor.soltar();
        actor = undefined;
      }
      tiempo = 0;
      if (ficha) {
        actor = crearRival(ficha);
        escena.add(actor.raiz);
      }
    },
    /** @param {number} dt @param {number|null} gana @param {DOMRect} marco */
    pinta(dt, gana, marco) {
      if (!actor || !marco.width) return;
      if (!calma) tiempo += dt;
      actor.animar(tiempo, reaccion(gana));
      render.getViewport(vista);
      render.getScissor(corte);
      const recorta = render.getScissorTest(),
        limpia = render.autoClear;
      const y = render.domElement.clientHeight - marco.bottom;
      try {
        render.autoClear = false;
        render.setViewport(marco.left, y, marco.width, marco.height);
        render.setScissor(marco.left, y, marco.width, marco.height);
        render.setScissorTest(true);
        render.clearDepth();
        render.render(escena, cam);
      } finally {
        render.setViewport(vista);
        render.setScissor(corte);
        render.setScissorTest(recorta);
        render.autoClear = limpia;
      }
    },
  };
}
