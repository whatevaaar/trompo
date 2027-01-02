// Lo que enseñan las pantallas de la campaña (ADR 0041): qué toca, qué se pide, qué se
// da y cómo se dice. Lo que se ve de verdad lo revisan los recorridos.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { conocido, elenco } from "../src/dibujo/rivales/vecinos.js";
import { armario } from "../src/interfaz/armario.js";
import { LLAVES, archivo } from "../src/interfaz/archivo.js";
import { seOye } from "../src/interfaz/blancos.js";
import {
  avisoDe,
  comoQuedo,
  danado,
  enDonde,
  globo,
  loQueDa,
  nota,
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
  pide,
  sena,
  termina,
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
import { estado } from "../src/partida/dano.js";
import { MANAS } from "../src/partida/manas.js";
import { CAMPANAS, CUADRA, conEstampa } from "../src/piezas/campanas.js";
import { ESCENARIOS } from "../src/piezas/escenarios.js";
import { activo, nuevo, pon } from "../src/piezas/juego.js";
import { escribe as guardaJuego } from "../src/piezas/lectura.js";
import { paraRivales } from "../src/piezas/pintado.js";
import { pintaDeTrompo } from "../src/piezas/sello.js";
import { VECINOS } from "../src/piezas/trofeos.js";

const SANAS = { punta: 0, cuerpo: 0, cabeza: 0 };
const { pasos } = CAMPANAS[CUADRA];
const bien = (r) => {
  assert.ok(r.ok, r.motivo);
  return r;
};
const entra = (j, cual) => {
  const contra = cual ? [cual.revancha] : pasoDe(j).contra;
  const mia = pide(j, cual)?.id ?? null;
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
/** Ya venció tantos pasos, arriesgando siempre que se puede. */
function hasta(n, semilla = 7) {
  let j = nuevo(semilla);
  for (let i = 0; i < n; i++) j = juega(conTodo(j), true).juego;
  return conTodo(j);
}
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
  // A Chícharo se llega sin nada que arriesgar; a los demás, con todo puesto.
  const c = camino(hasta(pasos.length));
  const ya = c.cuadros.filter((q) => q.contra.length === 1);
  assert.deepEqual(
    ya.map((q) => q.como),
    ["ya", ...Array.from({ length: 6 }, () => "dorada")],
  );
  assert.deepEqual(
    c.cuadros.filter((q) => q.revancha).map((q) => q.contra),
    [["chicharo"]],
  );
  assert.deepEqual([c.doradas, c.de, c.completa], [6, 7, false]);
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

test("antes de «¡Va!» se sabe qué arriesgas, qué ganas y de qué es la estampa", () => {
  const sola = frente(nuevo(7));
  assert.deepEqual([sola.pide, sola.dorada], [null, false]);
  assert.match(globo(sola), /no te pido nada/);
  assert.deepEqual(
    enJuego(sola).map((q) => q.dice),
    ["Ganas su cuerpo ancho", "y su estampa"],
  );
  const con = frente(hasta(1));
  assert.equal(con.pide.modelo, "ancho");
  assert.equal(globo(con), "«Si te gano, me quedo con tu cuerpo ancho.»");
  assert.deepEqual(
    enJuego(con).map((q) => q.dice),
    [
      "Arriesgas tu cuerpo ancho",
      "Ganas su punta chata",
      "y su estampa dorada",
    ],
  );
  const apuesta = { puesta: true, hay: true };
  assert.equal(
    nota(con, apuesta),
    "Si lo pierdes, te lo regresa cuando le ganes.",
  );
  // Con una guardada y sin ponérsela, se le dice para qué sirve.
  const sin = frente(juega(nuevo(7), true).juego);
  assert.equal(sin.pide, null);
  assert.match(nota(sin, { puesta: false, hay: true }), /dorada/);
  // En la junta nadie pide nada.
  const junta = frente(hasta(4));
  assert.deepEqual([junta.pide, junta.dorada], [null, false]);
  assert.deepEqual(
    enJuego(junta).map((q) => q.dice),
    ["Ganas pintura turquesa"],
  );
});

test("al perder dice quién se la quedó y cómo regresa; al ganarle, regresa", () => {
  const j = hasta(1);
  const r = juega(j, false, { cuerpo: 2 });
  const perdida = comoQuedo(r.cambio, ["clavo"], false);
  assert.equal(perdida.titulo, "Don Clavo se quedó con tu cuerpo");
  assert.equal(perdida.dice, "Gánale y te lo regresa como nuevo.");
  assert.deepEqual(
    cosasDe(r.cambio).map((c) => c.como),
    ["pierde"],
  );
  const f = frente(r.juego);
  assert.equal(f.tiene.modelo, "ancho");
  assert.ok(f.dorada, "la que él ya tiene también cuenta");
  assert.match(globo(f), /Aquí tengo tu cuerpo ancho/);
  const gana = juega(r.juego, true);
  assert.deepEqual(
    cosasDe(gana.cambio).map((c) => [c.da.que, c.como]),
    [
      ["pieza", "gana"],
      ["estampa", "gana"],
      ["pieza", "regresa"],
    ],
  );
  // Sin apuesta, perder no cuesta nada y se dice.
  const nada = juega(nuevo(7), false).cambio;
  assert.match(comoQuedo(nada, ["chicharo"], false).dice, /No perdiste nada/);
  assert.match(comoQuedo(nada, ["chicharo"], true).dice, /Lo golpeado/);
  // Se nombran todas las que se rompieron.
  for (const [rotas, dice] of [
    [["cabeza"], "Se te rompió la cabeza: se compone cuando ganes."],
    [
      ["punta", "cuerpo"],
      "Se te rompieron la punta y el cuerpo: se componen cuando ganes.",
    ],
    [
      ["punta", "cuerpo", "cabeza"],
      "Se te rompieron la punta, el cuerpo y la cabeza: se componen cuando ganes.",
    ],
  ])
    assert.equal(
      comoQuedo({ ...nada, rotas }, ["clavo", "paloma"], true).dice,
      dice,
    );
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

test("si además de la apostada se rompen otras, se dicen las dos cosas", () => {
  // Trae ganadas las tres, y con estos números Don Clavo pide la punta.
  const g = (id, lugar, modelo) => ({
    ...{ id, lugar, modelo, estado: 0, inicial: false },
    origen: { vecino: "seno", semilla: 1 },
  });
  const j = hasta(1);
  const mias = [
    g("g1", "punta", "bola"),
    g("g2", "cuerpo", "ancho"),
    g("g3", "cabeza", "corona"),
  ];
  const [t] = j.trompos;
  const puestas = { punta: "g1", cuerpo: "g2", cabeza: "g3" };
  const con = { ...j, ganadas: mias, trompos: [{ ...t, puestas }] };
  const { lugar } = pide(con);
  assert.equal(lugar, "punta");
  const queda = (dano) => {
    const { cambio } = juega(con, false, dano);
    return { ...cambio, ...comoQuedo(cambio, ["clavo"], true) };
  };
  const casos = [
    [{}, "Gánale y te la regresa como nueva."],
    [
      { cuerpo: 3 },
      "Se te rompió el cuerpo. Gánale: se compone y te regresa la punta.",
    ],
    [
      { cuerpo: 3, cabeza: 3 },
      "Se te rompieron el cuerpo y la cabeza. Gánale: se componen y te regresa la punta.",
    ],
    // La rota es la que se quedó: no se dice dos veces.
    [{ punta: 3 }, "Gánale y te la regresa como nueva."],
    [
      { punta: 3, cabeza: 3 },
      "Se te rompió la cabeza. Gánale: se compone y te regresa la punta.",
    ],
  ];
  for (const [dano, dice] of casos) {
    const q = queda(dano);
    assert.equal(q.titulo, "Don Clavo se quedó con tu punta");
    assert.equal(q.dice, dice);
    assert.ok(!q.rotas.includes("punta"));
  }
  // Y si se queda con el cuerpo, concuerda.
  const pierde = mias[1];
  assert.equal(
    comoQuedo({ gano: false, pierde, rotas: ["cabeza"] }, ["clavo"], true).dice,
    "Se te rompió la cabeza. Gánale: se compone y te regresa el cuerpo.",
  );
});

test("la última dorada en el paso 9 trae dos trompos, y cada uno se estrena aparte", () => {
  // A Chícharo se le saca la dorada con una pieza de antes.
  let j = { ...nuevo(7), iniciales: "nueve" };
  const g = { lugar: "punta", modelo: "clavo", estado: 0, inicial: false };
  j = { ...j, sigue: 2, ganadas: [{ id: "g1", ...g, origen: null }] };
  let ultimo = null;
  for (let i = 0; i < pasos.length; i++) {
    ultimo = juega(conTodo(j), true);
    j = ultimo.juego;
  }
  const llegan = ultimo.cambio.trompos.map((t) => estreno(j, t.id));
  assert.deepEqual(
    llegan.map((e) => e.deDoradas),
    [false, true],
  );
  const c = camino(j);
  assert.ok(c.completa && c.cuadros.every((q) => !q.revancha));
  assert.match(comoVa(c.cuadros[0], { ...c, van: [] }), /Puras doradas/);
});

test("a las revanchas no se va sin una ganada en juego", () => {
  const j = hasta(pasos.length);
  const cual = { revancha: "chicharo" };
  const f = frente(j, cual);
  assert.ok(f.revancha && f.dorada && !f.falta);
  assert.deepEqual(f.da, { que: "estampa", vecino: "chicharo", es: "dorada" });
  const pelon = {
    ...j,
    trompos: j.trompos.map((t, i) => (i ? t : nuevo(7).trompos[0])),
  };
  const sin = frente(pelon, cual);
  assert.equal(sin.falta, "falta-apostar");
  assert.match(
    nota(sin, { puesta: false, hay: true }),
    /^Ponte una punta o un cuerpo/,
  );
  // Contra quien ya dio la dorada, no hay.
  assert.equal(frente(j, { revancha: "clavo" }), null);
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
  assert.equal(queSigue({ ...ya, faltan: 1 }).dice, "Te falta 1 dorada");
  assert.equal(queSigue({ ...ya, faltan: 3 }).raspa, "Revancha");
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
  const va = { quien: "Don Clavo", pieza: "tu cuerpo ancho", van: "0 a 1" };
  assert.match(comoSePregunta(va, false).texto, /guardada. Van 0 a 1/);
  assert.match(comoSePregunta(va, true).texto, /se queda con tu cuerpo ancho/);
  assert.doesNotMatch(
    comoSePregunta({ ...va, pieza: "", van: "" }, true).texto,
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

// --- El taller ----------------------------------------------------------------
test("en el taller solo está lo que tienes, y dice por qué algo no se puede", () => {
  const vacio = armario(conJuego(nuevo(7)));
  const { iniciales, ganadas } = vacio.cajon();
  assert.deepEqual(iniciales, {
    punta: ["bola"],
    cuerpo: ["panzon"],
    cabeza: ["plana"],
  });
  assert.deepEqual(ganadas, []);
  assert.ok(!vacio.pon("punta", "clavo"), "esa no la tiene");

  const j = hasta(3);
  const a = armario(conJuego(j));
  const [ancho] = j.ganadas;
  assert.ok(a.pon("cuerpo", ancho.id) && a.trae("cuerpo", ancho.id));
  assert.equal(a.mirada(), `cuerpo:${ancho.id}`);
  const mal = {
    ...j,
    ganadas: j.ganadas.map((e, i) => ({ ...e, estado: i ? 1 : 3 })),
    trompos: nuevo(7).trompos,
  };
  const b = armario(conJuego(mal));
  assert.ok(!b.pon("cuerpo", ancho.id));
  assert.equal(b.cajon().dice, "Está roto: se compone cuando ganes");
  b.toca("punta", mal.ganadas[1].id);
  assert.equal(b.cajon().dice, "Se compone cuando ganes");

  const c = armario(conJuego(entra(j)));
  assert.ok(c.detenida() && !c.pon("cuerpo", "panzon"));
  assert.equal(c.cajon().dice, "Primero acaba con Paloma");
  // Lo que se quedó alguien se recuerda al abrir.
  const d = armario(conJuego(juega(j, false).juego));
  d.abre();
  assert.match(d.cajon().dice, /^Paloma tiene tu .+: gánale$/);
});
test("tu trompo se guarda en el juego nuevo y no toca lo de antes", () => {
  const a = aparato();
  const caja = archivo(7, a);
  const mio = tuTrompo(caja, () => "patio");
  const suyo = mio.pinta().nombre;
  assert.ok(mio.nombra("El Ñandú") && !mio.nombra("El Ñandú"));
  assert.ok(mio.otraMano() && mio.mano() === "zurda");
  assert.deepEqual(
    [mio.pinta().nombre, mio.deSuyo(), mio.nombre()],
    ["El Ñandú", suyo, "El Ñandú"],
  );
  assert.ok(mio.repinta(99));
  assert.deepEqual([...a.m.keys()], [LLAVES.juego]);
  const otra = tuTrompo(archivo(1, a), () => "patio");
  assert.deepEqual(otra.pinta(), mio.pinta());
});
test("con dos trompos se escoge con cuál, y el de familia no se repinta", () => {
  const mio = tuTrompo(conJuego(hasta(pasos.length)), () => "patio");
  assert.equal(mio.cuantos(), 2);
  assert.deepEqual(mio.orden().slice(0, 3), [0, 1, -1]);
  assert.ok(mio.mueve(1, 5) && mio.orden()[5] === 1);
  assert.ok(mio.otro() && !mio.sePinta() && !mio.repinta(5));
  assert.deepEqual(
    mio.enCaja().map((t) => t.activo),
    [false, true],
  );
  assert.ok(mio.otro() && mio.sePinta());
});
test("la ganada lleva el nombre de quien la traía, y se oye cómo está", () => {
  const [e] = hasta(1).ganadas;
  const como = (x) => estado(x.lugar, x.estado);
  assert.equal(seOye(e, como), "ancho, era de Chícharo");
  assert.equal(
    seOye({ ...e, estado: 2, origen: null }, como),
    "ancho, ganada, cuerpo rajado",
  );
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

test("la cabeza no se arriesga: nadie la pide y con ella no hay dorada", () => {
  const j = hasta(1);
  const domo = { id: "g9", lugar: "cabeza", modelo: "domo", estado: 0 };
  const g = { ...domo, inicial: false, origen: null };
  const [t] = nuevo(7).trompos;
  const puestas = { ...t.puestas, cabeza: "g9" };
  const con = { ...j, ganadas: [g], trompos: [{ ...t, puestas }] };
  const f = frente(con);
  assert.deepEqual([f.pide, f.dorada], [null, false]);
  assert.match(globo(f), /no te pido nada/);
});
test("la Azotea avisa antes de jugar, y más fuerte si traes algo ligero", () => {
  const de = (cuerpo) => avisoDe("azotea", cuerpo);
  assert.deepEqual(
    ["panzon", "alto", "ancho"].map((c) => de(c).ojo),
    [false, true, false],
  );
  assert.match(de("panzon").dice, /ligero sale volando: ponte algo pesado/);
  assert.match(de("alto").dice, /^Tu cuerpo alto aquí sale volando/);
  assert.match(de("ancho").dice, /tu cuerpo ancho aguanta/);
  for (const donde of ["patio", "carpinteria", "cancha"])
    assert.deepEqual(avisoDe(donde, "alto"), { dice: "", ojo: false });
});
