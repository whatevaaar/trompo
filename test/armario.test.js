// Lo ganado en Tu trompo (ADR 0032): qué manda, cómo se ve y cómo se repara.
import assert from "node:assert/strict";
import test from "node:test";
import { elenco } from "../src/dibujo/rivales/vecinos.js";
import { armario, repetidas } from "../src/interfaz/armario.js";
import { seOye } from "../src/interfaz/hileras.js";
import { tuTrompo } from "../src/interfaz/mio.js";
import { eleccion } from "../src/interfaz/opciones.js";
import { recuerda } from "../src/interfaz/guardado.js";
import { estado } from "../src/partida/dano.js";
import { MANAS } from "../src/partida/manas.js";
import { pagos, precio, repara } from "../src/partida/taller.js";
import { escribe, lee } from "../src/piezas/cofre.js";
import { nueva } from "../src/piezas/coleccion.js";
import { COLORES, conTrofeos, pinta } from "../src/piezas/pinta.js";
import { pintaDe, VECINOS } from "../src/piezas/trofeos.js";

const REGLAS = { precio, pagos, repara };
const COLECCION = "trompo.coleccion";
const FICHA = {
  v: 1,
  semilla: 7,
  nombre: "Doña Mari",
  elige: {
    punta: "clavo",
    cuerpo: "alto",
    cabeza: "corona",
    mano: "zurda",
    rival: "experto",
  },
};
const g = (n, lugar, estado = 0, modelo = "bola") => ({
  id: `g${n}`,
  lugar,
  modelo,
  estado,
  origen: { vecino: "paloma", semilla: 100 + n },
  inicial: false,
});
/** Un aparato con eso guardado. `falla`: no deja guardar. */
function aparato(t, { ganadas, puestas, ficha = FICHA, falla = false } = {}) {
  const hay = new Map([["trompo.mio", JSON.stringify(ficha)]]);
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k) => hay.get(k) ?? null,
      setItem(k, v) {
        if (falla) throw new Error("lleno");
        hay.set(k, v);
      },
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
  const cambia = (ganadas, puestas = {}) => {
    const c = { ...nueva(), sigue: 99, ganadas };
    c.puestas = { ...c.puestas, ...puestas };
    hay.set(COLECCION, escribe(c));
  };
  if (ganadas) cambia(ganadas, puestas);
  const guardada = () => lee(hay.get(COLECCION)).coleccion;
  return { hay, cambia, guardada };
}
const trompo = () => tuTrompo(eleccion(recuerda(), ""), 7, REGLAS);

test("lo de antes pasa a la colección, y la ficha se queda con lo demás", (t) => {
  const { hay, guardada } = aparato(t);
  const mio = trompo();
  assert.deepEqual(mio.armario.armado(), {
    punta: "clavo",
    cuerpo: "alto",
    cabeza: "corona",
  });
  assert.equal(guardada().puestas.cuerpo, "inicial-cuerpo-alto");
  mio.guarda();
  const ficha = JSON.parse(hay.get("trompo.mio"));
  assert.deepEqual([ficha.semilla, ficha.nombre], [7, "Doña Mari"]);
  assert.deepEqual(ficha.elige, {
    mano: "zurda",
    rival: "experto",
    lugar: "patio",
    va: "mentis",
  });
  // La segunda vez ya manda la colección.
  assert.deepEqual(trompo().armario.armado(), mio.armario.armado());
});
test("ya con colección, lo que diga la ficha no cuenta", (t) => {
  aparato(t, { ganadas: [] });
  assert.equal(trompo().armario.armado().punta, "bola");
});
test("lo de una versión futura se juega y no se pisa, ni se pierde la ficha", (t) => {
  const { hay } = aparato(t);
  const futura = '{"v":2,"algo":"nuevo"}';
  hay.set(COLECCION, futura);
  const mio = trompo();
  assert.ok(mio.armario.pon("punta", "chata"));
  assert.ok(mio.armario.pon("cuerpo", "ancho"));
  assert.deepEqual(
    [mio.armario.armado().punta, mio.armario.armado().cuerpo],
    ["chata", "ancho"],
  );
  mio.guarda();
  assert.equal(hay.get(COLECCION), futura);
  assert.equal(JSON.parse(hay.get("trompo.mio")).elige.punta, "clavo");
});
test("sin dónde guardar, lo escogido dura lo que dure la página", (t) => {
  aparato(t, { falla: true });
  const suyo = armario(REGLAS);
  assert.ok(suyo.pon("punta", "chata"));
  assert.ok(suyo.pon("cabeza", "domo"));
  assert.deepEqual(suyo.armado(), {
    punta: "chata",
    cuerpo: "alto",
    cabeza: "domo",
  });
});
test("antes de cada acción se lee: otra pestaña pudo cambiarla", (t) => {
  const { cambia, guardada } = aparato(t, { ganadas: [g(1, "punta")] });
  const suyo = armario(REGLAS);
  cambia([g(1, "punta"), g(2, "punta")]);
  assert.ok(suyo.pon("punta", "g1"));
  assert.deepEqual(
    guardada().ganadas.map((e) => e.id),
    ["g1", "g2"],
  );
  cambia([g(2, "punta")]);
  assert.ok(!suyo.pon("punta", "g1"));
  assert.equal(suyo.cajon().dice, "Esa ya no la tienes");
  assert.equal(guardada().ganadas.length, 1);
});
test("la rota no se pone; la dañada dice cuánto falta", (t) => {
  aparato(t, {
    ganadas: [g(1, "punta", 3), g(2, "punta"), g(3, "cuerpo", 2, "alto")],
  });
  const suyo = armario(REGLAS);
  assert.ok(!suyo.pon("punta", "g1"));
  suyo.toca("punta", "g1");
  const { banca, dice } = suyo.cajon();
  assert.deepEqual([banca.piden, banca.sirven.length], [3, 1]);
  assert.equal(dice, "Te faltan 2 puntas repetidas");
  assert.ok(!suyo.empieza());
  suyo.toca("cuerpo", "g3");
  assert.equal(suyo.cajon().dice, "Te faltan 2 cuerpos repetidos");
  suyo.toca("punta", "g2");
  assert.equal(suyo.cajon().banca, null);
  assert.equal(repetidas("cabeza", 1), "1 cabeza repetida");
});
test("se paga una sola vez, con las que escogiste y al confirmar", (t) => {
  const antes = [g(1, "punta", 2), g(2, "punta"), g(3, "punta"), g(4, "punta")];
  const { guardada } = aparato(t, {
    ganadas: antes,
    puestas: { punta: "g1" },
  });
  const suyo = armario(REGLAS);
  suyo.toca("punta", "g1");
  assert.ok(suyo.empieza());
  assert.ok(!suyo.paga(), "sin escoger no pasa nada");
  for (const id of ["g2", "g3", "g4"]) suyo.aparta(id);
  assert.deepEqual(suyo.cajon().banca.van, ["g3", "g4"], "sale la primera");
  suyo.aparta("g3");
  assert.ok(!suyo.paga(), "falta una");
  assert.deepEqual(guardada().ganadas, antes, "nada se gasta sin confirmar");
  suyo.aparta("g2");
  assert.ok(suyo.paga());
  assert.deepEqual(
    guardada().ganadas.map((e) => [e.id, e.estado]),
    [
      ["g1", 0],
      ["g3", 0],
    ],
  );
  assert.equal(guardada().puestas.punta, "g1", "sigue puesta");
  assert.equal(suyo.cajon().dice, "¡Quedó como nueva!");
  assert.ok(!suyo.paga(), "no se cobra dos veces");
});
test("si otra pestaña gastó el pago, no se cobra nada", (t) => {
  const { cambia, guardada } = aparato(t, {
    ganadas: [g(1, "punta", 1), g(2, "punta")],
  });
  const suyo = armario(REGLAS);
  suyo.toca("punta", "g1");
  suyo.empieza();
  suyo.aparta("g2");
  cambia([g(1, "punta", 1), g(3, "punta")]);
  assert.ok(suyo.paga(), "se cierra");
  assert.deepEqual(
    guardada().ganadas.map((e) => e.id),
    ["g1", "g3"],
  );
  assert.equal(guardada().ganadas[0].estado, 1);
});

test("sin ganadas tu pinta es la tuya; con ellas, cada parte es de su origen", () => {
  const mia = { ...pinta(7), nombre: "Doña Mari" };
  assert.equal(conTrofeos(mia, {}), mia);
  const [punta, cuerpo, cabeza] = [11, 12, 13].map(pinta);
  const p = conTrofeos(mia, { punta, cuerpo, cabeza });
  assert.deepEqual([p.semilla, p.nombre, p.letra], [7, mia.nombre, mia.letra]);
  assert.equal(p.colores.tapa, cabeza.colores.tapa);
  assert.deepEqual([p.cono, p.madera], [punta.cono, punta.madera]);
  assert.deepEqual([p.adorno, p.palo], [cuerpo.adorno, cuerpo.madera]);
  // Lo que toca al nombre sale junto de una combinación que ya se lee.
  const { base, cara, filo } = p.colores;
  assert.ok(
    COLORES.some((c) => c.base === base && c.cara === cara && c.filo === filo),
  );
});
test("la ganada lleva el nombre de quien la traía; sin origen, siempre se ve igual", () => {
  assert.equal(pintaDe(g(1, "cuerpo")).nombre, "Paloma");
  const sin = { ...g(5, "cuerpo"), origen: null };
  assert.deepEqual(pintaDe(sin), pintaDe({ ...sin }));
  const dice = (e) => estado(e.lugar, e.estado);
  assert.equal(
    seOye(g(1, "cuerpo", 2, "panzon"), dice),
    "panzón, era de Paloma, cuerpo rajado",
  );
  assert.equal(seOye(sin, dice), "bola, ganada");
});
test("los nombres de los vecinos son los suyos, y sus ids los de sus mañas", () => {
  assert.deepEqual(Object.keys(VECINOS).sort(), Object.keys(MANAS).sort());
  assert.deepEqual(
    Object.values(VECINOS).sort(),
    Object.values(elenco)
      .flat()
      .map((f) => f.nombre)
      .sort(),
  );
});
