// Una partida de punta a punta (ADR 0038 y 0041): que se cobre una sola vez, con el
// daño de todas las rondas, y que lo guardado alcance para seguir.
import assert from "node:assert/strict";
import test from "node:test";
import { LLAVES, archivo } from "../src/interfaz/archivo.js";
import { tuTrompo } from "../src/interfaz/mio.js";
import { empieza, pide, sena, termina } from "../src/partida/campana.js";
import { susSemillas } from "../src/partida/cuadra.js";
import { MANOS } from "../src/partida/manos.js";
import { pelea } from "../src/pelea.js";
import { activo, nuevo, pon } from "../src/piezas/juego.js";
import { escribe } from "../src/piezas/lectura.js";
import { retas } from "../src/reta.js";

const SANAS = { punta: 0, cuerpo: 0, cabeza: 0 };
/** Contesta a todo y no hace nada. */
const nada = () =>
  new Proxy(() => nada(), {
    get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nada()),
  });
const armado = { punta: "clavo", cuerpo: "panzon", cabeza: "domo" };
const unaPelea = (on) =>
  pelea({
    vista: nada(),
    oido: nada(),
    tablero: nada(),
    rival: () => "Pinole",
    rand: () => 0.1,
    equipo: [armado, armado],
    suMano: () => MANOS.novato,
    zurda: () => false,
    relieve: () => undefined,
    escribe() {},
    avisa() {},
    ponFase() {},
    raja() {},
    cobra() {},
    anotada() {},
    luego() {},
    ...on,
  });
/** Acaba la ronda y, si falta otra, llega a ella. */
function ronda(reto, gana) {
  const r = reto.ronda();
  r.motivo = "detenido";
  r.gana = gana;
  reto.avanza("juega", 1 / 60);
  for (let i = 0; i < 240 && reto.ronda() === r; i++)
    reto.avanza("acabo", 1 / 60);
}
test("la pelea cobra una vez, antes del remate y con el daño de todas las rondas", () => {
  const pasos = [];
  const cobradas = [];
  const anotadas = [];
  const reto = unaPelea({
    ponFase: (f) => pasos.push(f),
    cobra(f) {
      cobradas.push(f);
      pasos.push("cobra");
    },
    anotada(a) {
      anotadas.push(structuredClone(a));
      pasos.push("anotada");
    },
    luego: () => pasos.push("luego"),
  });
  const entran = [{ punta: 1, cuerpo: 0, cabeza: 2 }, { ...SANAS }];
  reto.otraVez({ piezas: structuredClone(entran) });
  assert.deepEqual(reto.cuentas(), entran);
  // Se rompe en la primera: luego hay repuesto, pero la cuenta la recuerda.
  reto.partida().piezas[0].cabeza = 3;
  ronda(reto, 1);
  assert.deepEqual(pasos.slice(0, 3), ["lanza", "anotada", "acabo"]);
  const va = {
    marcador: [0, 1],
    abre: 1,
    piezas: [{ punta: 1, cuerpo: 0, cabeza: 0 }, SANAS],
    cuenta: [{ punta: 1, cuerpo: 0, cabeza: 3 }, SANAS],
  };
  assert.deepEqual(anotadas, [va]);
  assert.deepEqual(cobradas, [], "una ronda no es la partida");
  ronda(reto, 0);
  ronda(reto, 0);
  const mias = { punta: 1, cuerpo: 0, cabeza: 3 };
  assert.deepEqual(cobradas, [{ gano: true, mias }]);
  assert.equal(anotadas.length, 2, "la que decide no se anota: se cobra");
  assert.deepEqual(pasos.slice(-3), ["cobra", "acabo", "luego"]);
  // Cerrada después de la primera, sigue de ahí y cobra lo mismo.
  const otras = [];
  const sigue = unaPelea({ cobra: (f) => otras.push(f) });
  sigue.otraVez(structuredClone(va));
  assert.deepEqual(sigue.partida().marcador, [0, 1]);
  assert.deepEqual(sigue.cuentas(), va.cuenta);
  ronda(sigue, 0);
  ronda(sigue, 0);
  assert.deepEqual(otras, [{ gano: true, mias }]);
});

// --- Con lo guardado ------------------------------------------------------------
/** Venció a Chícharo y trae puesto el cuerpo que le ganó. */
function conAncho() {
  const j = nuevo(7);
  const va = empieza(j, susSemillas(j, ["chicharo"]), null).juego;
  const ya = termina(va, sena(va), { gano: true, mias: SANAS }).juego;
  return pon(ya, activo(ya).id, "cuerpo", ya.ganadas[0].id).juego;
}
/** Todo lo de una partida, sin pantalla, con ese juego guardado. */
function mesa(texto) {
  const hay = new Map(texto ? [[LLAVES.juego, texto]] : []);
  const estado = { falla: false };
  const caja = archivo(7, {
    getItem: (k) => hay.get(k) ?? null,
    setItem(k, v) {
      if (estado.falla) throw new Error("no cabe");
      hay.set(k, v);
    },
    removeItem: (k) => void hay.delete(k),
  });
  const mio = tuTrompo(caja, () => "patio");
  const pintas = [{ pinta: mio.pinta() }];
  const equipo = [mio.armario.armado(), mio.armario.armado()];
  const [careo, tallan] = [[], []];
  const vista = {
    limpia() {},
    careo: {
      llega: (q) => careo.push(q),
      pasa: () => careo.push("pasa"),
      quita() {},
    },
  };
  let reto = null;
  const reta = retas({
    archivo: caja,
    mio,
    vista,
    equipo,
    reto: () => reto,
    mesa: {
      pintas,
      viste() {},
      raja: (piezas) => tallan.push(piezas),
      deja() {
        equipo.length = Math.min(2, equipo.length);
        pintas.length = Math.min(2, pintas.length);
      },
    },
    tablero: { viste() {} },
    repinta: (i, p) => void (pintas[i] = { pinta: p }),
  });
  reto = unaPelea({
    equipo,
    suMano: (i) => reta.mano(i),
    cobra: (f) => reta.cobra(f),
    anotada: (a) => reta.anotada(a),
  });
  const guardado = () => JSON.parse(hay.get(LLAVES.juego));
  const entra = () => reta.entra(pide(caja.juego(), reta.cual())?.id ?? null);
  return {
    ...{ reta, reto, guardado, entra, estado, hay, careo, caja },
    ...{ tallan, pintas },
  };
}
const texto = () => escribe(conAncho());

test("se guarda al aceptar, en cada ronda y al final, y se cobra una vez", () => {
  const { reta, reto, guardado, entra } = mesa(texto());
  assert.ok(entra());
  assert.equal(guardado().partida.avance, null);
  assert.equal(reta.enJuego().pieza, "tu cuerpo ancho");
  reto.partida().piezas[0].cuerpo = 2;
  ronda(reto, 1);
  assert.deepEqual(guardado().partida.avance.marcador, [0, 1]);
  assert.equal(reta.enJuego().van, "0 a 1");
  ronda(reto, 1);
  const ya = guardado();
  assert.equal(ya.partida, null);
  assert.deepEqual(ya.ganadas, []);
  assert.equal(ya.campanas.cuadra.prendas[0].tiene, "clavo");
  assert.equal(reta.quedo().pierde.estado, 2);
  // Otra vez la misma señal ya no cobra nada.
  reta.cobra({ gano: true, mias: SANAS });
  assert.deepEqual(guardado(), ya);
});
test("al presentarse ya están sentados los que van a jugar, y se talla tu daño", () => {
  const { reta, entra, tallan, pintas } = mesa(
    escribe({
      ...conAncho(),
      ganadas: conAncho().ganadas.map((e) => ({ ...e, estado: 2 })),
    }),
  );
  reta.presenta(["clavo"]);
  assert.deepEqual(tallan, [[{ ...SANAS, cuerpo: 2 }, {}]]);
  // Si al entrar cambiaran, lo tallado se tiraría.
  const antes = structuredClone(pintas);
  assert.ok(entra());
  assert.deepEqual(pintas, antes);
});
test("cerrar y volver sigue de donde iba; rajarse cobra lo de antes de cerrar", () => {
  const antes = mesa(texto());
  antes.entra();
  antes.reto.partida().piezas[0].cuerpo = 3;
  ronda(antes.reto, 1);
  const ya = mesa(antes.hay.get(LLAVES.juego));
  assert.ok(ya.reta.sigue());
  assert.deepEqual(ya.careo, [["clavo"]]);
  assert.deepEqual(ya.reto.partida().marcador, [0, 1]);
  assert.equal(ya.reto.partida().piezas[0].cuerpo, 0, "con su repuesto");
  ya.reta.raja();
  assert.equal(ya.guardado().partida, null);
  assert.equal(ya.guardado().campanas.cuadra.prendas[0].pieza.estado, 3);
  assert.equal(ya.reta.recado(), "Don Clavo se quedó con tu cuerpo ancho");
  assert.equal(ya.reta.recado(), "", "se dice una vez");
});
test("la que cobró otra pestaña no se cobra dos veces", () => {
  const una = mesa(texto());
  una.entra();
  const otra = mesa(una.hay.get(LLAVES.juego));
  otra.reta.sigue();
  ronda(otra.reto, 0);
  ronda(otra.reto, 0);
  const ya = otra.hay.get(LLAVES.juego);
  una.hay.set(LLAVES.juego, ya);
  ronda(una.reto, 1);
  ronda(una.reto, 1);
  assert.equal(una.hay.get(LLAVES.juego), ya);
  assert.equal(una.reta.quedo(), null);
  assert.match(una.reta.recado(), /otra pestaña/);
});
test("si no se pudo guardar, la partida sigue, se cobra en la memoria y se dice", () => {
  const { reta, reto, entra, estado, caja } = mesa(texto());
  entra();
  estado.falla = true;
  ronda(reto, 0);
  assert.deepEqual(reto.partida().marcador, [1, 0]);
  ronda(reto, 0);
  assert.equal(reta.quedo().guardado, false);
  assert.equal(caja.juego().campanas.cuadra.paso, 2);
});
test("otra vez entra de una si no te piden nada; si te piden, primero se enseña", () => {
  const libre = mesa(escribe(nuevo(7)));
  libre.entra();
  ronda(libre.reto, 1);
  ronda(libre.reto, 1);
  assert.equal(libre.reta.otraVez(), false);
  assert.ok(libre.guardado().partida);
  const pedida = mesa(
    escribe({
      ...conAncho(),
      campanas: nuevo(7).campanas,
    }),
  );
  pedida.entra();
  // Pierde la que traía: ya no hay qué pedirle y entra de una.
  ronda(pedida.reto, 1);
  ronda(pedida.reto, 1);
  assert.equal(pedida.reta.otraVez(), false);
});
test("la rápida ni guarda ni gasta, con uno o con dos", () => {
  for (const enemigos of [1, 2]) {
    const j = conAncho();
    const mal = {
      ...j,
      ganadas: j.ganadas.map((e) => ({ ...e, estado: 2 })),
      rapida: { enemigos, nivel: "novato", donde: "cancha" },
    };
    const { reta, reto, hay } = mesa(escribe(mal));
    const antes = hay.get(LLAVES.juego);
    assert.equal(reta.prepara().length, enemigos);
    reta.rapida();
    assert.equal(reta.enJuego(), null);
    assert.ok(
      reto.cuentas().every((c) => c.cuerpo === 0),
      "entran sanos",
    );
    reta.cobra({ gano: true, mias: SANAS });
    reta.raja();
    assert.equal(reta.quedo(), null);
    reta.sale();
    assert.equal(hay.get(LLAVES.juego), antes);
  }
});
test("por gusto ni guarda ni gasta, y deja en paz la que quedó a medias", () => {
  const j = conAncho();
  const mal = { ...j, ganadas: j.ganadas.map((e) => ({ ...e, estado: 2 })) };
  const { reta, reto, hay, entra, tallan } = mesa(escribe(mal));
  entra();
  ronda(reto, 1);
  reta.sale();
  const antes = hay.get(LLAVES.juego);
  reta.escoge({ repite: 1 });
  reta.presenta(["chicharo"]);
  assert.deepEqual(tallan.at(-1), [{}, {}], "se ve sano");
  assert.ok(reta.entra(null));
  assert.ok(reta.porGusto());
  assert.equal(reta.enJuego(), null);
  assert.ok(reto.cuentas().every((c) => c.cuerpo === 0));
  ronda(reto, 0);
  ronda(reto, 0);
  assert.equal(reta.quedo(), null);
  assert.equal(reta.otraVez(), false);
  reta.raja();
  reta.sale();
  assert.equal(hay.get(LLAVES.juego), antes);
  // Y la pendiente sigue donde iba.
  reta.escoge({});
  assert.ok(reta.sigue());
  assert.deepEqual(reto.partida().marcador, [0, 1]);
});
test("se turnan: la que sigue en ese lugar es contra otros", () => {
  const j = {
    ...nuevo(7),
    rapida: { enemigos: 1, nivel: "novato", donde: "cancha" },
  };
  const { reta } = mesa(escribe(j));
  const salen = [0, 1, 2, 3].map(() => {
    const [quien] = reta.prepara();
    reta.rapida();
    reta.sale();
    return quien;
  });
  assert.deepEqual(salen, ["chispa", "cuete", "seno", "chispa"]);
});
