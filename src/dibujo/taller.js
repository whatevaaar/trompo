// El fondo de la carpintería: la pared con su herramienta colgada y el banco,
// con los trompos que ya están pintados.
import { lista } from "../base/num.js";
import { MADERA, TINTA, TINTAS } from "../piezas/tintas.js";
import { TONO } from "./bulto.js";
import { trazo } from "./plumilla.js";
import { en, puntos, sello, TELON, TINTERO } from "./telon.js";
/** @import { P } from "./lienzo.js" */
/** @import { PintaTelon } from "./telon.js" */

const PARED = {
  tablas: 37,
  tonos: [MADERA.honda, MADERA.honda, MADERA.oscura, MADERA.honda],
  salta: 3,
  junta: 0.45,
  sombra: MADERA.quemada,
  vetas: {
    n: 4,
    largo: 11,
    panza: 0.4,
    w: 0.35,
    color: MADERA.vieja,
  },
};
// Serrucho, escuadra, martillo, berbiquí y formón, cada uno de su clavo.
const COLGADO = [
  ["M-2 0 L2 0 L3 -4 L8 -4 L3.4 16 L-1.4 16 L-3 -3Z", TONO.lamina],
  ["M-5 0 L-3 0 L-3 11 L8 11 L8 13 L-5 13Z", TINTAS.oro],
  [
    "M-1 0 L1 0 L1.2 12 L-1.2 12Z M-5 -1 L-2 -3.4 L4.6 -3.4 L4.6 .8 L-2 .8Z",
    TINTAS.rojo,
  ],
  [
    "M-4 0 L4 0 L4 3 L1 3 L1 6 L5 7 L5 11 L1 12 L1 17 L-1 17 L-1 10 L3 9.6 L3 8.4 L-1 7.6 L-1 3 L-4 3Z",
    TINTAS.papel,
  ],
  ["M-1.4 0 L1.4 0 L1.4 7 L1 7.6 L1 15 L-1 16 L-1 7.6 L-1.4 7Z", TONO.palo],
];
const CLAVOS = { cuantos: 17, paso: 19, corre: 5, y: -42, sombra: [1.2, 1] };
const BANCO = {
  cajones: 24,
  ancho: 14.5,
  mueble: "M0 0 V-12 H14.5 V0Z",
  cajon: "M1.4 -1.6 V-10 H13.1 V-1.6Z",
  jaladera: "M5.4 -6.8 H9.1 V-5 H5.4Z",
  colores: [TINTAS.rojo, TONO.madera, TINTAS.azul, TONO.madera],
  cubierta: { y: -14.6, alto: 3 },
  sombra: { y: -14, alto: 7, paso: 1.5 },
};
const TROMPOS = {
  cuantos: 35,
  paso: 9.6,
  corre: 3,
  tintas: [TINTAS.rojo, TINTAS.oro, TINTAS.azul, TINTAS.papel],
  faja: [1, 2, 3],
  cuerpo:
    "M0 0 L-.6 -1.2 L-3 -4 Q-4.4 -6 -3.2 -7.6 L-2 -8.4 L-2 -9.4 L2 -9.4 L2 -8.4 L3.2 -7.6 Q4.4 -6 3 -4 L.6 -1.2Z",
  raya: "M-3.85 -5.2 L3.85 -5.2 Q4 -6.2 3.6 -7 L-3.6 -7 Q-4 -6.2 -3.85 -5.2Z",
  surcos: "M-1.6 -1.6 L2 -4 M-1 -.6 L.6 -1.6",
};

/** @type {PintaTelon} */
export function* taller(g, r) {
  const { ancho, alto } = TELON;
  const lado = ancho / 2;
  const { tablas, tonos, salta, junta, vetas, sombra } = PARED;
  const w = ancho / tablas;
  for (let i = 0; i < tablas; i++) {
    const x = i * w - lado;
    g.fillStyle = tonos[(i * salta + (i % 2)) % tonos.length];
    g.fillRect(x, -alto, w, alto);
    for (let k = 0; k < vetas.n; k++) {
      const [vx, vy] = [x + r() * w, -r() * alto];
      /** @type {P[]} */
      const pts = [
        [vx, vy],
        [vx + vetas.panza, vy + vetas.largo / 2],
        [vx, vy + vetas.largo],
      ];
      trazo(g, pts, vetas.w, vetas.color);
    }
    g.fillStyle = TINTA;
    g.fillRect(x, -alto, junta, alto);
  }
  yield;
  const { cuantos, paso, corre, y } = CLAVOS;
  for (const i of lista(cuantos, (i) => i)) {
    const [d, color] = COLGADO[i % COLGADO.length];
    const x = (i - (cuantos - 1) / 2) * paso + corre;
    const [dx, dy] = CLAVOS.sombra;
    en(g, x + dx, y + dy, 1, () => sello(g, d, sombra, 0));
    en(g, x, y, 1, () => sello(g, d, color));
  }
  yield;
  const { cajones, cubierta, colores } = BANCO;
  const { y: ys, alto: hs, paso: ps } = BANCO.sombra;
  puntos(g, [-lado, ys, ancho, hs], ps, sombra);
  for (let i = 0; i < cajones; i++)
    en(g, (i - cajones / 2) * BANCO.ancho, 0, 1, () => {
      sello(g, BANCO.mueble, TONO.tabla);
      sello(g, BANCO.cajon, colores[i % colores.length]);
      sello(g, BANCO.jaladera, TINTAS.oro, TINTERO.fino);
    });
  const tabla = `M${-lado} ${cubierta.y} h${ancho} v${cubierta.alto} h${-ancho}Z`;
  sello(g, tabla, TONO.palo, TINTERO.grueso);
  yield;
  const { tintas, faja, cuerpo, raya, surcos } = TROMPOS;
  for (let i = 0; i < TROMPOS.cuantos; i++) {
    const x = (i - (TROMPOS.cuantos - 1) / 2) * TROMPOS.paso + TROMPOS.corre;
    const otra = tintas[(i + faja[i % faja.length]) % tintas.length];
    en(g, x, cubierta.y, 1, () => {
      sello(g, cuerpo, tintas[i % tintas.length]);
      sello(g, raya, otra, TINTERO.fino);
      sello(g, surcos, null, TINTERO.hilo);
    });
  }
}
