// Lo pintado de tu casa y de la ciudad donde creciste, lejos de la cuadra (ADR 0044).
import { azar, rango, una } from "../../base/rng.js";
import {
  TINTA,
  aguada,
  azul,
  cuarto,
  medio,
  oro,
  papel,
  tinta,
} from "../../piezas/tintas.js";
import { achura, grieta, mancha, raya } from "../plumilla.js";
import { puntos, sello } from "../telon.js";
/** @import { Azar } from "../../base/rng.js" */
/** @import { G } from "../lienzo.js" */
/** @import { Dibuja } from "../cerillera/cosas.js" */

/** Los fríos: todo lo que queda lejos de la cuadra. */
export const FRIO = {
  claro: cuarto(papel.base, azul.luz),
  medio: medio(papel.sombra, tinta.luz),
  muro: medio(papel.base, tinta.luz),
  hondo: cuarto(tinta.luz, papel.base),
  noche: tinta.luz,
  cielo: medio(papel.luz, azul.luz),
};

const MOSAICO = { lado: 7, junta: 0.16, rotos: 7, sucios: 26 };
/** El piso de tu casa: mosaico de pasta, ajedrezado y frío. @type {Dibuja} */
export const mosaico = (g, w, h) => {
  const r = azar(21);
  const { lado, junta, rotos, sucios } = MOSAICO;
  for (let y = 0; y * lado < h; y++)
    for (let x = 0; x * lado < w; x++) {
      const claro = (x + y) % 2;
      g.fillStyle = claro ? papel.base : FRIO.medio;
      g.fillRect(x * lado, y * lado, lado, lado);
      // La flor de la loseta clara.
      if (!claro) continue;
      const [a, b] = [(x + 1 / 2) * lado, (y + 1 / 2) * lado];
      for (let i = 0; i < 4; i++) {
        g.save();
        g.translate(a, b);
        g.rotate((i * Math.PI) / 2);
        sello(g, "M0 -.4Q1.3 -1.2 0 -2.6 -1.3 -1.2 0 -.4Z", FRIO.noche, 0);
        g.restore();
      }
    }
  for (let i = 0; i < sucios; i++)
    mancha(g, r, r() * w, r() * h, 1.6 * r(), aguada(FRIO.noche, 22));
  for (let x = 0; x <= w; x += lado)
    raya(g, x, 0, Math.PI / 2, h, 2 * junta, TINTA);
  for (let y = 0; y <= h; y += lado) raya(g, 0, y, 0, w, 2 * junta, TINTA);
  for (let i = 0; i < rotos; i++)
    grieta(
      g,
      r,
      { x: r() * w, y: r() * h, a: r() * 6, largo: 6, w: 0.24 },
      TINTA,
    );
};

/** Un muro liso, con su guardapolvo, sucio de abajo.
 * @type {(arriba: string, abajo: string) => Dibuja} */
export const aplanado = (arriba, abajo) => (g, w, h) => {
  const r = azar(13);
  const zoclo = h * 0.3;
  g.fillStyle = arriba;
  g.fillRect(0, 0, w, h);
  puntos(g, [0, h - zoclo, w, 7], 1.1, aguada(TINTA, 26));
  g.fillStyle = abajo;
  g.fillRect(0, h - zoclo, w, zoclo);
  puntos(g, [0, h, w, 5], 1, aguada(TINTA, 45));
  raya(g, 0, h - zoclo, 0, w, 0.6, TINTA);
  for (let i = 0; i < 9; i++)
    achura(
      g,
      r,
      {
        x: r() * w,
        y: r() * h,
        a: 0.8,
        n: 6,
        largo: 3,
        paso: 0.6,
        w: 0.16,
      },
      TINTA,
    );
  for (let i = 0; i < 4; i++)
    grieta(
      g,
      r,
      { x: r() * w, y: r() * h * 0.5, a: 1.4, largo: 9, w: 0.3 },
      TINTA,
    );
};

const EDIFICIOS = {
  filas: [
    { alto: [38, 62], ancho: [13, 20], tono: FRIO.claro, y: 1 },
    { alto: [20, 44], ancho: [12, 19], tono: FRIO.muro, y: 1 },
  ],
  ventana: { w: 1.9, h: 2.5, x: 3.9, y: 5 },
};
/** Un edificio de departamentos. @type {(g: G, r: Azar, x: number, w: number, h: number, piso: number, color: string) => void} */
function edificio(g, r, x, w, h, piso, color) {
  const { ventana: v } = EDIFICIOS;
  sello(g, `M${x} ${piso}V${piso - h}H${x + w}V${piso}Z`, color, 0.5);
  puntos(g, [x + w * 0.6, piso, w * 0.4, h], 1.3, aguada(FRIO.noche, 70));
  const n = Math.floor((w - 1.5) / v.x);
  for (let a = 0; a < n; a++)
    for (let b = 1; b * v.y < h - 1; b++) {
      const [q, k] = [x + 1.7 + a * v.x, piso - h + b * v.y - 2.4];
      sello(
        g,
        `M${q} ${k}h${v.w}v${v.h}h${-v.w}Z`,
        r() < 0.14 ? oro.luz : FRIO.noche,
        0.3,
      );
    }
}
/** La ciudad donde creciste: puro edificio y cielo lavado. @type {Dibuja} */
export const lejos = (g, w, h) => {
  const r = azar(3);
  g.fillStyle = FRIO.cielo;
  g.fillRect(0, 0, w, h);
  puntos(g, [0, h, w, h * 0.9], 1.9, aguada(azul.luz, 70));
  for (const { alto, ancho, tono } of EDIFICIOS.filas)
    for (let x = -4; x < w;) {
      const suyo = rango(r, ancho);
      const color = una(r, [tono, cuarto(tono, papel.base)]);
      edificio(g, r, x, suyo, rango(r, alto), h, color);
      x += suyo + rango(r, [-1, 2]);
    }
};
