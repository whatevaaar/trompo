// Una ronda: dos trompos, y pierde el primero que se detiene, se rompe o se
// cae (ADR 0026).
import { giro, trompo } from "../fisica/cuerpo.js";
import { detenido, mundo, paso } from "../fisica/mundo.js";
import { armar } from "../piezas/catalogo.js";
import { quienCayo, seAsoma } from "./caida.js";
import { AGUANTE, desgasta, marcas, sanas } from "./dano.js";
import { sigueEmbestida } from "./embestida.js";
import { lanza, zonaDe } from "./lanzar.js";
import { siguePicada } from "./picada.js";
import { alcanza, siguePlantado } from "./plantarse.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Mundo, Golpe } from "../fisica/mundo.js" */
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { Armado, Lugar } from "../piezas/catalogo.js" */
/** @import { Piezas } from "./dano.js" */
/** @import { Embiste } from "./embestida.js" */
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
 *
 * @typedef {object} Mente  lo que trae en la cabeza una mano simulada
 * @property {object | null} visto  el último aviso del otro que notó
 * @property {number} actua   cuándo alcanza a contestarlo
 *
 * @typedef {{ que: "golpe", golpe: Golpe }
 *   | { que: "marca" | "rompe", lado: number, lugar: Lugar }
 *   | { que: "embestida", lado: number, como: "avisa" | "sale" | "acierta" | "rebota" | "falla" }
 *   | { que: "picada", lado: number, como: "avisa" | "sale" | "acierta" | "falla" }
 *   | { que: "asoma" | "caida", lado: number }
 *   | { que: "bordo", lado: number, donde: Vec, fuerza: number }} Suceso
 *
 * @typedef {"detenido" | "rotura" | "caida"} Motivo
 *
 * @typedef {object} Ronda
 * @property {Mundo} mundo
 * @property {[Lado, Lado]} lados
 * @property {number | null} gana
 * @property {Motivo | null} motivo
 */

/** @type {(armado: Armado, piezas?: Piezas) => Lado} */
function lado(armado, piezas = sanas()) {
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
    mente: { visto: null, actua: Infinity },
    respiro: 0,
    asomado: false,
  };
}

/** Sin relieve, en la hondonada con bordo.
 * @type {(a: Armado, b: Armado, piezas?: [Piezas, Piezas], relieve?: Relieve) => Ronda} */
export function ronda(a, b, piezas, relieve) {
  const lados = /** @type {[Lado, Lado]} */ ([
    lado(a, piezas?.[0]),
    lado(b, piezas?.[1]),
  ]);
  return {
    mundo: mundo(
      lados.map((l) => l.trompo),
      relieve,
    ),
    lados,
    gana: null,
    motivo: null,
  };
}

/** Lanza el lado i: el 0 desde la cámara, el 1 desde enfrente.
 * @type {(r: Ronda, i: number, tiro: Tiro) => void} */
export function tira(r, i, tiro) {
  lanza(r.lados[i].trompo, tiro, i ? -1 : 1, r.mundo.relieve);
  r.lados[i].zona = zonaDe(tiro.jalon);
  r.lados[i].lanzado = true;
}

/** @type {(r: Ronda, gana: number, motivo: Motivo) => void} */
function acaba(r, gana, motivo) {
  r.gana ??= gana;
  r.motivo ??= motivo;
}

/** @type {(r: Ronda, golpe: Golpe, pasa: (s: Suceso) => void) => void} */
function castiga(r, golpe, pasa) {
  pasa({ que: "golpe", golpe });
  for (const { lado, lugar } of marcas(golpe)) {
    const l = r.lados[lado];
    if (r.mundo.t < l.respiro) continue;
    l.respiro = r.mundo.t + AGUANTE.respiro;
    const rota = desgasta(l.piezas, lugar);
    pasa({ que: rota ? "rompe" : "marca", lado, lugar });
    if (rota) acaba(r, 1 - lado, "rotura");
  }
}

/** Un paso de la ronda. `pasa` recibe lo que sucedió, para dibujar y sonar.
 * @type {(r: Ronda, pasa?: (s: Suceso) => void) => void} */
export function avanza(r, pasa = () => {}) {
  r.lados.forEach((l, i) => {
    if (l.lanzado) siguePlantado(l, r.mundo.relieve);
    if (alcanza(r, i)) pasa({ que: "embestida", lado: 1 - i, como: "rebota" });
  });
  paso(r.mundo);
  for (const g of r.mundo.golpes) castiga(r, g, pasa);
  for (const { i, donde, fuerza } of r.mundo.topes)
    pasa({ que: "bordo", lado: i, donde, fuerza });
  r.lados.forEach((l, i) => {
    const como = sigueEmbestida(r, i);
    if (como) pasa({ que: "embestida", lado: i, como });
    const cae = siguePicada(r, i);
    if (cae) pasa({ que: "picada", lado: i, como: cae });
    if (seAsoma(l, r.mundo.relieve)) pasa({ que: "asoma", lado: i });
  });
  if (r.gana !== null) return;
  const fuera = quienCayo(r);
  if (fuera !== null) {
    pasa({ que: "caida", lado: fuera });
    return acaba(r, 1 - fuera, "caida");
  }
  if (!r.lados.every((l) => l.lanzado)) return;
  const [a, b] = r.lados.map((l) => detenido(l.trompo));
  if (!a && !b) return;
  const lento =
    a && b
      ? Number(
          Math.abs(giro(r.lados[1].trompo)) < Math.abs(giro(r.lados[0].trompo)),
        )
      : Number(b);
  acaba(r, 1 - lento, "detenido");
}
