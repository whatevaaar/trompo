// La campaña, lo que se apuesta y la partida rápida (ADR 0038 y 0047): qué se gana, qué
// se va para siempre y que nadie se atore.
import assert from "node:assert/strict";
import test from "node:test";
import { azar } from "../src/base/rng.js";
import { cargaFamilias, trajeDe } from "../src/dibujo/familias/familias.js";
import { conocido } from "../src/dibujo/rivales/vecinos.js";
import {
  empieza,
  mesaDe,
  pasoDe,
  porGusto,
  sena,
  sigue,
  termina,
  tratoDe,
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
  elTuyo,
  escoge,
  estrena,
  inicialesDe,
  mueve,
  nombra,
  nuevo,
  pon,
  quita,
  repinta,
  terminada,
} from "../src/piezas/juego.js";
import { seConoce } from "../src/piezas/familias.js";
import { escribe, lee } from "../src/piezas/lectura.js";
import { paraDibujar } from "../src/piezas/pintado.js";
import { UNICOS } from "../src/piezas/unicos.js";
import { pintaDeTrompo, selloDe, sellosDe } from "../src/piezas/sello.js";

const { pasos } = CAMPANAS[CUADRA];
const TODAS = conEstampa(CAMPANAS[CUADRA]);
const CANICA = {
  nombre: "Canica 7",
  armado: { punta: "clavo", cuerpo: "ancho", cabeza: "corona" },
  familia: "atomicos",
  modelo: "canica-7",
};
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
  return vale(ok(empieza(j, semillas, tratoDe(j, cual).mia, cual)).juego);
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

test("la campaña de principio a fin, de siempre: dos pinturas, seis piezas y los trompos", () => {
  let j = nuevo(5);
  const gana = [];
  for (const [i, { contra, premio }] of pasos.entries()) {
    assert.equal(pasoDe(j).n, i + 1);
    assert.equal(tratoDe(j).mia, null, "el tuyo no se apuesta");
    const r = juega(j, true);
    ({ j } = r);
    gana.push(r.cambio);
    assert.equal(
      r.cambio.pintura,
      premio.que === "pintura" ? premio.cual : null,
    );
    assert.equal(r.cambio.termino, i === pasos.length - 1);
    const llegan = r.cambio.trompos.flatMap((t) => t.piezas);
    assert.equal(llegan.length, premio.que === "trompo" || !i ? 3 : 0);
    assert.equal(r.cambio.gana.length, premio.que === "pieza" ? 1 : 0);
    for (const e of [...r.cambio.gana, ...llegan])
      assert.equal(e.origen.vecino, contra[0]);
  }
  assert.deepEqual(j.pinturas, ["turquesa", "rosa"]);
  assert.equal(j.ganadas.length, 12);
  const suyo = j.trompos[2];
  assert.deepEqual(
    gana.at(-1).trompos.map((t) => t.id),
    [suyo.id],
  );
  assert.deepEqual(
    [suyo.nombre, suyo.familia, suyo.modelo],
    ["La Báscula", "merced", "bascula"],
  );
  assert.deepEqual(armadoDe(j, suyo), MANAS.seno.armado);
  assert.equal(j.caja[2], suyo.id);
  assert.equal(pasoDe(j), null);
  assert.equal(empieza(j, [1], null).motivo, "terminada");
  assert.ok(terminada(j, CUADRA));
});

const de = (j, modelo) => j.trompos.find((t) => t.modelo === modelo);
const conEse = (j, modelo) => ok(escoge(j, de(j, modelo).id)).juego;

test("Chícharo da el primero; con él se le gana el suyo a Don Clavo", () => {
  let r = juega(nuevo(5), true);
  const grillo = de(r.j, "grillo");
  assert.deepEqual(armadoDe(r.j, grillo), UNICOS.chicharo.armado);
  assert.equal(pintaDeTrompo(grillo).nombre, "El Grillo");
  const j = conEse(r.j, "grillo");
  assert.equal(tratoDe(j).mia, grillo.id);
  assert.equal(empieza(j, [1], null).motivo, "cambio-el-trato");
  const mesa = mesaDe(entra(j));
  assert.deepEqual(mesa.rivales[0].armado, UNICOS.clavo.armado);
  assert.equal(mesa.paso.nivel, "experto", "con su trompo en juego, en serio");
  assert.equal(mesaDe(entra(r.j)).paso.nivel, "novato", "sin él, como siempre");
  r = juega(j, true);
  assert.equal(r.cambio.trompos.length, 1);
  assert.ok(de(r.j, "yunque") && de(r.j, "grillo"), "te quedas con los dos");
  // Ya es tuyo: si se repite, él trae el de diario y va por gusto.
  assert.ok(porGusto(r.j, { repite: 2 }));
});
test("perder el que apostaste es para siempre, y sales con el tuyo", () => {
  const { j } = juega(nuevo(5), true);
  const r = juega(conEse(j, "grillo"), false, { cuerpo: 2 });
  assert.equal(r.cambio.pierde.trompo.modelo, "grillo");
  assert.equal(de(r.j, "grillo"), undefined);
  assert.equal(r.j.activo, elTuyo(r.j).id);
  assert.ok(!r.j.caja.includes(r.cambio.pierde.trompo.id));
  // Sus piezas se van con él; la que ganaste para el tuyo se queda.
  assert.deepEqual(
    r.j.ganadas.map((e) => e.modelo),
    ["ancho"],
  );
  assert.equal(pasoDe(r.j).n, 2, "perder repite el paso");
  // Ni Chícharo tiene otro, ni ganándole a Don Clavo regresa.
  assert.ok(porGusto(r.j, { repite: 1 }));
  const fin = juega(r.j, true);
  assert.deepEqual(fin.cambio.trompos, [], "sin apostar no hay trompo");
  assert.equal(fin.cambio.gana[0].modelo, "chata");
  assert.equal(fin.j.trompos.length, 1);
});
test("al vencido que todavía trae el suyo se regresa a jugárselo", () => {
  let { j } = juega(nuevo(5), true);
  ({ j } = juega(j, true));
  const cual = { repite: 2 };
  assert.ok(porGusto(j, cual), "con el tuyo va por gusto");
  j = conEse(j, "grillo");
  assert.ok(!porGusto(j, cual));
  const r = juega(j, true, {}, cual);
  assert.ok(de(r.j, "yunque"));
  assert.deepEqual(r.cambio.gana, [], "el premio del paso no se repite");
  assert.equal(pasoDe(r.j).n, 3);
  assert.ok(porGusto(entra(j), cual), "con otra a medias, por gusto");
});
test("los que no se desarman no pierden una pieza aunque se les rompa", () => {
  let { j } = juega(nuevo(5), true);
  for (let k = 0; k < 3; k++) ({ j } = juega(j, true));
  // La junta: nada de por medio.
  const r = juega(conEse(j, "grillo"), false, { cuerpo: ROTA });
  const t = activo(r.j);
  assert.equal(t.modelo, "grillo");
  assert.equal(danoDe(r.j, t).cuerpo, ROTA - 1);
  assert.deepEqual(r.cambio.rotas, []);
});

test("el daño dura entre intentos, la rota se quita y ganar compone todo", () => {
  let j = nuevo(5);
  for (let k = 0; k < 4; k++) ({ j } = juega(j, true));
  // La junta: no hay apuesta, pero el daño sí se queda.
  j = ponTodo(j);
  assert.equal(tratoDe(j).mia, null);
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

test("la partida se guarda, se reanuda y se cobra una sola vez", () => {
  let { j } = juega(nuevo(5), true);
  j = entra(conEse(j, "grillo"));
  const { id } = activo(j);
  assert.equal(empieza(j, [1], id).motivo, "hay-partida");
  for (const r of [
    pon(j, "t1", "cuerpo", "inicial-cuerpo-panzon"),
    escoge(j, "t1"),
    repinta(j, "t1", { base: "azul" }),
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
  assert.equal(r.cambio.pierde.trompo.id, id);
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

test("por gusto se repite a cualquiera ya vencido, y no es de la campaña", () => {
  const { j } = juega(nuevo(7), true);
  const cual = { repite: 1 };
  assert.deepEqual(pasoDe(j, cual).contra, ["chicharo"]);
  assert.equal(pasoDe(j, { repite: 2 }), null, "al que sigue no le ganas aún");
  assert.ok(porGusto(j, cual));
  assert.equal(empieza(j, [3], null, cual).ok, false, "ni se guarda");
});

test("nunca atorado: cientos de caminos al azar, y siempre se acaba", () => {
  for (let s = 0; s < 300; s++) {
    const r = azar(s);
    const una = (l) => l[Math.floor(r() * l.length)];
    let j = nuevo(s);
    const idos = new Set();
    const vuelta = (gano) => {
      const cuales = [undefined, { repite: 1 }, { repite: 2 }].filter(
        (c) => pasoDe(j, c) && !porGusto(j, c),
      );
      if (!cuales.length) return;
      const mas = Object.fromEntries(
        LUGARES.map((l) => [
          l,
          Math.max(danoDe(j, activo(j))[l], Math.floor(r() * 4)),
        ]),
      );
      const suyas = j.ganadas.filter((e) => !dondeAnda(j, e.id)?.modelo);
      const fin = juega(j, gano, mas, una(cuales));
      ({ j } = fin);
      if (fin.cambio.pierde) idos.add(fin.cambio.pierde.trompo.modelo);
      // Las piezas de El Renegado nunca se van; un trompo perdido nunca regresa.
      for (const e of suyas) assert.ok(j.ganadas.some((q) => q.id === e.id));
      for (const t of j.trompos) {
        assert.ok(!idos.has(t.modelo));
        assert.ok(LUGARES.every((l) => danoDe(j, t)[l] < ROTA));
      }
      assert.ok(j.trompos.includes(elTuyo(j)));
    };
    for (let k = 0; k < 25; k++) {
      if (r() < 0.3) j = ok(escoge(j, una(j.trompos).id)).juego;
      if (r() < 0.6) j = ponTodo(ok(escoge(j, elTuyo(j).id)).juego);
      if (r() < 0.5) j = ok(escoge(j, una(j.trompos).id)).juego;
      vuelta(r() < 0.45);
    }
    while (pasoDe(j)) ({ j } = juega(j, true));
    assert.ok(terminada(j, CUADRA));
  }
});
test("ni con un guardado descompuesto se queda todo roto sin poder componerse", () => {
  const j = hastaElFinal();
  const rotas = j.ganadas.map((e) => ({ ...e, estado: ROTA }));
  const { juego } = lee(escribe({ ...j, ganadas: rotas }), 1);
  assert.ok(juego.ganadas.every((e) => e.estado === 0));
});
test("lo guardado cuando se apostaban piezas: las que tenía un vecino regresan", () => {
  const { j } = juega(nuevo(5), true);
  const [ancho, ...resto] = j.ganadas;
  const viejo = {
    ...j,
    v: 2,
    ganadas: resto,
    campanas: {
      [CUADRA]: {
        paso: 1,
        prendas: [{ tiene: "clavo", pieza: ancho }],
        estampas: { chicharo: "normal" },
        completa: false,
      },
    },
  };
  const { juego, rescatado } = lee(JSON.stringify(viejo), 1);
  assert.equal(rescatado, false);
  assert.ok(juego.ganadas.some((e) => e.id === ancho.id));
  assert.deepEqual(juego.campanas[CUADRA], { paso: 1, suyos: [] });
  // A Chícharo se le puede ganar el suyo, aunque ya lo hubieras vencido.
  assert.ok(!porGusto(juego, { repite: 1 }));
  vale(juego);
});

// --- Las familias: de lo guardado a lo que se dibuja --------------------------
test("los trompos de premio existen, y uno desconocido se ve como del patio", async () => {
  const { premio } = pasos.at(-1);
  for (const t of [premio, ...Object.values(UNICOS)])
    assert.ok(seConoce(t), t.modelo);
  const j = hastaElFinal();
  const [mio, otro, suyo] = j.trompos;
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
    const con = vale({ ...j, trompos: [mio, otro, raro] });
    const leido = lee(escribe(con), 1).juego.trompos[2];
    assert.deepEqual(leido, raro);
    const p = pintaDeTrompo(leido);
    assert.deepEqual(p, paraDibujar(raro.pinta, raro.nombre));
    assert.equal(trajeDe(p), null);
    assert.equal(repinta(con, raro.id, { base: "azul" }).motivo, "arte-fijo");
  }
});

// --- Los trompos -------------------------------------------------------------
test("solo el tuyo se arma: los demás vienen completos y así se quedan", () => {
  const j = hastaElFinal();
  const [, t2] = j.trompos;
  const suya = t2.puestas.punta;
  assert.equal(pon(j, "t1", "punta", suya).motivo, "en-otro-trompo");
  assert.equal(quita(j, "t2", "punta").motivo, "no-se-desarma");
  assert.equal(pon(j, "t1", "cuerpo", suya).motivo, "otro-lugar");
  assert.equal(pon(j, "t9", "punta", suya).motivo, "no-existe");
  assert.equal(inicialesDe(j).length, 3);
});
test("el de una familia especial solo cambia de nombre y de mano", () => {
  const j = hastaElFinal();
  assert.equal(repinta(j, "t2", { base: "azul" }).motivo, "arte-fijo");
  assert.equal(
    ok(nombra(j, "t2", "  Mi   Grillo ")).juego.trompos[1].nombre,
    "Mi Grillo",
  );
});
test("la caja: doce lugares; las muestras ceden el suyo y un trompo nunca se pierde", () => {
  let j = nuevo(1);
  const muestras = ["m1", "m2", "m3", "m4", "m5", "m6", "m7"];
  j = { ...j, caja: ["t1", ...muestras, null, null, null, null] };
  for (let k = 0; k < 13; k++) j = estrena(j, CANICA, null, k);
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
  const sellos = sellosDe(j, j.trompos[2]);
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
