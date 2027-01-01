// Con qué se arma el menú: objetos de piezas sueltas, caras pintadas y letreros
// de cartón. Todo se mide en cm, también lo que se pinta.
import * as THREE from "three";
import { medio, oro, OFICIOS, papel, tinta } from "../../piezas/tintas.js";
import { bultos } from "../bulto.js";
import { DATO, FUENTES } from "../letras.js";
import { lienzo, textura } from "../lienzo.js";
import { deCorrido } from "../pintura.js";
import { entinta, UMBRAL } from "../tinta.js";
/** @import { Letra } from "../../piezas/pinta.js" */
/** @import { Pieza } from "../bulto.js" */
/** @import { G } from "../lienzo.js" */

const { fondo, texto, puesto, peligro } = OFICIOS;

/** Un objeto con su origen en el suyo; `grueso`, el de su contorno.
 * @type {(que: Pieza[], grueso?: number) => THREE.Group} */
export function cosa(que, grueso) {
  const g = new THREE.Group();
  const [cuerpo, filo] = deCorrido(bultos([{ que }]));
  if (grueso && filo.material instanceof THREE.ShaderMaterial)
    filo.material.uniforms.grueso.value = grueso;
  return g.add(cuerpo, filo);
}

/** @typedef {(g: G, w: number, h: number) => void} Dibuja */
/** @typedef {{ malla: THREE.Mesh, pinta: (d: Dibuja) => void }} Cara */
// Lo menos opaco que cuenta: las esquinas redondas se recortan.
const RECORTE = 0.4;
/** Una cara pintada. `plana`: sin luz, para que lo escrito conserve su color, y
 * con sus esquinas recortadas; `maciza`, sin recortar nada.
 * @type {(w: number, h: number, dibuja: Dibuja | null, o?: { px?: number, plana?: boolean, maciza?: boolean }) => Cara} */
export function cara(
  w,
  h,
  dibuja,
  { px = 64, plana = false, maciza = false } = {},
) {
  const g = lienzo(Math.round(w * px), Math.round(h * px));
  g.scale(px, px);
  dibuja?.(g, w, h);
  const map = textura(g);
  const material = plana
    ? new THREE.MeshBasicMaterial({
        map,
        toneMapped: false,
        transparent: !maciza,
        alphaTest: maciza ? 0 : RECORTE,
      })
    : entinta(new THREE.MeshLambertMaterial({ map }), UMBRAL.mate);
  return {
    malla: new THREE.Mesh(new THREE.PlaneGeometry(w, h), material),
    pinta(d) {
      g.clearRect(0, 0, w, h);
      d(g, w, h);
      map.needsUpdate = true;
    },
  };
}

/** Un trazo: su camino, su relleno y su tinta.
 * @typedef {[camino: string, relleno?: string | null, tinta?: string | null, grueso?: number]} Trazo */
/** @type {(g: G, trazos: Trazo[]) => void} */
export function traza(g, trazos) {
  for (const [camino, relleno, color, grueso = 0] of trazos) {
    const p = new Path2D(camino);
    if (color) {
      g.strokeStyle = color;
      g.lineWidth = grueso;
      g.stroke(p);
    }
    if (!relleno) continue;
    g.fillStyle = relleno;
    g.fill(p);
  }
}
/** Dibuja con el origen en (x, y), a esa escala.
 * @type {(g: G, x: number, y: number, kx: number, ky: number, haz: () => void) => void} */
export function en(g, x, y, kx, ky, haz) {
  g.save();
  g.translate(x, y);
  g.scale(kx, ky);
  haz();
  g.restore();
}

// En cuántas capas se pinta la sombra maciza de una letra.
const CAPAS = 5;
const SIN_TOPE = 1e9;
/**
 * @typedef {object} Escrito
 * @property {number} px
 * @property {string} color
 * @property {number} [ancho]  lo más que ocupa
 * @property {Letra | "dato"} [letra]
 * @property {number} [grueso]  del contorno, si lleva
 * @property {number} [macizo]  lo hondo de su sombra
 */
/** Escribe centrado en (x, y), sin pasarse de `ancho`. → lo que ocupó.
 * @type {(g: G, t: string, x: number, y: number, o: Escrito) => number} */
export function escribe(g, t, x, y, o) {
  const { px, color, ancho = SIN_TOPE, letra = "dato", grueso, macizo = 0 } = o;
  const fuente = letra === "dato" ? DATO : FUENTES[letra];
  g.font = fuente(px);
  const cabe = Math.min(1, ancho / g.measureText(t).width);
  g.font = fuente(px * cabe);
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (grueso) {
    g.strokeStyle = texto;
    g.lineWidth = 2 * grueso;
    for (let i = CAPAS; i >= 0; i--) {
      const d = (macizo * i) / CAPAS;
      g.strokeText(t, x + d, y + d);
    }
  }
  g.fillStyle = color;
  g.fillText(t, x, y);
  return g.measureText(t).width;
}
/** Un cartón de esquinas redondas, con su raya de tinta.
 * @type {(g: G, w: number, h: number, color: string, o?: { orilla?: number, radio?: number, raya?: number }) => void} */
export function carton(g, w, h, color, o = {}) {
  const { orilla = 0.07, radio = 0.13, raya = 0.13 } = o;
  g.beginPath();
  g.roundRect(orilla, orilla, w - 2 * orilla, h - 2 * orilla, radio);
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = texto;
  g.lineWidth = raya;
  g.stroke();
}
/** La palomita de lo escogido. */
export const PALOMA = "M-.2 0L-.04 .18L.24 -.2";
/** Y el tache de lo que no se puede poner. */
const TACHE = "M-.18 -.18L.18 .18M.18 -.18L-.18 .18";

const LETRERO = {
  px: 72,
  letra: 0.72,
  baja: 0.53,
  // Lo que no se escribe de cada orilla, y lo que se corre por la palomita.
  libre: 0.5,
  corre: 0.42,
  raya: 0.13,
};
/** Un letrerito; de oro y con su palomita, si es el escogido. El de una rota,
 * tachado. @type {(w: number, h: number, dice: string, rota?: boolean) => Cara & { marca: (si: boolean) => void }} */
export function letrero(w, h, dice, rota = false) {
  const { px, letra, baja, libre, raya } = LETRERO;
  /** @type {(si: boolean) => Dibuja} */
  const dibuja = (si) => (g) => {
    const color = rota ? fondo : texto;
    const suyo = si ? puesto : fondo;
    carton(g, w, h, rota ? peligro : suyo);
    const corre = si || rota ? h * LETRERO.corre : 0;
    const x = w / 2 + corre;
    const ancho = w - libre - 2 * corre;
    const o = { px: h * letra, ancho, color };
    const largo = escribe(g, dice, x, h * baja, o);
    if (si || rota)
      en(g, x - largo / 2 - corre, h / 2, h, h, () =>
        traza(g, [[rota ? TACHE : PALOMA, null, color, raya]]),
      );
  };
  const c = cara(w, h, dibuja(false), { px, plana: true });
  return { ...c, marca: (si) => c.pinta(dibuja(si)) };
}
/** Los colores del cartón y del barniz de lo que se arma aquí. */
export const CARTON = {
  caja: medio(papel.sombra, papel.base),
  crudo: papel.sombra,
  forro: papel.base,
  blanco: papel.luz,
  barniz: oro.base,
  viejo: oro.sombra,
  apagado: tinta.luz,
};
