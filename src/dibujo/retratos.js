// Los retratos de la caja de Tesoros: tu trompo y siete muestras fijas
// (ADR 0021). Se pintan con el render de la mesa mientras la caja la tapa.
import * as THREE from "three";
import { armados, armar, nombre } from "../piezas/catalogo.js";
import { pinta } from "../piezas/pinta.js";
import { despinta, modelo, pintura } from "./modelo.js";
/** @import { Armado } from "../piezas/catalogo.js" */
/** @import { Escena } from "./escena.js" */
/** @import { Modelo, Pintura } from "./modelo.js" */

// Las semillas de las muestras. Su orden es el número con el que se guarda el
// acomodo: no se cambia.
const MUESTRAS = [12, 35, 43, 73, 81, 94, 127];
const LUZ = {
  sol: { color: "#ffefd5", fuerza: 2.3, de: [-4, 6, 8] },
  cielo: { arriba: "#ffffff", abajo: "#ffd4ae", fuerza: 1.95 },
};
const LEJOS = 20;
// Aire alrededor del trompo, en partes de su tamaño.
const MARGEN = 1.25;
// Recostados en la caja (rad), y cuánto cambia de uno a otro para que no se
// vean formados.
const RECUESTA = { ladeo: 0.66, paso: 0.035, distintos: 5 };
// Con esta fase, el nombre queda de frente.
const DE_FRENTE = Math.PI / 2;

function estudio() {
  const { sol, cielo } = LUZ;
  const escena = new THREE.Scene();
  const luz = new THREE.DirectionalLight(sol.color, sol.fuerza);
  luz.position.fromArray(sol.de);
  escena.add(
    luz,
    new THREE.HemisphereLight(cielo.arriba, cielo.abajo, cielo.fuerza),
  );
  const cam = new THREE.PerspectiveCamera();
  cam.position.z = LEJOS;
  return { escena, cam };
}

/** Lo que pide la caja (`Retratos`, en src/interfaz/caja.js). `libera` suelta
 * lo que ocupa.
 * @param {Escena["retrata"]} retrata
 * @param {Pintura} mia
 * @param {Armado} mio */
export function retratos(retrata, mia, mio) {
  const { escena, cam } = estudio();
  const raiz = new THREE.Group();
  escena.add(raiz);
  const lista = armados();
  const fichas = [
    { p: mia.pinta, armado: mio },
    ...MUESTRAS.map((s) => ({ p: pinta(s), armado: lista[s % lista.length] })),
  ];
  /** El que está puesto. Se queda hasta que llega otro: así el siguiente
   * aprovecha sus programas y girarlo no lo vuelve a pintar.
   * @type {{ id: number, modelo: Modelo, piel: Pintura } | null} */
  let puesto = null;
  /** @type {(cual: typeof puesto) => void} */
  function quita(cual) {
    if (!cual) return;
    raiz.remove(cual.modelo.grupo);
    cual.modelo.libera();
    // La pintura del tuyo es la de la portada: se queda.
    if (cual.piel !== mia) despinta(cual.piel);
  }
  /** @type {(id: number, lienzo: HTMLCanvasElement, giro: number, ladeo: number) => boolean} */
  function retrato(id, lienzo, giro, ladeo) {
    const { p, armado } = fichas[id];
    const forma = armar(armado);
    const antes = puesto;
    if (puesto?.id !== id) {
      const piel = id ? pintura(p, false) : mia;
      puesto = { id, piel, modelo: modelo(forma, piel) };
      if (antes) raiz.remove(antes.modelo.grupo);
      raiz.add(puesto.modelo.grupo);
    }
    const radio = Math.max(forma.alto / 2, forma.radio) * MARGEN;
    cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(radio / LEJOS));
    cam.updateProjectionMatrix();
    puesto?.modelo.posa(
      {
        pos: { x: 0, y: forma.cm - forma.alto / 2, z: 0 },
        eje: { x: 0, y: 1, z: 0 },
        fase: DE_FRENTE + giro,
        giro: 0,
      },
      0,
    );
    raiz.rotation.z = ladeo;
    const salio = retrata(escena, cam, lienzo);
    if (antes !== puesto) quita(antes);
    return salio;
  }
  return {
    ejemplares: fichas.map(({ p, armado }, id) => ({
      clave: `${p.semilla} ${p.nombre} ${nombre(armado)}`,
      nombre: p.nombre,
      armado,
      propio: !id,
    })),
    /** @type {(id: number, lienzo: HTMLCanvasElement) => boolean} */
    foto(id, lienzo) {
      const { ladeo, paso, distintos } = RECUESTA;
      return retrato(id, lienzo, 0, ladeo + paso * ((id % distintos) - 2));
    },
    /** @type {(id: number, lienzo: HTMLCanvasElement, giro: number) => boolean} */
    deCerca: (id, lienzo, giro) => retrato(id, lienzo, giro, 0),
    libera() {
      quita(puesto);
      puesto = null;
    },
  };
}
