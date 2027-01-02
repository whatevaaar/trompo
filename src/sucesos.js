// Lo que se ve, se oye, se siente y se lee de la ronda. No decide reglas.
import { lista } from "./base/num.js";
import { largo, menos } from "./base/vec.js";
import { golpea, siente } from "./efectos/haptica.js";
import { apuro } from "./efectos/tierra.js";
import { giro, inclina } from "./fisica/cuerpo.js";
import { BORDO, enElAire } from "./fisica/mundo.js";
import { estado } from "./partida/dano.js";
import { esParaEl } from "./partida/atiende.js";
import {
  FINAL,
  adelanta,
  final,
  sigueFinal,
  suenaEnFinal,
  ultimo,
} from "./partida/final.js";
import { amenazado } from "./partida/picada.js";
import { plantado } from "./partida/plantarse.js";
import { otros } from "./partida/rival.js";
import { comoAcabaron } from "./puntaje.js";
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Dice } from "./dibujo/etiqueta.js" */
/** @import { Oido } from "./efectos/sonido.js" */
/** @import { Hora } from "./partida/final.js" */
/** @import { Zona } from "./partida/lanzar.js" */
/** @import { PartidaDe } from "./partida/partida.js" */
/** @import { Gesto } from "./interfaz/pistas.js" */
/** @import { Piezas } from "./partida/dano.js" */
/** @import { Ronda, Suceso } from "./partida/ronda.js" */

// Un golpe así de fuerte detiene la acción un instante (s); que uno plantado te
// regrese, o que una picada atine, más.
const PAUSA = { desde: 2700, tope: 9000, dura: 0.07, jugada: 0.13 };
// Rodar hasta el bordo no se siente; estrellarse así de fuerte (g·cm/s), sí.
const BORDAZO = 3000;
// A esta distancia (cm) el rival está para un latigazo.
const CERCA = 13;
// Desde aquí, de 0 a 1, ya se le ve en la cara que se cae.
const APURO = 0.5;
const QUIEN = ["Tu", "Su"];
// Cada quien cuenta la suya: lo que hiciste tú y lo que te hizo el rival.
const DICE = {
  rebota: ["¡Topaste con pared!", "¡Ni te movió!"],
  acierta: ["¡Le caíste encima!", "¡Te picó!"],
  choca: ["¡Te la contestó!", "¡Se la contestaste!"],
};
// Robarle al menos esta parte de lo que da un golpe lleno ya se dice.
const ROBA = 0.5;

export const JALASTE = {
  corto: "Jalón corto: firme, con poco giro",
  bueno: "¡Buen jalón!",
  madre: "¡Con madre! Sale bravo y ladeado",
};
/** Qué parte de lo más que se roba le quitó ese golpe a quien lo recibió.
 * @type {(r: Ronda, a?: number) => number} */
const robo = ({ lados }, a = 1) => lados[a].encajo?.parte ?? 0;
/** Si un aviso de ese lado es contra ti: lo puedes contestar.
 * @type {(r: Ronda, quien: number) => boolean} */
const teAvisa = (r, quien) =>
  !!quien && !r.lados[0].fuera && esParaEl(r, 0, quien);
/** De qué lado se oye, de -1 a 1. @type {(p: { x: number }) => number} */
const lado = ({ x }) => x / BORDO.radio;

/**
 * @typedef {object} Oye
 * @property {Escena} vista
 * @property {Oido} oido
 * @property {(texto: string) => void} avisa
 * @property {() => void} marcador
 * @property {(s: number) => void} pausa   detiene la acción (s)
 * @property {(cual: Gesto) => void} toca  es momento de enseñar ese gesto
 * @property {(cual: Gesto) => void} salio
 */

/** Lo que se oye de un suceso, y de qué lado.
 * @type {(oido: Oido) => (r: Ronda, s: Suceso) => void} */
export const suenan = (oido) => (r, s) => {
  if (s.que === "golpe") {
    const { donde, fuerza, conA, conB } = s.golpe;
    const pica = conA === "punta" || conB === "punta";
    oido.golpea(fuerza, pica ? "punta" : "trompo", lado(donde));
  } else if (s.que === "bordo") oido.golpea(s.fuerza, "bordo", lado(s.donde));
  // Este suena con sus cerillos (puntaje.js).
  else if (s.que === "punto") return;
  else oido.suena(s, lado(r.lados[s.lado].trompo.pos));
};

/** @type {(on: Oye) => (r: Ronda, piezas: Piezas[], s: Suceso) => void} */
export function relata({ vista, oido, avisa, marcador, pausa, toca, salio }) {
  const oye = suenan(oido);
  // Lo que se hacen dos vecinos entre ellos se ve y se oye, pero ni se te dice ni
  // se siente: no te tocó a ti.
  /** Te quitaste de la que te iba a caer. */
  let quite = false;
  /** @type {(r: Ronda, quien: number, como: string, a?: number) => void} */
  function embestida(r, quien, como, a) {
    const { pos } = r.lados[quien].trompo;
    const mia = !quien || a === 0;
    const aviso = como === "avisa" && teAvisa(r, quien);
    if (aviso) siente("aviso");
    if (como === "avisa" || como === "sale") vista.arranca(pos);
    if (como === "avisa" && !quien) quite = !!r.lados[0].embiste?.quite;
    if (aviso && r.lados[0].planta < 1) toca("mantener");
    else if (como === "acierta" && !quien) {
      salio("latigazo");
      if (robo(r, a) > ROBA) avisa("¡Le robaste giro!");
    } else if (como === "falla" && !quien) {
      if (!quite) avisa("Embestida al aire");
    } else if (como === "rebota") {
      vista.jugada("rebota", pos);
      pausa(PAUSA.jugada);
      if (!mia) return;
      siente("rebota");
      avisa(DICE.rebota[Math.min(1, quien)]);
      if (quien) salio("mantener");
    }
  }
  /** @type {(r: Ronda, quien: number, como: string, a?: number) => void} */
  function picada(r, quien, como, a) {
    const { pos } = r.lados[quien].trompo;
    if (como === "avisa" && teAvisa(r, quien)) {
      quite = false;
      siente("chifla");
      if (amenazado(r, 0) === quien) toca("quitate");
    }
    if (como === "choca") {
      vista.jugada("choca", pos);
      pausa(PAUSA.jugada);
      if (quien && a !== 0) return;
      siente("rebota");
      avisa(DICE.choca[Math.min(1, quien)]);
      if (quien) salio("quitate");
      return;
    }
    if (como !== "acierta") {
      vista.arranca(pos);
      if (como === "falla" && !quien) avisa("Picaste en la tierra");
      if (como === "falla" && quien && quite) {
        quite = false;
        avisa("¡Te quitaste!");
        salio("quitate");
      }
      return;
    }
    vista.jugada("pica", pos);
    pausa(PAUSA.jugada);
    if (quien && a !== 0) return;
    siente("pica");
    avisa(DICE.acierta[Math.min(1, quien)]);
  }
  return (r, piezas, s) => {
    oye(r, s);
    vista.careo.siente(s);
    const dos = r.lados.length === 2;
    if (s.que === "golpe") {
      const { donde, fuerza, a, b } = s.golpe;
      vista.golpe(donde, fuerza);
      if (!a || !b) golpea(fuerza);
      if (fuerza > PAUSA.desde)
        pausa(PAUSA.dura * Math.min(1, fuerza / PAUSA.tope));
    } else if (s.que === "marca" || s.que === "rompe") {
      marcador();
      if (!dos && s.lado) return;
      siente(s.que);
      avisa(`${QUIEN[s.lado]} ${estado(s.lugar, piezas[s.lado][s.lugar])}`);
    } else if (s.que === "bordo") {
      if (s.fuerza < BORDAZO) return;
      vista.golpe(s.donde, s.fuerza);
      if (dos || !s.lado) golpea(s.fuerza, true);
    } else if (s.que === "asoma") {
      vista.asoma(r.lados[s.lado].trompo.pos);
      if (!s.lado) siente("asoma");
    } else if (s.que === "caida") siente("caida");
    else if (s.que === "embestida") embestida(r, s.lado, s.como, s.a);
    else if (s.que === "picada") picada(r, s.lado, s.como, s.a);
  };
}

/** Si ya se bambolea: lo mismo que se oye. @type {(l: Ronda["lados"][number]) => boolean} */
export const seCae = ({ lanzado, trompo: t }) =>
  lanzado && apuro(Math.abs(giro(t)), inclina(t)) > APURO;

/** Lo tienes cerca y nadie anda en otra cosa: buen momento para un latigazo.
 * @type {(r: Ronda) => boolean} */
export function estaCerca(r) {
  const [a] = r.lados;
  if (a.fuera || a.embiste || a.pica || a.aprieta) return false;
  return otros(r, 0).some((i) => {
    const b = r.lados[i];
    const lejos = largo(menos(a.trompo.pos, b.trompo.pos));
    return b.lanzado && !b.pica && lejos < CERCA;
  });
}

/** El raspado de cada quien, cuadro a cuadro, y lo que se oye de su estado: que
 * cayó en la tierra y que se clavó. Sin ronda, se callan. `como`: lo que cambia
 * cada lado ya acabada.
 * @type {(oido: Oido) => (r: Ronda | null, como: ReturnType<typeof cierres>["zumba"]) => void} */
export function zumbidos(oido) {
  /** @type {Ronda | null} */
  let de = null;
  const nuevos = (/** @type {number} */ n) =>
    lista(n, () => ({ piso: false, clavado: false }));
  let antes = nuevos(2);
  return (r, como) => {
    if (r && r !== de) antes = nuevos(r.lados.length);
    de = r;
    const van = antes.map((a, i) => {
      const l = r?.lados[i];
      // Quien salió se calla, y quedan los demás.
      if (!r || !l?.lanzado || l.fuera) return null;
      const { trompo: t } = l;
      const pan = lado(t.pos);
      const piso = !enElAire(t, r.mundo.relieve);
      if (!a.piso && piso) {
        a.piso = true;
        oido.suena({ que: "cae" }, pan);
      }
      const clavado = plantado(l);
      if (clavado && !a.clavado) {
        oido.suena({ que: "planta" }, pan);
        if (!i) siente("planta");
      }
      a.clavado = clavado;
      const anda = {
        giro: Math.abs(giro(t)),
        ladeo: inclina(t),
        corre: Math.hypot(t.vel.x, t.vel.z),
        piso,
        fuerza: 1,
        ...como(r, i),
      };
      return { de: l.armado, anda };
    });
    oido.zumba(van);
  };
}
/** Cómo suena y qué dice la cuerda. @type {(oido: Oido, zona: Zona) => string} */
export function jalaste(oido, zona) {
  siente(zona);
  oido.suena({ que: "jalon", como: zona });
  return JALASTE[zona];
}

const PASO = {
  detenido: "Se detuvo",
  rotura: "Se rompió",
  caida: "Se fue pa’ abajo",
};
/** Lo que se imprime en la caja del remate.
 * @type {(r: Ronda, p: PartidaDe, rival: string) => Dice} */
export function comoAcabo(r, p, rival) {
  const gano = r.gana === 0;
  const paso = PASO[r.motivo ?? "detenido"];
  const cayo = r.motivo === "caida";
  const cuenta = p.marcador.join(" – ");
  if (p.gana === null)
    return {
      gano,
      todo: false,
      titulo: gano ? ["¡Ganaste!"] : cayo ? ["¡Azotaste!"] : ["Se te", "apagó"],
      pie: `${paso} ${gano ? "el suyo" : "el tuyo"}`,
    };
  return {
    gano,
    todo: true,
    titulo: gano ? ["¡Te la", "llevaste!"] : ["Será a", "la otra"],
    // Con la partida acabada, la caída se sigue diciendo: es lo que se acaba de ver.
    pie: cayo
      ? `${paso} ${gano ? "el suyo" : "el tuyo"} · ${cuenta}`
      : gano
        ? `Ganaste la partida ${cuenta}`
        : `Ganó ${rival} ${[...p.marcador].reverse().join(" – ")}`,
  };
}
/** El final de la ronda (ADR 0023): se cae el que perdió, silencio, y la caja
 * de cerillos, que se ve, se oye y se siente a la vez.
 * @param {{ vista: Escena, oido: Oido }} on */
export function cierres({ vista, oido }) {
  let va = { t: 0, sobra: 0 };
  let dice = /** @type {Dice} */ ({ gano: true, todo: false });
  /** @type {(r: Ronda) => void} */
  function remata(r) {
    const { gano, todo } = dice;
    // Junto a tu trompo o, si ya te habían sacado, al que quedó girando.
    const mio = r.lados[0].fuera ? (r.gana ?? 0) : 0;
    const todos = r.lados.map((l) => l.trompo);
    vista.remate.sale(
      todos[mio].pos,
      todos[mio ? 0 : 1].pos,
      todos.filter((t) => t.dentro),
    );
    if (gano) siente(todo ? "ganaTodo" : "gana");
    else siente(todo ? "pierdeTodo" : "pierde");
    const [bien, mal] = todo ? ["partida", "adios"] : ["ronda", "perdida"];
    oido.suena({ que: "remate", como: gano ? bien : mal });
  }
  return {
    /** `cobros`: en la bolita, los puntos de cada lado en esta ronda.
     * @type {(r: Ronda, p: PartidaDe, rival: (i: number) => string, cobros: number[]) => void} */
    empieza(r, p, rival, cobros) {
      va = final(r);
      dice =
        r.lados.length > 2
          ? comoAcabaron(r, p, rival, cobros)
          : comoAcabo(r, p, rival(1));
      vista.remate.prepara(dice);
    },
    /** → lo que acaba de tocar. @type {(r: Ronda, dt: number) => Hora | null} */
    avanza(r, dt) {
      const hora = sigueFinal(r, va, dt, dice.todo);
      const { pos } = r.lados[ultimo(r, r.gana ?? 0)].trompo;
      const cayo = r.motivo === "caida";
      if (va.t < FINAL.lento) vista.mira(pos, cayo);
      if (hora === "tumba") {
        oido.suena({ que: cayo ? "azota" : "tumba" });
        if (cayo) vista.azota(pos);
      }
      if (hora === "remate") remata(r);
      return hora;
    },
    adelanta: () => adelanta(va),
    /** Cómo se oye un lado, si ya acabó. @type {(r: Ronda, i: number) => object} */
    zumba: (r, i) => (r.gana === null ? {} : suenaEnFinal(r, va, i)),
    letrero: () => [...dice.titulo, dice.pie].flat().join(" "),
  };
}
