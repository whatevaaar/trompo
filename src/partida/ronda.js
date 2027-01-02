// Una ronda: dos trompos o más, y gana el último que gira. Quien se detiene, se
// rompe o se cae queda fuera (ADR 0026 y 0035).
import { lista } from "../base/num.js";
import { trompo } from "../fisica/cuerpo.js";
import { mundo, paso } from "../fisica/mundo.js";
import { armar } from "../piezas/catalogo.js";
import { caidos, seAsoma } from "./caida.js";
import { AGUANTE, desgasta, marcas, sanas } from "./dano.js";
import { lastreDe, sigueEmbestida } from "./embestida.js";
import { detenidos, retira, sale } from "./fuera.js";
import { lanza, puesto, zonaDe } from "./lanzar.js";
import { chocan, esperaChoque, siguePicada } from "./picada.js";
import { alcanza, siguePlantado } from "./plantarse.js";
import {
  choca,
  cobraPorQuedar,
  enCero,
  perdona,
  porPuntos,
  punto,
  quienSaco,
  toca,
} from "./puntos.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Mundo, Golpe } from "../fisica/mundo.js" */
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { Armado, Lugar } from "../piezas/catalogo.js" */
/** @import { Piezas } from "./dano.js" */
/** @import { Embiste } from "./embestida.js" */
/** @import { Motivo, Salida } from "./fuera.js" */
/** @import { Choca, Pica } from "./picada.js" */
/** @import { Encajo } from "./plantarse.js" */
/** @import { Toque } from "./puntos.js" */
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
 * @property {Choca | null} choca  espera una picada para contestarla con la suya
 * @property {boolean} pico   ya gastó la suya; atinarle se la regresa
 * @property {Mente} mente
 * @property {number} respiro   hasta cuándo no recibe otra marca
 * @property {boolean} asomado   anda en el filo, donde lo hay
 * @property {Salida | null} fuera  quedó fuera y los demás siguen
 * @property {Toque | null} toque  el último golpe fuerte que recibió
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
 *   | { que: "picada", lado: number, como: "avisa" | "sale" | "acierta" | "choca" | "falla", a?: number }
 *   | { que: "asoma" | "caida", lado: number }
 *   | { que: "fuera" } & Salida
 *   | { que: "punto", lado: number, motivo: "saca" | "queda", a: number | null, lleva: number }
 *   | { que: "bordo", lado: number, donde: Vec, fuerza: number }} Suceso
 *
 * En la embestida y la picada, `lado` es quien la hizo y `a`, a quién le tocó.
 * «fuera» sale cuando alguien deja la ronda y los demás siguen: con el último no,
 * porque ahí acaba (`gana`). «punto» (puntos.js) dice quién lo anotó, a quién sacó
 * y cuántos lleva.
 *
 * @typedef {object} Ronda
 * @property {Mundo} mundo
 * @property {Lado[]} lados
 * @property {Salida[]} fuera  los que ya salieron, en orden
 * @property {number | null} gana
 * @property {Motivo | null} motivo  por qué salió el último
 * @property {number[]} marcador  los puntos de cada lado, al momento
 * @property {number | null} campeon  quien llegó a la meta: se acabó la partida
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
    choca: null,
    pico: false,
    mente: {
      avisos: lista(n, () => ({ visto: null, actua: Infinity })),
      atiende: null,
      hasta: 0,
    },
    respiro: 0,
    asomado: false,
    fuera: null,
    toque: null,
  };
}

/** Una ronda de dos a cuatro. Sin relieve, en la hondonada con bordo. `marcador`:
 * con cuántos puntos llega cada quien.
 * @type {(armados: Armado[], piezas?: Piezas[], relieve?: Relieve, marcador?: number[]) => Ronda} */
export function rondaDe(armados, piezas, relieve, marcador) {
  const lados = armados.map((a, i) => lado(a, piezas?.[i], armados.length));
  for (const { trompo: t } of lados) t.lastre = lastreDe(t, !!relieve?.filo);
  return {
    mundo: mundo(
      lados.map((l) => l.trompo),
      relieve,
    ),
    lados,
    fuera: [],
    gana: null,
    motivo: null,
    marcador: enCero(armados.length, marcador),
    campeon: null,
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

/** Saca a esos, en ese orden, hasta que quede uno o alguien gane la partida.
 * @type {(r: Ronda, cuales: number[], motivo: Motivo, pasa: Pasa, rompio?: number) => void} */
function saca(r, cuales, motivo, pasa, rompio) {
  for (const lado of cuales) {
    if (r.gana !== null) return;
    if (motivo === "caida") pasa({ que: "caida", lado });
    const saco = rompio ?? quienSaco(r, lado);
    const s = sale(r, lado, motivo, saco);
    if (s) pasa({ que: "fuera", ...s });
    if (!porPuntos(r)) continue;
    const queda = r.gana;
    if (saco !== null) punto(r, saco, "saca", lado, pasa);
    if (queda !== null && cobraPorQuedar(r, queda))
      punto(r, queda, "queda", null, pasa);
    if (s && r.campeon !== null) r.motivo = motivo;
  }
}

/** Lo que le hace un golpe a las piezas. Uno que ya salió no marca ni se marca.
 * @type {(r: Ronda, golpe: Golpe, van: boolean[], pasa: Pasa) => void} */
function castiga(r, golpe, van, pasa) {
  pasa({ que: "golpe", golpe });
  if (!van[golpe.a] || !van[golpe.b]) return;
  if (chocan(r, golpe.a, golpe.b)) return;
  choca(r, golpe);
  for (const { lado, lugar } of marcas(golpe))
    marca(r, lado, lugar, lado === golpe.a ? golpe.b : golpe.a, pasa);
}
/** Le marca esa pieza, si no acaba de marcarse. `otro`: quien se la hizo.
 * @type {(r: Ronda, lado: number, lugar: Lugar, otro: number, pasa: Pasa) => void} */
function marca(r, lado, lugar, otro, pasa) {
  const l = r.lados[lado];
  if (r.mundo.t < l.respiro) return;
  l.respiro = r.mundo.t + AGUANTE.respiro;
  const rota = desgasta(l.piezas, lugar);
  pasa({ que: rota ? "rompe" : "marca", lado, lugar });
  if (rota) saca(r, [lado], "rotura", pasa, otro);
}
/** Una picada que atina siempre deja marca en lo que tocó, aunque caiga suave.
 * @type {(r: Ronda, i: number, a: number, pasa: Pasa) => void} */
function astilla(r, i, a, pasa) {
  const g = r.mundo.golpes.find(
    (q) => (q.a === i && q.b === a) || (q.a === a && q.b === i),
  );
  if (g && !r.lados[a].fuera) marca(r, a, g.a === a ? g.conA : g.conB, i, pasa);
}

/** Un paso de la ronda. `pasa` recibe lo que sucedió, para dibujar y sonar.
 * @type {(r: Ronda, pasa?: Pasa) => void} */
export function avanza(r, pasa = () => {}) {
  // Los que empiezan el paso en la ronda: lo de este paso todavía les cuenta.
  const van = r.lados.map((l) => !l.fuera);
  r.lados.forEach((l, i) => {
    if (l.lanzado && van[i]) siguePlantado(l, r.mundo.relieve);
    const quien = alcanza(r, i);
    if (quien === null) return;
    perdona(r, i, quien);
    toca(r, i, quien);
    pasa({ que: "embestida", lado: quien, como: "rebota", a: i });
  });
  r.lados.forEach((_, i) => esperaChoque(r, i));
  paso(r.mundo);
  for (const g of r.mundo.golpes) castiga(r, g, van, pasa);
  for (const { i, donde, fuerza } of r.mundo.topes)
    pasa({ que: "bordo", lado: i, donde, fuerza });
  r.lados.forEach((l, i) => {
    if (!van[i]) return;
    const va = sigueEmbestida(r, i);
    if (va) pasa({ que: "embestida", lado: i, ...va });
    if (va?.como === "acierta") toca(r, i, va.a);
    // Topó con uno plantado: defenderse bien también saca.
    if (va?.como === "rebota") toca(r, va.a, i);
    const cae = siguePicada(r, i);
    if (cae) pasa({ que: "picada", lado: i, ...cae });
    if (cae?.como === "acierta") {
      toca(r, i, cae.a);
      astilla(r, i, cae.a, pasa);
    }
    // Contestar bien una picada también saca.
    if (cae?.como === "choca") toca(r, cae.a, i);
    if (seAsoma(l, r.mundo.relieve)) pasa({ que: "asoma", lado: i });
  });
  // Empatados en el mismo paso: primero los rotos, luego los caídos y al final
  // los detenidos; cada grupo trae su orden. El que falte por salir, ganó.
  saca(r, caidos(r), "caida", pasa);
  saca(r, detenidos(r), "detenido", pasa);
  if (r.gana === null) retira(r);
}
