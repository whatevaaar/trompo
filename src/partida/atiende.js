// A quién le juega una mano simulada cuando hay más de uno (ADR 0035). Escoge
// con lo que se ve y se queda un rato con él. De qué lado está cada quien no
// cuenta: tampoco cuál es el de la persona.
import { inclina } from "../fisica/cuerpo.js";
import { ESTILO, gusta, rajado } from "./estilo.js";
import { loTira } from "./orilla.js";
import { distancia, otros, rival } from "./rival.js";
/** @import { Mano } from "./manos.js" */
/** @import { Lado, Ronda } from "./ronda.js" */

export const ATIENDE = {
  // Lo menos que se queda con el mismo (s).
  dura: 1,
  // Para cambiar, el otro debe parecerle así de más cerca (cm).
  terco: 4,
  // Cuántos cm más cerca le parece quien se tambalea, quien trae algo rajado,
  // quien le avisa un ataque y quien se le antoja a su maña.
  tambalea: 6,
  rajado: 4,
  avisa: 6,
  // Un aviso es contra él si va a pasarle a menos de esto (cm).
  cerca: 6,
  gusta: 6,
};

/** Por dónde pasa lo que avisa ese lado y qué tan lejos de alguien (cm): la raya
 * de la embestida, o donde cae la picada. @type {(de: Lado, a: Lado) => number} */
function pasaA(de, a) {
  const { pos } = a.trompo;
  if (de.pica) return Math.hypot(pos.x - de.pica.x, pos.z - de.pica.z);
  const [x, z] = [pos.x - de.trompo.pos.x, pos.z - de.trompo.pos.z];
  if (!de.embiste) return Math.hypot(x, z);
  const { rumbo } = de.embiste;
  if (rumbo.x * x + rumbo.z * z <= 0) return Infinity;
  return Math.abs(rumbo.x * z - rumbo.z * x);
}
/** Si lo que avisa j va para i: no hay otro a quien le pase más cerca.
 * @type {(r: Ronda, i: number, j: number) => boolean} */
export function esParaEl(r, i, j) {
  const suya = pasaA(r.lados[j], r.lados[i]);
  return otros(r, j).every(
    (k) => !r.lados[k].lanzado || pasaA(r.lados[j], r.lados[k]) >= suya,
  );
}

/** Qué tan lejos le parece (cm), con todo lo que lo hace más tentador.
 * @type {(r: Ronda, i: number, m: Mano, j: number) => number} */
function parece(r, i, m, j) {
  const o = r.lados[j];
  let d = distancia(r, i, j);
  if (inclina(o.trompo) > ESTILO.tambalea) d -= ATIENDE.tambalea;
  if (rajado(o)) d -= ATIENDE.rajado;
  if ((o.embiste ?? o.pica) && pasaA(o, r.lados[i]) < ATIENDE.cerca)
    d -= ATIENDE.avisa;
  if (gusta(r, i, m, j)) d -= ATIENDE.gusta;
  return d;
}

/** Escoge a quién atender, o se queda con el que ya tenía.
 * @type {(r: Ronda, i: number, m: Mano) => void} */
export function atiende(r, i, m) {
  const { mente } = r.lados[i];
  const hay = otros(r, i).filter((j) => r.lados[j].lanzado);
  const ya = hay.find((j) => j === mente.atiende);
  if (hay.length < 2) {
    mente.atiende = hay[0] ?? null;
    return;
  }
  if (ya !== undefined && r.mundo.t < mente.hasta) return;
  const [mejor] = hay
    .map((j) => ({
      j,
      d: parece(r, i, m, j) - (j === ya ? ATIENDE.terco : 0),
    }))
    .sort((a, b) => a.d - b.d);
  if (mejor.j === ya) return;
  mente.atiende = mejor.j;
  mente.hasta = r.mundo.t + ATIENDE.dura;
}

// Con un tercero mirando, hasta la embestida que acierta le sirve más a él que a
// quien la da (medido en el ADR 0035): se pelea con más cuidado que en un duelo.
export const CALMA = {
  // Más lejos que esto (cm) ni lo intenta: le da tiempo de plantarse.
  lejos: 14,
  // Cuántas veces menos embiste a quien anda entero, y a quien ya se tambalea:
  // ese se acaba solo.
  entero: 0.1,
  cae: 0,
  // Y a quien puede tirar al vacío: sale, pero si falla se va él.
  tira: 0.1,
  // Quien se deja llevar por el coraje se cuida menos, y no mira lo demás.
  bravo: 0.18,
  // Cuántas veces más pica: es lo que más lastima y menos cuesta. Quien guarda la
  // suya para el momento, la sigue guardando.
  pica: 4,
};
/** Cuántas veces más (o menos) se anima a eso. Contra uno solo, igual que siempre.
 * @type {(r: Ronda, i: number, m: Mano, que: "embiste" | "pica") => number} */
export function calma(r, i, m, que) {
  if (otros(r, i).length < 2) return 1;
  if (que === "pica") return m.guarda === undefined ? CALMA.pica : 1;
  if (m.coraje) return CALMA.bravo;
  const j = rival(r, i);
  const o = r.lados[j];
  if (distancia(r, i, j) > CALMA.lejos) return 0;
  if (loTira(r, i)) return CALMA.tira;
  if (o.embiste || o.pica) return 1;
  return inclina(o.trompo) > ESTILO.tambalea ? CALMA.cae : CALMA.entero;
}
