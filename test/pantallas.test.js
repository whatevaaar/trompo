// Lo que enseñan las pantallas de la campaña (ADR 0041): qué toca, qué se pide, qué se
// da y cómo se dice. Lo que se ve de verdad lo revisan los recorridos.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { conocido, elenco } from "../src/dibujo/rivales/vecinos.js";
import { LLAVES, archivo } from "../src/interfaz/archivo.js";
import {
  comoQuedo,
  danado,
  enDonde,
  globo,
  loQueDa,
} from "../src/interfaz/dichos.js";
import { tuTrompo } from "../src/interfaz/mio.js";
import { queSeDice } from "../src/interfaz/noticia.js";
import { comoVa } from "../src/interfaz/pantallas/cuadra.js";
import { queSigue } from "../src/interfaz/pantallas/inicio.js";
import { enJuego } from "../src/interfaz/pantallas/vecino.js";
import { comoSePregunta } from "../src/interfaz/salida.js";
import {
  empieza,
  mesaDe,
  pasoDe,
  sena,
  termina,
  tratoDe,
} from "../src/partida/campana.js";
import {
  camino,
  cosasDe,
  estreno,
  frente,
  pendiente,
  pintaDeVecino,
  susSemillas,
} from "../src/partida/cuadra.js";
import { MANAS } from "../src/partida/manas.js";
import { CAMPANAS, CUADRA, conEstampa } from "../src/piezas/campanas.js";
import { ESCENARIOS } from "../src/piezas/escenarios.js";
import { activo, escoge, nuevo, pon } from "../src/piezas/juego.js";
import { escribe as guardaJuego } from "../src/piezas/lectura.js";
import { paraRivales } from "../src/piezas/pintado.js";
import { pintaDeTrompo } from "../src/piezas/sello.js";
import { VOCES } from "../src/interfaz/voces.js";
import { VECINOS } from "../src/piezas/trofeos.js";

const SANAS = { punta: 0, cuerpo: 0, cabeza: 0 };
const { pasos } = CAMPANAS[CUADRA];
const bien = (r) => {
  assert.ok(r.ok, r.motivo);
  return r;
};
const entra = (j, cual) => {
  const { contra } = pasoDe(j, cual);
  const { mia } = tratoDe(j, cual);
  return bien(empieza(j, susSemillas(j, contra), mia, cual)).juego;
};
/** Juega una. → lo que contesta la regla */
function juega(j, gano, mias = {}, cual) {
  const va = entra(j, cual);
  return bien(termina(va, sena(va), { gano, mias: { ...SANAS, ...mias } }));
}
/** Se pone todo lo que ha ganado. */
const conTodo = (j) =>
  j.ganadas.reduce((va, e) => {
    const r = pon(va, activo(va).id, e.lugar, e.id);
    return r.ok ? r.juego : va;
  }, j);
/** Ya venció tantos pasos con el suyo, sin apostar. */
function hasta(n, semilla = 7) {
  let j = nuevo(semilla);
  for (let i = 0; i < n; i++) j = juega(conTodo(j), true).juego;
  return conTodo(j);
}
const conGrillo = (j) => escoge(j, "t2").juego;
/** Un aparato de mentiras, con lo que traiga guardado. */
function aparato(hay = {}) {
  const m = new Map(Object.entries(hay));
  return {
    m,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}
const conJuego = (j) => archivo(1, aparato({ [LLAVES.juego]: guardaJuego(j) }));

test("el camino sale de los datos, en su orden, y dice cómo va cada paso", () => {
  for (let n = 0; n <= pasos.length; n++) {
    const c = camino(hasta(n));
    assert.deepEqual(
      c.cuadros.map(({ contra, donde }) => ({ contra, donde })),
      pasos.map(({ contra, donde }) => ({ contra, donde })),
    );
    const como = c.cuadros.map((q) => q.como);
    assert.equal(como.indexOf("va"), n < pasos.length ? n : -1);
    assert.ok(como.slice(n + 1).every((q) => q === "falta"));
    assert.equal(c.terminada, n === pasos.length);
  }
  // Don Clavo todavía trae el suyo, hasta que se lo ganes.
  const traen = (j) =>
    camino(j).cuadros.flatMap((q) => (q.trae ? [q.trae.nombre] : []));
  assert.deepEqual(traen(nuevo(7)), ["El Grillo", "El Yunque"]);
  assert.deepEqual(traen(hasta(9)), ["El Yunque"]);
  assert.deepEqual(traen(juega(conGrillo(hasta(1)), true).juego), []);
});

test("lo que se enseña antes es lo que se gana: la misma pieza y del mismo color", () => {
  for (let n = 0; n < pasos.length; n++) {
    const j = hasta(n);
    const { da } = frente(j);
    const va = entra(j);
    for (const { vecino, semilla } of mesaDe(va).rivales) {
      assert.equal(pintaDeVecino(vecino, semilla).nombre, VECINOS[vecino]);
      assert.notEqual(
        pintaDeVecino(vecino, semilla).colores.base,
        paraRivales(pintaDeTrompo(activo(j))).colores.base,
      );
    }
    const { cambio } = bien(termina(va, sena(va), { gano: true, mias: SANAS }));
    if (da.que === "pieza") {
      const [{ lugar, modelo, origen }] = cambio.gana;
      assert.deepEqual(
        { lugar, modelo, origen },
        {
          lugar: da.pieza.lugar,
          modelo: da.pieza.modelo,
          origen: da.pieza.origen,
        },
      );
    } else if (da.que === "pintura") assert.equal(cambio.pintura, da.cual);
    else assert.equal(cambio.trompos.length, 1);
  }
});

test("los dos de una junta traen colores distintos entre sí y del tuyo", () => {
  for (let semilla = 1; semilla < 60; semilla++) {
    const j = { ...hasta(4, semilla) };
    const mia = paraRivales(pintaDeTrompo(activo(j))).colores.base;
    const bases = susSemillas(j, pasos[4].contra).map(
      (s, i) => pintaDeVecino(pasos[4].contra[i], s).colores.base,
    );
    assert.equal(new Set([mia, ...bases]).size, 3, `${mia} ${bases}`);
    assert.deepEqual(susSemillas(j, pasos[4].contra).length, 2);
  }
});

test("antes de «¡Va!» se ven los dos trompos; si apuestas, se sabe cuál", () => {
  const dice = (f) =>
    enJuego({ ...f, mio: { pinta: { nombre: "El mío" }, armado: {} } }).map(
      (q) => q.dice,
    );
  const j = hasta(1);
  const sin = frente(j);
  assert.deepEqual(dice(sin), ["El mío", "El Yunque"]);
  assert.equal(sin.mia, null);
  assert.equal(frente(conGrillo(j)).mia, "t2");
  // Quien todavía no tiene trompo que apostar enseña el premio del paso.
  assert.deepEqual(dice(frente(hasta(2))), ["Ganas su cuerpo alto"]);
  assert.deepEqual(dice(frente(hasta(4))), ["Ganas pintura turquesa"]);
  // Ya vencido: por gusto, o por su trompo si llevas con qué.
  const repite = { repite: 2 };
  assert.equal(frente(hasta(2), repite).gusto, true);
  assert.equal(frente(conGrillo(hasta(2)), repite).gusto, false);
});

test("al perder dice con cuál se quedó, y nada de que regresa", () => {
  const j = conGrillo(hasta(1));
  const r = juega(j, false, { cuerpo: 2 });
  const perdida = comoQuedo({ ...r.cambio, pierde: "El Grillo" }, ["clavo"]);
  assert.equal(perdida.titulo, "Don Clavo se quedó con El Grillo");
  assert.equal(perdida.dice, `«${VOCES.clavo.gana}»`);
  assert.deepEqual(
    cosasDe(r.cambio).map((c) => [c.da.que, c.da.nombre, c.como]),
    [["trompo", "El Grillo", "pierde"]],
  );
  const gana = juega(j, true);
  assert.deepEqual(
    cosasDe(gana.cambio).map((c) => [c.da.que, c.como]),
    [["pieza", "gana"]],
    "el trompo se estrena aparte",
  );
  const nada = { ...juega(nuevo(7), false).cambio, pierde: "" };
  assert.deepEqual(comoQuedo(nada, ["chicharo"]), {
    titulo: "Ganó Chícharo",
    dice: `«${VOCES.chicharo.gana}»`,
  });
  // Se nombran todas las que se rompieron.
  for (const [rotas, dice] of [
    [["cabeza"], "Se te rompió la cabeza."],
    [["punta", "cuerpo"], "Se te rompieron la punta y el cuerpo."],
    [
      ["punta", "cuerpo", "cabeza"],
      "Se te rompieron la punta, el cuerpo y la cabeza.",
    ],
  ])
    assert.equal(comoQuedo({ ...nada, rotas }, ["clavo", "paloma"]).dice, dice);
});

test("ningún encabezado de la página está vacío, y lo provisional nace escondido", () => {
  const html = fs.readFileSync(
    new URL("../index.html", import.meta.url),
    "utf8",
  );
  const titulos = [...html.matchAll(/<h[1-6]([^>]*)>([^<]*)</g)];
  assert.ok(titulos.length > 10);
  for (const [, cual, dice] of titulos) assert.ok(dice.trim(), cual);
  // Lo llena cada pantalla antes de enseñarse.
  for (const id of ["resultado", "vecino", "estreno"]) {
    const abre = html.slice(html.indexOf(`id="${id}"`)).split(">")[0];
    assert.match(abre, /\shidden\s*$/, id);
  }
  assert.match(html, /<dialog id="noticia" aria-labelledby="noticia-titulo">/);
});

test("el trompo que llega dice de quién era; el último es de la cuadra", () => {
  const uno = juega(nuevo(7), true);
  const [{ id }] = uno.cambio.trompos;
  assert.deepEqual(estreno(uno.juego, id), {
    nombre: "El Grillo",
    deQuien: "chicharo",
  });
  const fin = juega(hasta(8), true);
  const [suyo] = fin.cambio.trompos;
  assert.equal(estreno(fin.juego, suyo.id).deQuien, "");
});

test("del cuadro se dice quién es y qué trompo trae", () => {
  const dice = (j, n) => {
    const c = camino(j);
    return comoVa(c.cuadros[n - 1], { ...c, van: [], aMedias: 0 });
  };
  assert.equal(
    dice(hasta(1), 2),
    "Don Clavo, en la carpintería: trae El Yunque.",
  );
  assert.equal(dice(hasta(2), 2), "Don Clavo todavía trae El Yunque.");
  assert.match(dice(hasta(2), 1), /Ya le ganaste a Chícharo/);
  assert.equal(dice(nuevo(7), 2), "Más adelante: Don Clavo trae El Yunque.");
});

test("Inicio dice qué sigue, y lo que quedó a medias va primero", () => {
  const va = { contra: ["clavo"], van: [], terminada: false, faltan: 7 };
  assert.deepEqual(queSigue(va), { dice: "Te toca Don Clavo", raspa: "Jugar" });
  assert.equal(queSigue({ ...va, contra: ["seno"] }).dice, "Te toca La Seño");
  assert.equal(
    queSigue({ ...va, contra: ["clavo", "paloma"] }).dice,
    "Te toca la junta",
  );
  assert.deepEqual(queSigue({ ...va, van: [1, 0] }), {
    dice: "Don Clavo te espera: van 1 a 0",
    raspa: "Seguir",
  });
  const ya = { ...va, contra: [], terminada: true };
  assert.equal(queSigue({ ...ya, faltan: 1 }).dice, "Falta 1 trompo por ganar");
  assert.equal(queSigue({ ...ya, faltan: 3 }).raspa, "Jugar");
  assert.equal(queSigue({ ...ya, faltan: 0 }).raspa, "Jugar");
  const j = entra(hasta(1));
  assert.deepEqual(pendiente(j), {
    contra: ["clavo"],
    donde: "carpinteria",
    van: [0, 0],
  });
  assert.equal(pendiente(hasta(1)), null);
});

test("salir dice que se guarda, y rajarse, lo que cuesta", () => {
  assert.match(comoSePregunta(null, false).texto, /se pierde/);
  const va = { quien: "Don Clavo", trompo: "El Grillo", van: "0 a 1" };
  assert.match(comoSePregunta(va, false).texto, /guardada. Van 0 a 1/);
  assert.match(comoSePregunta(va, true).texto, /se queda con El Grillo/);
  assert.doesNotMatch(
    comoSePregunta({ ...va, trompo: "", van: "" }, true).texto,
    /se queda con/,
  );
});

test("a quien ya jugaba se le dice una vez qué cambió y qué apuesta se canceló", () => {
  const antes = { jugaba: true, cancelada: "clavo" };
  const [noticia] = queSeDice("mudado", antes, false);
  assert.match(noticia.dice.join(" "), /Don Clavo se canceló: nadie cobró/);
  assert.deepEqual(queSeDice(null, antes, true), []);
  assert.deepEqual(
    queSeDice("nuevo", { jugaba: false, cancelada: "" }, false),
    [],
  );
  assert.equal(queSeDice("sin-lugar", antes, false).length, 2);
  // Con lo de una versión futura no se promete nada.
  assert.equal(queSeDice("futuro", antes, false).length, 1);
  const sinApuesta = queSeDice("mudado", { ...antes, cancelada: "" }, false);
  assert.equal(sinApuesta[0].dice.length, 1);
});

test("los lugares y lo que se da se leen bien", () => {
  assert.deepEqual(Object.keys(ESCENARIOS).map(enDonde), [
    "en el patio",
    "en la carpintería",
    "en la cancha",
    "en la azotea",
  ]);
  assert.equal(loQueDa({ que: "pintura", cual: "rosa" }), "pintura rosa");
  assert.equal(
    danado({ punta: 2, cuerpo: 1, cabeza: 0 }),
    "punta rajada, cuerpo marcado",
  );
  assert.equal(danado(), "");
});

// --- Lo tuyo ------------------------------------------------------------------
test("tu trompo se guarda en el juego nuevo y no toca lo de antes", () => {
  const a = aparato();
  const caja = archivo(7, a);
  const mio = tuTrompo(caja, () => "patio");
  const suyo = mio.pinta().nombre;
  assert.ok(mio.nombra("El Ñandú") && !mio.nombra("El Ñandú"));
  assert.equal(mio.lado(), 1);
  assert.ok(mio.enreda(-1) && mio.lado() === -1);
  assert.deepEqual(
    [mio.pinta().nombre, mio.deSuyo(), mio.nombre()],
    ["El Ñandú", suyo, "El Ñandú"],
  );
  assert.ok(mio.repinta({ adorno: "sol" }) || mio.repinta({ adorno: "ojo" }));
  assert.deepEqual([...a.m.keys()], [LLAVES.juego]);
  const otra = tuTrompo(archivo(1, a), () => "patio");
  assert.deepEqual(otra.pinta(), mio.pinta());
});
test("con dos trompos se escoge con cuál, y el de familia no se repinta", () => {
  const mio = tuTrompo(conJuego(hasta(pasos.length)), () => "patio");
  assert.equal(mio.cuantos(), 3);
  assert.deepEqual(mio.orden().slice(0, 4), [0, 1, 2, -1]);
  assert.ok(mio.mueve(1, 5) && mio.orden()[5] === 1);
  assert.ok(mio.otro() && !mio.sePinta() && !mio.repinta({ adorno: "sol" }));
  assert.deepEqual(
    mio.enCaja().map((t) => t.activo),
    [false, true, false],
  );
  assert.ok(mio.elMio() && mio.sePinta());
});
test("los nombres de los vecinos son los suyos, y sus ids los de sus mañas", () => {
  const todos = Object.values(elenco).flat();
  assert.deepEqual(
    Object.fromEntries(todos.map((f) => [f.mana, f.nombre])),
    Object.fromEntries(Object.entries(VECINOS)),
  );
  for (const v of conEstampa(CAMPANAS[CUADRA]))
    assert.ok(conocido(v) && MANAS[v], v);
});

test("los siete tienen voz, y nadie explica el juego", () => {
  assert.deepEqual(Object.keys(VOCES).sort(), Object.keys(VECINOS).sort());
  const regla =
    /\b(punta|cuerpo|cabeza|pieza|estampa|taller|apuesta|te gano|gánale|gáname)\b/i;
  for (const [quien, voz] of Object.entries(VOCES))
    for (const dice of Object.values(voz)) {
      assert.ok(dice, quien);
      assert.doesNotMatch(dice, regla, quien);
    }
  assert.match(globo(["clavo"]), /^«.+»$/);
  assert.equal(globo(["clavo", "paloma"]), "");
});
