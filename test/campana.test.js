// La campaña, las revanchas y la partida rápida (ADR 0038): qué se gana, qué se
// queda, qué regresa y que nadie se atore ni pierda nada para siempre.
import assert from "node:assert/strict";
import test from "node:test";
import { azar } from "../src/base/rng.js";
import { cargaFamilias, trajeDe } from "../src/dibujo/familias/familias.js";
import { conocido } from "../src/dibujo/rivales/vecinos.js";
import {
  empieza,
  falta,
  mesaDe,
  pasoDe,
  pide,
  revanchas,
  sena,
  sigue,
  termina,
} from "../src/partida/campana.js";
import { ROTA, sanas } from "../src/partida/dano.js";
import { MANAS } from "../src/partida/manas.js";
import { MANOS } from "../src/partida/manos.js";
import { PUNTOS } from "../src/partida/puntos.js";
import { ENEMIGOS, entranSanos, estorba } from "../src/partida/rapida.js";
import {
  CAMPANAS,
  CUADRA,
  NIVELES,
  PUNTOS_JUNTA,
  conEstampa,
} from "../src/piezas/campanas.js";
import { LUGARES } from "../src/piezas/catalogo.js";
import { ESCENARIOS } from "../src/piezas/escenarios.js";
import {
  CAJA,
  activo,
  armadoDe,
  cajon,
  danoDe,
  dondeAnda,
  escoge,
  estrena,
  inicialesDe,
  mueve,
  nombra,
  nuevo,
  otraPinta,
  pon,
  quita,
  repinta,
  sinDorada,
  terminada,
} from "../src/piezas/juego.js";
import { seConoce } from "../src/piezas/familias.js";
import { escribe, lee } from "../src/piezas/lectura.js";
import { paraDibujar } from "../src/piezas/pintado.js";
import { pintaDeTrompo, selloDe, sellosDe } from "../src/piezas/sello.js";

const { pasos, doradas } = CAMPANAS[CUADRA];
const TODAS = conEstampa(CAMPANAS[CUADRA]);
const SIEMPRE = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
// Nada de lo que entra se puede modificar: congelado, truena si alguien lo intenta.
const hielo = (x) => {
  if (x && typeof x === "object" && !Object.isFrozen(x))
    Object.values(Object.freeze(x)).forEach(hielo);
  return x;
};
const ok = (r) => {
  assert.ok(r.ok, r.motivo);
  return r;
};
/** Lo que se guarda vuelve igual, siempre. */
const vale = (j) => {
  const r = lee(escribe(j), 1);
  assert.deepEqual(r.juego, j);
  assert.equal(r.rescatado, false);
  return hielo(j);
};
const entra = (j, cual) => {
  const paso = pasoDe(j, cual);
  const semillas = paso.contra.map((_, i) => 100 * paso.n + i);
  return vale(ok(empieza(j, semillas, pide(j, cual)?.id ?? null, cual)).juego);
};
const acaba = (j, gano, mas = {}) => {
  const [antes] = mesaDe(j).cuenta;
  const r = ok(termina(j, sena(j), { gano, mias: { ...antes, ...mas } }));
  return { j: vale(r.juego), cambio: r.cambio };
};
const juega = (j, gano, mas, cual) => acaba(entra(j, cual), gano, mas);
/** Se pone todo lo que pueda del cajón. */
const ponTodo = (j) => {
  let q = j;
  for (const e of cajon(j))
    if (e.estado !== ROTA) q = ok(pon(q, q.activo, e.lugar, e.id)).juego;
  return q;
};
const hastaElFinal = (con = (j) => j) => {
  let j = nuevo(5);
  while (pasoDe(j)) ({ j } = juega(con(j), true));
  return j;
};
/** Todas las piezas que hay, las tengas o te las tengan. */
const todas = (j) => [
  ...j.ganadas,
  ...j.campanas[CUADRA].prendas.map((p) => p.pieza),
];

test("los pasos concuerdan con los vecinos, los niveles y sus trompos", () => {
  assert.deepEqual(NIVELES, Object.keys(MANOS));
  assert.equal(PUNTOS_JUNTA, PUNTOS.gana);
  assert.deepEqual([...TODAS].sort(), Object.keys(MANAS).sort());
  const niveles = pasos.map((p) => NIVELES.indexOf(p.nivel));
  assert.deepEqual(
    niveles,
    niveles.toSorted((a, b) => a - b),
  );
  for (const { contra, donde, premio } of pasos) {
    assert.ok(ESCENARIOS[donde]);
    for (const v of contra) assert.ok(conocido(v));
    const suyo = MANAS[contra[0]].armado;
    if (premio.que === "pieza") assert.equal(premio.modelo, suyo[premio.lugar]);
    if (premio.que === "trompo") assert.deepEqual(premio.armado, suyo);
  }
});

test("la campaña de principio a fin, de siempre: dos pinturas, seis piezas y un trompo", () => {
  let j = nuevo(5);
  const gana = [];
  for (const [i, { contra, premio }] of pasos.entries()) {
    assert.equal(pasoDe(j).n, i + 1);
    assert.equal(pide(j), null, "puras de siempre: no hay apuesta");
    const r = juega(j, true);
    ({ j } = r);
    gana.push(r.cambio);
    assert.equal(
      r.cambio.pintura,
      premio.que === "pintura" ? premio.cual : null,
    );
    assert.equal(r.cambio.termino, i === pasos.length - 1);
    assert.equal(r.cambio.estampa?.es, contra[1] ? undefined : "normal");
    const llegan = r.cambio.trompos.flatMap((t) => t.piezas);
    assert.equal(llegan.length, premio.que === "trompo" ? 3 : 0);
    assert.equal(r.cambio.gana.length, premio.que === "pieza" ? 1 : 0);
    for (const e of [...r.cambio.gana, ...llegan])
      assert.equal(e.origen.vecino, contra[0]);
  }
  assert.deepEqual(j.pinturas, ["turquesa", "rosa"]);
  assert.equal(j.ganadas.length, 9);
  const suyo = j.trompos[1];
  assert.deepEqual(
    gana.at(-1).trompos.map((t) => t.id),
    [suyo.id],
  );
  assert.deepEqual(
    [suyo.nombre, suyo.familia, suyo.modelo],
    ["La Seño", "merced", "bascula"],
  );
  assert.deepEqual(armadoDe(j, suyo), MANAS.seno.armado);
  assert.equal(j.caja[1], suyo.id);
  assert.equal(pasoDe(j), null);
  assert.equal(empieza(j, [1], null).motivo, "terminada");
  assert.ok(terminada(j, CUADRA));
});

test("el vecino pide una, se la queda al perder y la regresa compuesta", () => {
  let { j } = juega(nuevo(5), true);
  const [ancho] = j.ganadas;
  j = ok(pon(j, "t1", "cuerpo", ancho.id)).juego;
  assert.equal(pide(j).id, ancho.id);
  assert.equal(pide(j).id, pide(j).id);
  assert.equal(empieza(j, [1], null).motivo, "cambio-el-trato");
  let r = juega(j, false, { cuerpo: 2 });
  assert.deepEqual(r.cambio.pierde, { ...ancho, estado: 2 });
  assert.equal(r.j.ganadas.length, 0);
  assert.deepEqual(armadoDe(r.j, activo(r.j)), SIEMPRE);
  assert.equal(pasoDe(r.j).n, 2, "perder repite el paso");
  // Con puras de siempre, sin apuesta; y ella sigue en juego.
  assert.equal(pide(r.j), null);
  r = juega(r.j, true);
  assert.deepEqual(r.cambio.regresan, [ancho]);
  assert.equal(r.cambio.gana[0].modelo, "chata");
  assert.deepEqual(r.cambio.estampa, {
    vecino: "clavo",
    es: "dorada",
    estrena: true,
  });
  assert.deepEqual(r.j.campanas[CUADRA].prendas, []);
});

test("el daño dura entre intentos, la rota se quita y ganar compone todo", () => {
  let j = nuevo(5);
  for (let k = 0; k < 4; k++) ({ j } = juega(j, true));
  // La junta: no hay apuesta, pero el daño sí se queda.
  j = ponTodo(j);
  assert.equal(pide(j), null);
  const antes = activo(j).puestas;
  let r = juega(j, false, { punta: 1, cuerpo: ROTA, cabeza: 2 });
  assert.equal(r.cambio.pierde, null);
  assert.deepEqual(r.cambio.rotas, ["cuerpo"]);
  const rota = r.j.ganadas.find((e) => e.id === antes.cuerpo);
  assert.equal(rota.estado, ROTA);
  assert.equal(activo(r.j).puestas.cuerpo, "inicial-cuerpo-panzon");
  assert.equal(pon(r.j, "t1", "cuerpo", rota.id).motivo, "rota");
  assert.deepEqual(danoDe(r.j, activo(r.j)), {
    punta: 1,
    cuerpo: 0,
    cabeza: 2,
  });
  // Una de siempre se daña en la pelea, pero la que sigue entra sana.
  r = juega(r.j, false, { cuerpo: 2 });
  assert.equal(danoDe(r.j, activo(r.j)).cuerpo, 0);
  r = juega(r.j, true);
  assert.ok(r.j.ganadas.every((e) => e.estado === 0));
});

test("quien ya jugaba conserva el modelo de la que se fue", () => {
  const { j } = juega({ ...nuevo(5), iniciales: "nueve" }, true);
  const puesto = ok(pon(j, "t1", "cuerpo", j.ganadas[0].id)).juego;
  const r = juega(puesto, false);
  assert.equal(activo(r.j).puestas.cuerpo, "inicial-cuerpo-ancho");
});

test("la partida se guarda, se reanuda y se cobra una sola vez", () => {
  let { j } = juega(nuevo(5), true);
  j = entra(ponTodo(j));
  assert.equal(empieza(j, [1], null).motivo, "hay-partida");
  const { id } = j.ganadas[0];
  for (const r of [
    pon(j, "t1", "cuerpo", "inicial-cuerpo-panzon"),
    escoge(j, "t1"),
    repinta(j, "t1", { base: "azul" }),
    otraPinta(j, "t1", 3),
  ])
    assert.equal(r.motivo, "hay-partida");
  ok(nombra(j, "t1", "Trueno"));
  const piezas = [{ punta: 0, cuerpo: 1, cabeza: 0 }, sanas()];
  const avance = { marcador: [0, 1], abre: 1, piezas, cuenta: piezas };
  const vieja = sena(j);
  const malos = [
    { ...avance, marcador: [0, 2] },
    { ...avance, marcador: [0, 0] },
    { ...avance, abre: 0 },
    { ...avance, piezas: [sanas(), sanas()] },
  ];
  for (const malo of malos)
    assert.equal(sigue(j, vieja, malo).motivo, "dano-invalido");
  const va = vale(ok(sigue(j, vieja, avance)).juego);
  assert.deepEqual(mesaDe(va).marcador, [0, 1]);
  assert.equal(sigue(va, vieja, avance).motivo, "otra-partida");
  const fin = { gano: false, mias: sanas() };
  assert.equal(termina(va, vieja, fin).motivo, "otra-partida");
  // El daño de la ronda de antes no se olvida.
  assert.equal(termina(va, sena(va), fin).motivo, "dano-invalido");
  const r = acaba(va, false);
  assert.deepEqual([r.cambio.pierde.id, r.cambio.pierde.estado], [id, 1]);
  assert.equal(termina(r.j, sena(va), fin).motivo, "sin-partida");
});
test("una junta a medias también se reanuda", () => {
  let j = nuevo(5);
  for (let k = 0; k < 4; k++) ({ j } = juega(j, true));
  j = entra(j);
  const tres = [sanas(), sanas(), sanas()];
  const avance = { marcador: [0, 2, 1], abre: 0, piezas: tres, cuenta: tres };
  assert.equal(empieza(nuevo(1), [1, 2], null).motivo, "rivales-invalidos");
  const va = vale(ok(sigue(j, sena(j), avance)).juego);
  assert.equal(mesaDe(va).rivales.length, 2);
});

test("con una ganada en juego contra todos, al terminar llegan los dos trompos", () => {
  // A Chícharo solo llega con algo quien ya jugaba.
  let j = estrena(nuevo(5), { ...doradas, familia: "patio" }, null, 1);
  j = ok(escoge(j, "t2")).juego;
  let r;
  while (pasoDe(j)) {
    r = juega(j, true);
    ({ j } = r);
  }
  // En orden: primero el de la campaña, cada uno con sus tres piezas.
  const [uno, dos] = r.cambio.trompos.map(({ id, piezas }) => {
    const t = j.trompos.find((q) => q.id === id);
    assert.deepEqual(
      piezas.map((e) => e.id),
      LUGARES.map((l) => t.puestas[l]),
    );
    return `${t.familia}/${t.modelo}`;
  });
  assert.deepEqual([uno, dos], ["merced/bascula", "atomicos/canica-7"]);
  assert.equal(r.cambio.trompos.length, 2);
  assert.deepEqual(revanchas(j), []);
  assert.ok(j.campanas[CUADRA].completa);
});

test("las revanchas: solo al terminar, solo sin dorada y siempre con una en juego", () => {
  const aMedias = juega(nuevo(5), true).j;
  assert.deepEqual(revanchas(aMedias), []);
  const de = (v) => ({ revancha: v });
  assert.equal(falta(aMedias, de("chicharo")), "no-hay-revancha");

  let j = hastaElFinal(ponTodo);
  // Como a Chícharo llegó sin nada, es la única que falta.
  assert.deepEqual(
    revanchas(j).map((r) => r.vecino),
    ["chicharo"],
  );
  assert.equal(falta(j, de("seno")), "no-hay-revancha");
  const [{ paso }] = revanchas(j);
  assert.deepEqual([paso.donde, paso.nivel], ["patio", "novato"]);
  for (const l of LUGARES) j = ok(quita(j, "t1", l)).juego;
  assert.equal(falta(j, de("chicharo")), "falta-apostar");
  assert.equal(empieza(j, [1], null, de("chicharo")).motivo, "falta-apostar");
  j = ponTodo(j);
  const puestas = activo(j).puestas;
  let r = juega(j, false, { punta: ROTA }, de("chicharo"));
  const { pierde } = r.cambio;
  assert.ok(Object.values(puestas).includes(pierde.id));
  // Reintenta con puras de siempre y nadie le pide otra.
  let q = r.j;
  for (const l of LUGARES) q = ok(quita(q, "t1", l)).juego;
  assert.equal(revanchas(q)[0].tiene.id, pierde.id);
  assert.equal(falta(q, de("chicharo")), null);
  assert.equal(pide(r.j, de("chicharo")), null);
  r = juega(q, false, {}, de("chicharo"));
  assert.equal(r.cambio.pierde, null);
  r = juega(r.j, true, {}, de("chicharo"));
  assert.deepEqual(r.cambio.regresan, [{ ...pierde, estado: 0 }]);
  assert.deepEqual(r.cambio.estampa, {
    vecino: "chicharo",
    es: "dorada",
    estrena: true,
  });
  // Siete doradas: el otro trompo, sin repetir el premio del paso.
  const [{ id, piezas }] = r.cambio.trompos;
  const suyo = r.j.trompos.find((t) => t.id === id);
  assert.deepEqual([suyo.familia, suyo.modelo], ["atomicos", "canica-7"]);
  assert.equal(piezas.length, 3);
  assert.deepEqual(r.cambio.gana, []);
  assert.equal(r.cambio.pintura, null);
  assert.equal(r.cambio.termino, false);
  assert.ok(r.j.ganadas.every((e) => e.estado === 0));
  assert.deepEqual(revanchas(r.j), []);
  assert.equal(falta(r.j, de("chicharo")), "no-hay-revancha");
});
test("cada vecino guarda la suya, y se regresa solo la de quien venciste", () => {
  let j = hastaElFinal();
  // Las del otro trompo también se pueden apostar, quitándoselas.
  for (const l of LUGARES) j = ok(quita(j, "t2", l)).juego;
  assert.equal(revanchas(j).length, 7);
  // Las cabezas no se piden: se ganan seis puntas y cuerpos para siete vecinos.
  const suya = {};
  const seis = TODAS.slice(0, 6);
  for (const v of seis) {
    j = ponTodo(j);
    const r = juega(j, false, {}, { revancha: v });
    suya[v] = r.cambio.pierde.id;
    ({ j } = r);
  }
  assert.equal(new Set(Object.values(suya)).size, 6);
  const quedan = cajon(ponTodo(j)).map((e) => e.lugar);
  assert.ok(quedan.every((l) => l === "cabeza"));
  // Con todas empeñadas, al séptimo no hay qué arriesgarle; a los otros seis se les
  // juega por la que ya tienen, y al regresar una ya se puede.
  const septimo = TODAS[6];
  const puede = () => !falta(ponTodo(j), { revancha: septimo });
  assert.ok(!puede());
  for (const v of seis.toReversed()) {
    const r = juega(j, true, {}, { revancha: v });
    assert.deepEqual(
      r.cambio.regresan.map((e) => e.id),
      [suya[v]],
    );
    ({ j } = r);
    assert.ok(puede());
  }
  ({ j } = juega(ponTodo(j), true, {}, { revancha: septimo }));
  assert.equal(j.trompos.length, 3);
});

test("ni con un vecino con varias prendas se atora, ni una cabeza entra a la apuesta", () => {
  // Ganada la junta, pierde todo lo que puede contra Doña Aguja, sin ganarle.
  let j = nuevo(5);
  for (let k = 0; k < 5; k++) ({ j } = juega(ponTodo(j), true));
  const pierde = [];
  for (let k = 0; k < 6; k++) {
    const r = juega(ponTodo(j), false);
    ({ j } = r);
    if (r.cambio.pierde) pierde.push(r.cambio.pierde);
  }
  assert.equal(pierde.length, 3);
  assert.ok(pierde.every((e) => e.lugar !== "cabeza"));
  // Ya no pide nada, pero las que tiene siguen en juego: ganarle es dorada.
  assert.equal(pide(ponTodo(j)), null);
  const r = juega(ponTodo(j), true);
  assert.equal(r.cambio.regresan.length, 3);
  assert.equal(r.cambio.estampa.es, "dorada");
});

// Jugando como sea: qué hay siempre se cuenta aparte.
test("por gusto se repite a cualquiera ya vencido, y no es de la campaña", () => {
  const { j } = juega(nuevo(7), true);
  const cual = { repite: 1 };
  assert.deepEqual(pasoDe(j, cual).contra, ["chicharo"]);
  assert.equal(pasoDe(j, { repite: 2 }), null, "al que sigue no le ganas aún");
  assert.equal(pide(ponTodo(j), cual), null, "no pide nada");
  assert.equal(empieza(j, [3], null, cual).ok, false, "ni se guarda");
});

test("nunca atorado: cientos de caminos al azar, y de cualquiera se completa todo", () => {
  for (let s = 0; s < 400; s++) {
    const r = azar(s);
    const una = (l) => l[Math.floor(r() * l.length)];
    let j = nuevo(s);
    if (s % 3 === 0) j = { ...j, iniciales: "nueve" };
    const hay = new Set();
    const dorado = new Set();
    // Con qué se puede jugar ahora. Nunca puede estar vacío si falta algo.
    const opciones = () =>
      pasoDe(j)
        ? [undefined]
        : revanchas(j)
            .filter((q) => !q.falta)
            .map((q) => ({ revancha: q.vecino }));
    const vuelta = (gano) => {
      if (!opciones().length) j = ponTodo(j);
      const cual = una(opciones());
      const mas = Object.fromEntries(
        LUGARES.map((l) => [
          l,
          Math.max(danoDe(j, activo(j))[l], Math.floor(r() * 4)),
        ]),
      );
      const fin = juega(j, gano, mas, cual);
      ({ j } = fin);
      const llegan = fin.cambio.trompos.flatMap((t) => t.piezas);
      for (const e of [...fin.cambio.gana, ...llegan]) hay.add(e.id);
      for (const v of TODAS) {
        const es = j.campanas[CUADRA].estampas[v];
        assert.ok(!dorado.has(v) || es === "dorada", "dejó de ser dorada");
        if (es === "dorada") dorado.add(v);
      }
      // Nada desaparece, y ninguna está en dos lados.
      const ids = todas(j).map((e) => e.id);
      assert.equal(new Set(ids).size, ids.length);
      assert.deepEqual(new Set(ids), hay);
      for (const t of j.trompos)
        assert.ok(LUGARES.every((l) => t.puestas[l] && danoDe(j, t)[l] < ROTA));
    };
    for (let k = 0; k < 25 && sinDorada(j, CUADRA).length; k++) {
      if (r() < 0.6) j = ponTodo(j);
      if (r() < 0.3) j = ok(quita(j, j.activo, una(LUGARES))).juego;
      if (r() < 0.2) j = ok(escoge(j, una(j.trompos).id)).juego;
      vuelta(r() < 0.45);
    }
    // Desde donde haya quedado, ganando se acaba.
    for (let k = 0; k < 20 && sinDorada(j, CUADRA).length; k++) vuelta(true);
    assert.deepEqual(sinDorada(j, CUADRA), []);
    assert.equal(j.trompos.length, 3);
    assert.equal(j.ganadas.length, 12);
    assert.ok(j.ganadas.every((e) => e.estado === 0));
  }
});
test("ni con un guardado descompuesto se queda todo roto sin poder componerse", () => {
  const j = hastaElFinal();
  const rotas = j.ganadas.map((e) => ({ ...e, estado: ROTA }));
  const puras = j.trompos.map((t) => ({
    ...t,
    puestas: nuevo(1).trompos[0].puestas,
  }));
  const { juego } = lee(escribe({ ...j, ganadas: rotas, trompos: puras }), 1);
  assert.ok(juego.ganadas.every((e) => e.estado === 0));
  assert.equal(falta(ponTodo(juego), { revancha: "chicharo" }), null);
});

// --- Las familias: de lo guardado a lo que se dibuja --------------------------
test("los trompos de premio existen, y uno desconocido se ve como del patio", async () => {
  const { premio } = pasos.at(-1);
  for (const t of [premio, doradas]) assert.ok(seConoce(t), t.modelo);
  const j = hastaElFinal();
  const [mio, suyo] = j.trompos;
  // Antes de bajar su arte ya se sabe qué es, y se ve como los de siempre.
  assert.equal(pintaDeTrompo(suyo).familia, "merced");
  assert.equal(trajeDe(pintaDeTrompo(suyo)), null);
  await cargaFamilias();
  // Sus piezas ganadas no lo repintan: su arte es fijo.
  assert.ok(trajeDe(pintaDeTrompo(suyo)));
  assert.equal(trajeDe(pintaDeTrompo(mio)), null);
  const sinNombre = { ...suyo, nombre: "" };
  assert.equal(pintaDeTrompo(sinNombre).nombre, "La Báscula");
  for (const raro of [
    { ...suyo, modelo: "romana" },
    { ...suyo, familia: "marcianos" },
    { ...suyo, familia: "toString" },
  ]) {
    const con = vale({ ...j, trompos: [mio, raro] });
    const leido = lee(escribe(con), 1).juego.trompos[1];
    assert.deepEqual(leido, raro);
    const p = pintaDeTrompo(leido);
    assert.deepEqual(p, paraDibujar(raro.pinta, raro.nombre));
    assert.equal(trajeDe(p), null);
    assert.equal(repinta(con, raro.id, { base: "azul" }).motivo, "arte-fijo");
  }
});

// --- Los trompos -------------------------------------------------------------
test("una ganada va en un solo trompo, y quitarla la regresa al cajón", () => {
  const j = hastaElFinal();
  const [, t2] = j.trompos;
  const suya = t2.puestas.punta;
  assert.equal(pon(j, "t1", "punta", suya).motivo, "en-otro-trompo");
  assert.equal(dondeAnda(j, suya).id, "t2");
  const q = ok(quita(j, "t2", "punta")).juego;
  assert.ok(cajon(q).some((e) => e.id === suya));
  ok(pon(q, "t1", "punta", suya));
  assert.equal(pon(j, "t1", "cuerpo", suya).motivo, "otro-lugar");
  assert.equal(pon(j, "t9", "punta", suya).motivo, "no-existe");
  // Una de siempre puede ir en varios.
  ok(pon(q, "t2", "cuerpo", "inicial-cuerpo-panzon"));
  assert.equal(inicialesDe(j).length, 3);
});
test("el de una familia especial solo cambia de nombre, de piezas y de mano", () => {
  const j = hastaElFinal();
  assert.equal(repinta(j, "t2", { base: "azul" }).motivo, "arte-fijo");
  assert.equal(otraPinta(j, "t2", 4).motivo, "arte-fijo");
  assert.equal(
    ok(nombra(j, "t2", "  Mi   Báscula ")).juego.trompos[1].nombre,
    "Mi Báscula",
  );
  ok(quita(j, "t2", "cuerpo"));
});
test("la caja: doce lugares; las muestras ceden el suyo y un trompo nunca se pierde", () => {
  let j = nuevo(1);
  const muestras = ["m1", "m2", "m3", "m4", "m5", "m6", "m7"];
  j = { ...j, caja: ["t1", ...muestras, null, null, null, null] };
  for (let k = 0; k < 13; k++) j = estrena(j, doradas, null, k);
  assert.equal(j.trompos.length, 14);
  assert.equal(new Set(j.caja).size, CAJA);
  assert.ok(j.caja.every((x) => x.startsWith("t")));
  const q = ok(mueve(j, 0, 5)).juego;
  assert.deepEqual([q.caja[0], q.caja[5]], [j.caja[5], "t1"]);
  for (const [a, b] of [
    [0, CAJA],
    [-1, 0],
    [0.5, 1],
  ])
    assert.equal(mueve(j, a, b).motivo, "lugar-invalido");
  assert.equal(lee(escribe(j), 1).juego.trompos.length, 14);
});
test("el sello dice de quién era; las de siempre no llevan", () => {
  const j = hastaElFinal();
  const sellos = sellosDe(j, j.trompos[1]);
  for (const l of LUGARES) assert.equal(sellos[l].nombre, "La Seño");
  assert.deepEqual(sellosDe(j, j.trompos[0]), {});
  assert.equal(selloDe({ ...j.ganadas[0], origen: null }), null);
});

// --- La rápida ---------------------------------------------------------------
test("la partida rápida: todos los lugares y niveles, y todos sanos", () => {
  for (const enemigos of ENEMIGOS)
    for (const nivel of NIVELES)
      for (const donde of Object.keys(ESCENARIOS)) {
        const r = { enemigos, nivel, donde };
        assert.equal(estorba(r), null);
        assert.deepEqual(
          entranSanos(r),
          Array.from({ length: enemigos + 1 }, sanas),
        );
      }
  const buena = { enemigos: 1, nivel: "novato", donde: "patio" };
  assert.equal(estorba({ ...buena, enemigos: 3 }), "enemigos-invalidos");
  assert.equal(estorba({ ...buena, nivel: "toString" }), "nivel-invalido");
  assert.equal(estorba({ ...buena, donde: "luna" }), "lugar-invalido");
});
