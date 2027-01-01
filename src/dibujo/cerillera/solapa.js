// La solapa de Tu trompo: su nombre y, si escogiste una dañada, con qué se
// repara (ADR 0032).
import { armar } from "../../piezas/catalogo.js";
import { OFICIOS, papel } from "../../piezas/tintas.js";
import { silueta } from "../torno.js";
import { cara, CARTON, en, escribe, traza } from "./cosas.js";
import { NEUTRO } from "./filas.js";
/** @import { Lugar } from "../../piezas/catalogo.js" */
/** @import { Cajon as EnCajon } from "../../piezas/trofeos.js" */
/** @import { G, P } from "../lienzo.js" */
/** @import { Blanco } from "./casilla.js" */
/** @import { Dibuja } from "./cosas.js" */

const { fondo, texto, mio, juega } = OFICIOS;
const PX = 80;
const PLACA = {
  marcos: [
    { orilla: 0.1, w: 0.28, color: texto },
    { orilla: 0.42, w: 0.1, color: fondo },
  ],
  letra: { x: 0.5, y: 0.52, px: 0.5, ancho: 4 },
  // Junto a «Reparar» hay menos lugar: el lápiz se va a la esquina.
  angosta: { menos: 10, x: 0, y: 0.5, ancho: 1.5, lapiz: [1.8, 0.76] },
  lapiz: { x: 1.6, gira: -0.8, k: [1, 1.2], w: 0.13 },
};
/** @type {(g: G, w: number, h: number, color: string, hilo?: string) => void} */
function marco(g, w, h, color, hilo = fondo) {
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  for (const [
    i,
    { orilla, w: grueso, color: suyo },
  ] of PLACA.marcos.entries()) {
    g.strokeStyle = i ? hilo : suyo;
    g.lineWidth = grueso;
    g.strokeRect(orilla, orilla, w - 2 * orilla, h - 2 * orilla);
  }
}
/** Con lápiz: ese nombre se puede cambiar. @type {(nombre: string) => Dibuja} */
const placa = (nombre) => (g, w, h) => {
  marco(g, w, h, mio);
  const { letra, lapiz, angosta } = PLACA;
  const poco = w < angosta.menos;
  const { x, y, ancho } = poco ? angosta : letra;
  const suLapiz = poco ? angosta.lapiz : [lapiz.x, 1 / 2];
  escribe(g, nombre, w / 2 - x, h * y, {
    px: h * letra.px,
    ancho: w - ancho,
    color: fondo,
    letra: "rotulo",
  });
  en(g, w - suLapiz[0], h * suLapiz[1], lapiz.k[0], lapiz.k[1], () => {
    g.rotate(lapiz.gira);
    traza(g, [
      ["M-.95 0L-.5 -.24H.85V.24H-.5Z", CARTON.crudo, texto, lapiz.w],
      ["M-.95 0L-.5 -.24V.24Z", fondo, texto, lapiz.w],
    ]);
  });
};

// De la punta se dibuja también su pedazo de cono: solo el clavo no se entiende.
const MUNON = 11;
// De lado, la cabeza es muy plana: se estira.
const ALZA = 2.4;
/** El perfil de una pieza de cada lugar, para contarlas.
 * @type {Record<Lugar, P[]>} */
const PERFIL = (() => {
  const s = silueta(armar(NEUTRO));
  // La de clavo es la más larga: se reconoce mejor.
  const p = silueta(armar({ ...NEUTRO, punta: "clavo" }));
  return {
    punta: [...p.clavo.slice(0, -1), ...p.cuerpo.slice(1, MUNON)],
    cuerpo: s.cuerpo,
    cabeza: s.cabeza.map(([x, y]) => [x, y * ALZA]),
  };
})();
const ICONO = { raya: 0.14, falta: [0.2, 0.17], cinta: [0.3, 0.1] };
/** Una pieza dibujada, del tamaño que quepa ahí. Hueca, si falta.
 * @type {(g: G, lugar: Lugar, x: number, y: number, mide: number[], llena: boolean) => void} */
export function icono(g, lugar, x, y, [w, h], llena) {
  const pts = PERFIL[lugar];
  const ys = pts.map((p) => p[1]);
  const [abajo, arriba] = [Math.min(...ys), Math.max(...ys)];
  const k = Math.min(
    w / 2 / Math.max(...pts.map((p) => p[0])),
    h / (arriba - abajo),
  );
  const medio = (abajo + arriba) / 2;
  g.save();
  g.beginPath();
  for (const [px, py] of pts) g.lineTo(x + px * k, y - (py - medio) * k);
  for (const [px, py] of pts.toReversed())
    g.lineTo(x - px * k, y - (py - medio) * k);
  g.closePath();
  g.fillStyle = papel.luz;
  if (llena) g.fill();
  else g.setLineDash(ICONO.falta);
  g.strokeStyle = texto;
  g.lineWidth = ICONO.raya;
  g.stroke();
  if (llena && lugar === "cuerpo") {
    // Su cinta pintada: sin ella parece una piedra.
    const [sube, alto] = ICONO.cinta;
    g.clip();
    g.fillStyle = juega;
    g.fillRect(x - w / 2, y - h * sube, w, h * alto);
    g.fillRect(x - w / 2, y - h * (sube - 2 * alto), w, h * alto);
  }
  g.restore();
}

const PANEL = {
  // Lo que ocupa: «Reparar», junto al nombre; «Mejor no», junto a «Pagar».
  repara: 5.7,
  no: 5.9,
  titulo: { px: 1.3, sube: 0.27, orilla: 1.3 },
  solo: { px: 1.35, y: 0.52 },
  iconos: { y: 0.66, h: 2.2, ancho: 4.7, tope: 2.2 },
};
/** @type {(dice: string, listo: boolean, encima?: Dibuja) => Dibuja} */
const boton = (dice, listo, encima) => (g, w, h) => {
  const { titulo, solo } = PANEL;
  marco(g, w, h, listo ? juega : CARTON.crudo, listo ? fondo : CARTON.crudo);
  escribe(g, dice, w / 2, h * (encima ? titulo.sube : solo.y), {
    px: encima ? titulo.px : solo.px,
    ancho: w - titulo.orilla,
    color: listo ? fondo : texto,
    letra: "bloque",
  });
  encima?.(g, w, h);
};
/** Lo que cuesta, en piezas: llenas las que tienes.
 * @type {(lugar: Lugar, piden: number, hay: number) => Dibuja} */
const precio = (lugar, piden, hay) => (g, w, h) => {
  const { y, h: alto, ancho, tope } = PANEL.iconos;
  const junto = Math.min(tope, ancho / piden);
  for (let i = 0; i < piden; i++) {
    const x = w / 2 + (i - (piden - 1) / 2) * junto;
    icono(g, lugar, x, h * y, [junto - ICONO.raya * 2, alto], i < hay);
  }
};

/** @typedef {{ clave: string, w: number, dibuja: Dibuja }} Panel */
/** Qué va en la solapa, de izquierda a derecha.
 * @type {(w: number, nombre: string, c: EnCajon) => Panel[]} */
function paneles(w, nombre, { banca, paga }) {
  if (!banca) return [{ clave: "nombrar", w, dibuja: placa(nombre) }];
  const { pieza, piden, sirven, van, alcanza } = banca;
  if (paga)
    return [
      { clave: "mejor-no", w: PANEL.no, dibuja: boton("Mejor no", false) },
      {
        clave: "pagar",
        w: w - PANEL.no,
        dibuja: boton("Pagar", van.length === piden),
      },
    ];
  return [
    { clave: "nombrar", w: w - PANEL.repara, dibuja: placa(nombre) },
    {
      clave: "reparar",
      w: PANEL.repara,
      dibuja: boton(
        "Reparar",
        alcanza,
        precio(pieza.lugar, piden, sirven.length),
      ),
    },
  ];
}

/** @param {number} w @param {number} h @param {number} pega  lo que mengua */
export function solapa(w, h, pega) {
  const [ancho, alto] = [w - pega, h - pega];
  const c = cara(ancho, alto, null, { px: PX, plana: true, maciza: true });
  /** @type {Record<string, Blanco>} */
  let blancos = {};
  let escrito = "";
  return {
    malla: c.malla,
    /** @type {(clave: string) => Blanco | undefined} */
    blanco: (clave) => blancos[clave],
    /** @type {(nombre: string, q: EnCajon) => void} */
    pinta(nombre, q) {
      const clave = JSON.stringify([nombre, q.banca, q.paga]);
      if (clave === escrito) return;
      escrito = clave;
      const van = paneles(ancho, nombre, q);
      blancos = {};
      c.pinta((g) => {
        let x = 0;
        for (const { clave, w: suyo, dibuja } of van) {
          en(g, x, 0, 1, 1, () => dibuja(g, suyo, alto));
          const de = x - ancho / 2;
          blancos[clave] = {
            de: c.malla,
            caja: [de, -alto / 2, 0, de + suyo, alto / 2, 0],
          };
          x += suyo;
        }
      });
    },
  };
}
