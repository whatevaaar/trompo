// Una ronda: dos trompos o más, y gana el último que gira. Quien se detiene, se
// rompe o se cae queda fuera (ADR 0026 y 0035).
import { lista } from "../base/num.js";
import { trompo } from "../fisica/cuerpo.js";
import { mundo, paso } from "../fisica/mundo.js";
import { armar } from "../piezas/catalogo.js";
import { caidos, seAsoma } from "./caida.js";
import { AGUANTE, desgasta, marcas, sanas } from "./dano.js";
import { sigueEmbestida } from "./embestida.js";
import { detenidos, retira, sale } from "./fuera.js";
import { lanza, puesto, zonaDe } from "./lanzar.js";
import { siguePicada } from "./picada.js";
import { alcanza, siguePlantado } from "./plantarse.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Mundo, Golpe } from "../fisica/mundo.js" */
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { Armado, Lugar } from "../piezas/catalogo.js" */
/** @import { Piezas } from "./dano.js" */
/** @import { Embiste } from "./embestida.js" */
/** @import { Motivo, Salida } from "./fuera.js" */
/** @import { Pica } from "./picada.js" */
/** @import { Encajo } from "./plantarse.js" */
/** @import { Tiro, Zona } from "./lanzar.js" */

/**
 * @typedef {object} Lado
 * @property {Armado} armado
 * @property {Piezas} piezas
 * @property {Trompo} trompo
 * @property {boolean} lanzado
 * @property {Zona} zona  cómo salió el jalón
 * @property {boolean} aprieta  quiere plantarse
 * @property {number} planta   0 a 1: qué tan clavado está
 * @property {number} ladeo    la inclinación con que se plantó (rad)
 * @property {Encajo | null} encajo  la última embestida que recibió
 * @property {Embiste | null} embiste  la que está haciendo
 * @property {Pica | null} pica  la que está haciendo
 * @property {boolean} pico   ya gastó la de esta ronda
 * @property {Mente} mente
 * @property {number} respiro   hasta cuándo no recibe otra marca
 * @property {boolean} asomado   anda en el filo, donde lo hay
 * @property {Salida | null} fuera  quedó fuera y los demás siguen
 *
 * @typedef {object} Mente  lo que trae en la cabeza una mano simulada
 * @property {{ visto: object | null, actua: number }[]} avisos  de cada lado, el
 *   último aviso que le notó y cuándo alcanza a contestarlo
 * @property {number | null} atiende  a quién le juega (atiende.js)
 * @property {number} hasta   cuándo puede cambiar de idea
 *
 * @typedef {{ que: "golpe", golpe: Golpe }
 *   | { que: "marca" | "rompe", lado: number, lugar: Lugar }
 *   | { que: "embestida", lado: number, como: "avisa" | "sale" | "acierta" | "rebota" | "falla", a?: number }
 *   | { que: "picada", lado: number, como: "avisa" | "sale" | "acierta" | "falla", a?: number }
 *   | { que: "asoma" | "caida", lado: number }
 *   | { que: "fuera" } & Salida
 *   | { que: "bordo", lado: number, donde: Vec, fuerza: number }} Suceso
 *
 * En la embestida y la picada, `lado` es quien la hizo y `a`, a quién le tocó.
 * «fuera» sale cuando alguien deja la ronda y los demás siguen: con el último no,
 * porque ahí acaba (`gana`).
 *
 * @typedef {object} Ronda
 * @property {Mundo} mundo
 * @property {Lado[]} lados
 * @property {Salida[]} fuera  los que ya salieron, en orden
 * @property {number | null} gana
 * @property {Motivo | null} motivo  por qué salió el último
 */

/** @type {(armado: Armado, piezas: Piezas | undefined, n: number) => Lado} */
function lado(armado, piezas = sanas(), n) {
  const t = trompo(armar(armado));
  t.dentro = false;
  return {
    armado,
    piezas,
    trompo: t,
    lanzado: false,
    zona: "bueno",
    aprieta: false,
    planta: 0,
    ladeo: 0,
    encajo: null,
    embiste: null,
    pica: null,
    pico: false,
    mente: {
      avisos: lista(n, () => ({ visto: null, actua: Infinity })),
      atiende: null,
      hasta: 0,
    },
    respiro: 0,
    asomado: false,
    fuera: null,
  };
}

/** Una ronda de dos a cuatro. Sin relieve, en la hondonada con bordo.
 * @type {(armados: Armado[], piezas?: Piezas[], relieve?: Relieve) => Ronda} */
export function rondaDe(armados, piezas, relieve) {
  const lados = armados.map((a, i) => lado(a, piezas?.[i], armados.length));
  return {
    mundo: mundo(
      lados.map((l) => l.trompo),
      relieve,
    ),
    lados,
    fuera: [],
    gana: null,
    motivo: null,
  };
}
/** La de dos.
 * @type {(a: Armado, b: Armado, piezas?: [Piezas, Piezas], relieve?: Relieve) => Ronda} */
export const ronda = (a, b, piezas, relieve) =>
  rondaDe([a, b], piezas, relieve);

/** Con más de dos, cuánto se espera (s) entre el segundo tiro y los que siguen: el
 * que abre ya va perdiendo giro. */
export const SEGUIDO = [0.4, 1];
/** En qué orden lanzan: desde quien abre, dando la vuelta.
 * @type {(abre: number, n: number) => number[]} */
export const turnos = (abre, n) => lista(n, (k) => (abre + k) % n);

/** Lanza el lado i desde su puesto alrededor del ruedo.
 * @type {(r: Ronda, i: number, tiro: Tiro) => void} */
export function tira(r, i, tiro) {
  const l = r.lados[i];
  lanza(l.trompo, tiro, puesto(i, r.lados.length), r.mundo.relieve);
  l.zona = zonaDe(tiro.jalon);
  l.lanzado = true;
}

/** @typedef {(s: Suceso) => void} Pasa */

/** Saca a esos, en ese orden, hasta que quede uno.
 * @type {(r: Ronda, cuales: number[], motivo: Motivo, pasa: Pasa) => void} */
function saca(r, cuales, motivo, pasa) {
  for (const lado of cuales) {
    if (r.gana !== null) return;
    if (motivo === "caida") pasa({ que: "caida", lado });
    const s = sale(r, lado, motivo);
    if (s) pasa({ que: "fuera", ...s });
  }
}

/** Lo que le hace un golpe a las piezas. Uno que ya salió no marca ni se marca.
 * @type {(r: Ronda, golpe: Golpe, van: boolean[], pasa: Pasa) => void} */
function castiga(r, golpe, van, pasa) {
  pasa({ que: "golpe", golpe });
  if (!van[golpe.a] || !van[golpe.b]) return;
  for (const { lado, lugar } of marcas(golpe)) {
    const l = r.lados[lado];
    if (r.mundo.t < l.respiro) continue;
    l.respiro = r.mundo.t + AGUANTE.respiro;
    const rota = desgasta(l.piezas, lugar);
    pasa({ que: rota ? "rompe" : "marca", lado, lugar });
    if (rota) saca(r, [lado], "rotura", pasa);
  }
}

/** Un paso de la ronda. `pasa` recibe lo que sucedió, para dibujar y sonar.
 * @type {(r: Ronda, pasa?: Pasa) => void} */
export function avanza(r, pasa = () => {}) {
  // Los que empiezan el paso en la ronda: lo de este paso todavía les cuenta.
  const van = r.lados.map((l) => !l.fuera);
  r.lados.forEach((l, i) => {
    if (l.lanzado && van[i]) siguePlantado(l, r.mundo.relieve);
    const quien = alcanza(r, i);
    if (quien !== null)
      pasa({ que: "embestida", lado: quien, como: "rebota", a: i });
  });
  paso(r.mundo);
  for (const g of r.mundo.golpes) castiga(r, g, van, pasa);
  for (const { i, donde, fuerza } of r.mundo.topes)
    pasa({ que: "bordo", lado: i, donde, fuerza });
  r.lados.forEach((l, i) => {
    if (!van[i]) return;
    const va = sigueEmbestida(r, i);
    if (va) pasa({ que: "embestida", lado: i, ...va });
    const cae = siguePicada(r, i);
    if (cae) pasa({ que: "picada", lado: i, ...cae });
    if (seAsoma(l, r.mundo.relieve)) pasa({ que: "asoma", lado: i });
  });
  // Empatados en el mismo paso: primero los rotos, luego los caídos y al final
  // los detenidos; cada grupo trae su orden. El que falte por salir, ganó.
  saca(r, caidos(r), "caida", pasa);
  saca(r, detenidos(r), "detenido", pasa);
  if (r.gana === null) retira(r);
}
