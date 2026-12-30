// Una ronda: dos trompos, y pierde el primero que se detiene o se rompe.
import { giro, trompo } from "../fisica/cuerpo.js";
import { detenido, mundo, paso } from "../fisica/mundo.js";
import { armar } from "../piezas/catalogo.js";
import { AGUANTE, desgasta, marcas, sanas } from "./dano.js";
import { estabiliza, resuelveRespingo, suelta } from "./habilidades.js";
import { lanza } from "./lanzar.js";
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Mundo, Golpe } from "../fisica/mundo.js" */
/** @import { Armado, Lugar } from "../piezas/catalogo.js" */
/** @import { Piezas } from "./dano.js" */
/** @import { Tiro } from "./lanzar.js" */

/**
 * @typedef {object} Lado
 * @property {Armado} armado
 * @property {Piezas} piezas
 * @property {Trompo} trompo
 * @property {boolean} lanzado
 * @property {boolean} aprieta  tiene apretado el estabilizador
 * @property {{ respingo: boolean, mano: boolean }} puede
 * @property {number} ventana   hasta cuándo vale el respingo; 0, cerrada
 * @property {{ x: number, z: number, hasta: number } | null} enMano
 * @property {number} respiro   hasta cuándo no recibe otra marca
 *
 * @typedef {{ que: "golpe", golpe: Golpe }
 *   | { que: "marca" | "rompe", lado: number, lugar: Lugar }
 *   | { que: "respingo", lado: number, bien: boolean }
 *   | { que: "suelta", lado: number }} Suceso
 *
 * @typedef {object} Ronda
 * @property {Mundo} mundo
 * @property {[Lado, Lado]} lados
 * @property {number | null} gana
 * @property {"detenido" | "rotura" | null} motivo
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
    aprieta: false,
    puede: { respingo: true, mano: true },
    ventana: 0,
    enMano: null,
    respiro: 0,
  };
}

/** @type {(a: Armado, b: Armado, piezas?: [Piezas, Piezas]) => Ronda} */
export function ronda(a, b, piezas) {
  const lados = /** @type {[Lado, Lado]} */ ([
    lado(a, piezas?.[0]),
    lado(b, piezas?.[1]),
  ]);
  return {
    mundo: mundo(lados.map((l) => l.trompo)),
    lados,
    gana: null,
    motivo: null,
  };
}

/** Lanza el lado i: el 0 desde la cámara, el 1 desde enfrente.
 * @type {(r: Ronda, i: number, tiro: Tiro) => void} */
export function tira(r, i, tiro) {
  lanza(r.lados[i].trompo, tiro, i ? -1 : 1);
  r.lados[i].lanzado = true;
}

/** @type {(r: Ronda, gana: number, motivo: "detenido" | "rotura") => void} */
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
  for (const l of r.lados) if (l.aprieta && l.trompo.dentro) estabiliza(l);
  paso(r.mundo);
  for (const g of r.mundo.golpes) castiga(r, g, pasa);
  r.lados.forEach((l, i) => {
    const como = resuelveRespingo(r, i);
    if (como) pasa({ que: "respingo", lado: i, bien: como === "acierta" });
    if (suelta(r, l)) pasa({ que: "suelta", lado: i });
  });
  if (r.gana !== null || !r.lados.every((l) => l.lanzado)) return;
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
