import assert from "node:assert/strict";
import test from "node:test";
import { azar, una } from "../src/base/rng.js";
import {
  guardaColeccion,
  recuerda,
  recuerdaCaja,
  recuerdaColeccion,
} from "../src/interfaz/guardado.js";
import { GRUPOS } from "../src/interfaz/opciones.js";
import {
  antojo,
  apuesta,
  danoDe,
  deshace,
  desdeDonde,
  peor,
  sigue,
  termina,
} from "../src/partida/apuesta.js";
import { ROTA, sanas } from "../src/partida/dano.js";
import { anota, partida } from "../src/partida/partida.js";
import { gana } from "../src/partida/regalo.js";
import { PRECIO, pagos, precio, repara } from "../src/partida/taller.js";
import { LUGARES, armados } from "../src/piezas/catalogo.js";
import { escribe, lee } from "../src/piezas/cofre.js";
import {
  INICIALES,
  LIMITE,
  armadoDe,
  busca,
  ejemplares,
  escoge,
  estaPuesta,
  idInicial,
  nueva,
  pon,
  puestas,
  recibe,
} from "../src/piezas/coleccion.js";

const BOLA = { lugar: "punta", modelo: "bola", estado: 0 };
const PIEZAS = {
  punta: { modelo: "clavo", estado: 0 },
  cuerpo: { modelo: "ancho", estado: 1 },
  cabeza: { modelo: "domo", estado: 2 },
};
const RIVAL = { vecino: "tona", semilla: 35, piezas: PIEZAS };
const CANCHA = { donde: "azotea", nivel: "experto" };
const SUYA = { vecino: "tona", semilla: 35 };
const fin = (gano, mias = {}, suyas = {}) => ({
  gano,
  mias: { ...sanas(), ...mias },
  suyas: { punta: 0, cuerpo: 1, cabeza: 2, ...suyas },
});
// Nada de lo que entra se puede modificar: congelado, truena si alguien lo intenta.
const hielo = (x) => {
  if (x && typeof x === "object")
    Object.values(Object.freeze(x)).forEach(hielo);
  return x;
};
const bien = (r) => {
  assert.ok(r.ok, r.motivo);
  return hielo(r.coleccion);
};
const mal = (r, motivo) => assert.deepEqual(r, { ok: false, motivo });
const con = (...estados) =>
  estados.reduce(
    (c, estado) => bien(recibe(c, { ...BOLA, estado })),
    hielo({ ...nueva(), regalaron: ["tona"] }),
  );
const reta = (c, quiero = "punta") => bien(apuesta(c, RIVAL, quiero, CANCHA));
const acaba = (c, f) => termina(c, f, () => 0);
const ids = (c) => c.ganadas.map((e) => e.id);

/** Lo que siempre es cierto, pase lo que pase. */
function sano(c) {
  const todos = [...ejemplares(c), ...c.espera];
  assert.equal(new Set(todos.map((e) => e.id)).size, todos.length);
  assert.deepEqual(ejemplares(c).slice(0, INICIALES.length), INICIALES);
  assert.ok(c.ganadas.length <= LIMITE);
  if (c.espera.length) assert.equal(c.ganadas.length, LIMITE);
  for (const e of [...c.ganadas, ...c.espera]) {
    assert.ok(Number(e.id.slice(1)) < c.sigue);
    assert.ok(e.estado >= 0 && e.estado <= ROTA && !e.inicial);
  }
  puestas(c).forEach((e, i) => {
    assert.equal(e.lugar, LUGARES[i]);
    assert.notEqual(e.estado, ROTA);
  });
  assert.equal(new Set(c.regalaron).size, c.regalaron.length);
  if (c.reta) assert.ok(estaPuesta(c, c.reta.mia) && !c.espera.length);
}

test("el juego inicial trae una de cada modelo y arma los 27", () => {
  assert.equal(INICIALES.length, 9);
  for (const a of armados()) {
    let c = nueva();
    for (const l of LUGARES) c = bien(pon(c, l, idInicial(l, a[l])));
    assert.deepEqual(armadoDe(c), a);
  }
});
test("se empieza con lo mismo que en el taller, o con lo que traías", () => {
  const { punta, cuerpo, cabeza } = Object.fromEntries(
    GRUPOS.taller.map((g) => [g.id, g.inicial]),
  );
  assert.deepEqual(armadoDe(nueva()), { punta, cuerpo, cabeza });
  const mio = { punta: "clavo", cuerpo: "no-existe", mano: "zurda" };
  assert.deepEqual(armadoDe(nueva(mio)), { punta: "clavo", cuerpo, cabeza });
});
test("dos iguales son dos ejemplares", () => {
  assert.deepEqual(ids(con(0, 0)), ["g1", "g2"]);
});
test("solo se pone lo que es tuyo, de su lugar y sin romper", () => {
  const c = con(0, ROTA);
  assert.equal(bien(pon(c, "punta", "g1")).puestas.punta, "g1");
  mal(pon(c, "punta", "g2"), "rota");
  mal(pon(c, "punta", "g9"), "no-existe");
  mal(pon(c, "cuerpo", "g1"), "otro-lugar");
  mal(recibe(c, { ...BOLA, modelo: "constructor" }), "pieza-invalida");
  mal(recibe(c, { ...BOLA, estado: 1.5 }), "pieza-invalida");
});

test("con puras iniciales no hay apuesta", () => {
  mal(apuesta(con(0), RIVAL, "punta", CANCHA), "puras-iniciales");
});
test("el rival escoge cualquiera de las ganadas puestas, nunca una inicial", () => {
  let c = bien(recibe(con(0), { ...BOLA, lugar: "cuerpo", modelo: "alto" }));
  c = bien(pon(bien(pon(c, "punta", "g1")), "cuerpo", "g2"));
  const escogidas = new Set();
  for (let i = 0; i < 50; i++)
    escogidas.add(
      bien(apuesta(c, { ...RIVAL, vecino: `v${i}` }, "punta", CANCHA)).reta.mia,
    );
  assert.deepEqual(escogidas, new Set(["g1", "g2"]));
});
test("a cada vecino se le antoja siempre la misma, y cambiar otra no lo quita", () => {
  const modelos = { punta: "bola", cuerpo: "alto", cabeza: "domo" };
  let c = nueva();
  for (const lugar of LUGARES)
    for (let i = 0; i < 2; i++)
      c = bien(recibe(c, { lugar, modelo: modelos[lugar], estado: i }));
  const par = {
    punta: ["g1", "g2"],
    cuerpo: ["g3", "g4"],
    cabeza: ["g5", "g6"],
  };
  for (const l of LUGARES) c = bien(pon(c, l, par[l][0]));
  const veces = new Map();
  for (const vecino of Array.from({ length: 300 }, (_, i) => `v${i}`)) {
    const mia = antojo(c, vecino);
    assert.equal(antojo(lee(escribe(c)).coleccion, vecino).id, mia.id);
    veces.set(mia.id, (veces.get(mia.id) ?? 0) + 1);
    // Ponerse una inicial en otro lugar tampoco cambia el antojo.
    for (const l of LUGARES.filter((l) => l !== mia.lugar)) {
      const otra = bien(pon(c, l, idInicial(l, modelos[l])));
      assert.equal(antojo(otra, vecino).id, mia.id);
    }
  }
  // No hay una que nadie quiera.
  assert.equal(veces.size, 3);
  assert.ok(
    [...veces.values()].every((n) => n > 60),
    [...veces].join(" "),
  );
  assert.equal(antojo(nueva(), "v1"), undefined);
});
test("la reta guarda dónde y a qué nivel; sin eso no empieza", () => {
  const c = bien(pon(con(0), "punta", "g1"));
  for (const mala of [
    undefined,
    {},
    { ...CANCHA, donde: "luna" },
    { donde: "patio" },
  ])
    mal(apuesta(c, RIVAL, "punta", mala), "sin-cancha");
  const d = JSON.parse(escribe(reta(c)));
  assert.equal(lee(JSON.stringify(d)).coleccion.reta.donde, "azotea");
  d.reta.donde = "constructor";
  assert.equal(lee(JSON.stringify(d)).coleccion.reta, null);
});
test("un rival que no se entiende o trae algo roto no apuesta", () => {
  const c = bien(pon(con(0), "punta", "g1"));
  const ve = (cambio, quiero = "punta") =>
    apuesta(c, { ...RIVAL, ...cambio }, quiero, CANCHA);
  const punta = (p) => ve({ piezas: { ...PIEZAS, punta: p } });
  mal(punta({ modelo: "clavo", estado: ROTA }), "rival-invalido");
  mal(punta({ modelo: "laser", estado: 0 }), "rival-invalido");
  mal(punta(undefined), "rival-invalido");
  mal(ve({ vecino: "" }), "rival-invalido");
  mal(ve({ semilla: 0.5 }), "rival-invalido");
  mal(ve({}, "mano"), "pieza-invalida");
});
test("ganar se lleva la que escogiste, rota si la rompiste, y el daño se queda", () => {
  const c = reta(bien(pon(con(0), "punta", "g1")), "cuerpo");
  const g = bien(acaba(c, fin(true, { punta: 1, cuerpo: 2 }, { cuerpo: 3 })));
  assert.deepEqual(
    g.ganadas.map(({ id, modelo, estado }) => [id, modelo, estado]),
    [
      ["g1", "bola", 1],
      ["g2", "ancho", ROTA],
    ],
  );
  assert.deepEqual(g.ganadas[1].origen, SUYA);
  mal(acaba(g, fin(true)), "sin-reta");
});
test("perder entrega solo la apostada y su lugar lo toma la inicial igual", () => {
  const c = reta(bien(pon(con(1, 1), "punta", "g2")));
  const p = bien(acaba(c, fin(false, { punta: 1 })));
  assert.deepEqual(ids(p), ["g1"]);
  assert.equal(p.puestas.punta, "inicial-punta-bola");
});
test("la que se rompe ganando se queda, rota y fuera del trompo", () => {
  const c = reta(bien(pon(con(2), "punta", "g1")));
  const g = bien(acaba(c, fin(true, { punta: ROTA })));
  assert.equal(busca(g, "g1").estado, ROTA);
  assert.equal(g.puestas.punta, "inicial-punta-bola");
});
test("una pelea no compone piezas", () => {
  const c = reta(bien(pon(con(2), "punta", "g1")), "cuerpo");
  mal(acaba(c, fin(true)), "dano-invalido");
  mal(acaba(c, fin(true, { punta: 2 }, { cuerpo: 0 })), "dano-invalido");
  mal(acaba(c, fin(true, { punta: 4 })), "dano-invalido");
  mal(acaba(c, fin(true, { punta: NaN })), "dano-invalido");
});
test("a media reta no se cambia, no se repara y no se empieza otra", () => {
  const antes = bien(pon(con(1, 0), "punta", "g1"));
  const c = reta(antes);
  mal(pon(c, "punta", "g2"), "hay-reta");
  mal(repara(c, "g1", ["g2"]), "hay-reta");
  mal(recibe(c, BOLA), "hay-reta");
  mal(apuesta(c, RIVAL, "punta", CANCHA), "hay-reta");
  assert.deepEqual(bien(deshace(c)), antes);
  mal(deshace(antes), "sin-reta");
});
test("juntar el daño de cada ronda recuerda lo que `anota` repone", () => {
  const c = reta(bien(pon(con(2), "punta", "g1")));
  const p = { ...partida(0), piezas: [danoDe(c), sanas()] };
  let mias = danoDe(c);
  const ronda = (gana) => {
    mias = peor(mias, p.piezas[0]);
    anota(p, { gana });
  };
  p.piezas[0].punta = ROTA;
  ronda(1);
  assert.equal(p.piezas[0].punta, 0);
  ronda(0);
  ronda(0);
  assert.equal(p.gana, 0);
  assert.equal(busca(bien(acaba(c, fin(true, mias))), "g1").estado, ROTA);
});

test("reparar cuesta 1, 2 o 3 del mismo lugar y siempre queda sana", () => {
  assert.deepEqual(PRECIO, { marcada: 1, rajada: 2, rota: 3 });
  for (const estado of [1, 2, 3]) {
    const c = con(estado, 0, 1, 2);
    const pago = ["g2", "g3", "g4"].slice(0, estado);
    const r = bien(repara(c, "g1", pago));
    assert.equal(busca(r, "g1").estado, 0);
    assert.equal(r.ganadas.length, 4 - estado);
    mal(repara(c, "g1", pago.slice(1)), "precio");
  }
});
test("el taller dice por qué no acepta un pago", () => {
  let c = bien(
    recibe(con(1, 0, ROTA, 0), { ...PIEZAS.cuerpo, lugar: "cuerpo" }),
  );
  c = bien(pon(c, "punta", "g4"));
  mal(repara(c, "g1", ["g1"]), "se-paga-sola");
  mal(repara(c, "g1", ["g3"]), "rota");
  mal(repara(c, "g1", ["g4"]), "puesta");
  mal(repara(c, "g1", ["g5"]), "otro-lugar");
  mal(repara(c, "g1", ["inicial-punta-bola"]), "inicial");
  mal(repara(c, "g1", ["g9"]), "no-existe");
  mal(repara(c, "g3", ["g1", "g2", "g2"]), "pago-repetido");
  mal(repara(c, "g2", []), "sana");
  mal(repara(c, "inicial-punta-bola", []), "inicial");
  assert.deepEqual(
    pagos(c, "g1").map((e) => e.id),
    ["g2"],
  );
});

test("si no cabe, espera a que escojas cuál se va", () => {
  let c = con(1, ...new Array(LIMITE - 1).fill(0));
  assert.deepEqual(c.espera, []);
  c = bien(pon(c, "punta", "g2"));
  const llena = bien(acaba(reta(c), fin(true)));
  assert.equal(llena.ganadas.length, LIMITE);
  assert.equal(llena.espera[0].id, "g61");
  mal(recibe(llena, BOLA), "falta-escoger");
  mal(apuesta(llena, RIVAL, "punta", CANCHA), "falta-escoger");
  mal(escoge(llena, "g2"), "puesta");
  mal(escoge(llena, "inicial-punta-bola"), "inicial");
  mal(escoge(llena, "g99"), "no-existe");
  mal(escoge(c, "g1"), "nada-que-escoger");

  const sale = bien(escoge(llena, "g3"));
  assert.ok(busca(sale, "g61") && !busca(sale, "g3") && !sale.espera.length);
  const nada = bien(escoge(llena, "g61"));
  assert.deepEqual(ids(nada), ids(c));
  // Pagar en el taller también abre lugar.
  const paga = bien(repara(llena, "g1", ["g5"]));
  assert.ok(busca(paga, "g61") && !paga.espera.length);
});

test("cada vecino regala una vez, sana y de las que trae", () => {
  const r = azar(3);
  const lugares = new Set();
  for (let i = 0; i < 40; i++) {
    const { coleccion: c, regalo } = gana(hielo(nueva()), RIVAL, r);
    const e = busca(c, regalo);
    assert.equal(e.modelo, PIEZAS[e.lugar].modelo);
    assert.equal(e.estado, 0);
    assert.deepEqual(e.origen, SUYA);
    assert.deepEqual(c.regalaron, ["tona"]);
    lugares.add(e.lugar);
    // La misma partida, cobrada dos veces, no da otro.
    assert.deepEqual(gana(hielo(c), RIVAL, r), { ok: true, coleccion: c });
    const otro = bien(gana(c, { ...RIVAL, vecino: "chuy" }, r));
    assert.equal(otro.ganadas.length, 2);
  }
  assert.equal(lugares.size, 3);
  mal(gana(nueva(), { ...RIVAL, vecino: 7 }, r), "rival-invalido");
});
test("sin ninguna ganada útil, quien ya regaló vuelve a dar", () => {
  const da = (c) => gana(c, RIVAL, () => 0).regalo;
  assert.equal(da(con()), "g1");
  assert.equal(da(con(ROTA, ROTA)), "g3");
  assert.equal(da(con(ROTA, 2)), undefined);
});
test("de a devis, el regalo va aparte de lo apostado y solo si ganas", () => {
  const c = { ...reta(bien(pon(con(0), "punta", "g1"))), regalaron: [] };
  const g = acaba(hielo(c), fin(true));
  assert.deepEqual(ids(g.coleccion), ["g1", "g2", "g3"]);
  assert.equal(g.regalo, "g3");
  const p = bien(acaba(hielo(c), fin(false)));
  assert.deepEqual([p.ganadas, p.regalaron], [[], []]);
  // Ya había regalado, y todo acabó roto: también toca.
  const roto = fin(true, { punta: ROTA }, { punta: ROTA });
  assert.equal(acaba({ ...c, regalaron: ["tona"] }, roto).regalo, "g3");
});
test("con la caja llena esperan las dos: la ganada y la regalada", () => {
  const llena = bien(pon(con(...new Array(LIMITE).fill(0)), "punta", "g1"));
  const c = hielo({ ...reta(llena), regalaron: [] });
  const g = bien(acaba(c, fin(true)));
  assert.deepEqual(
    g.espera.map((e) => e.id),
    ["g61", "g62"],
  );
  assert.deepEqual(lee(escribe(g)), { coleccion: g, aviso: null });
  const una = bien(escoge(g, "g5"));
  assert.ok(busca(una, "g61") && una.espera.length === 1);
  assert.equal(bien(escoge(una, "g62")).espera.length, 0);
});
test("una reta pendiente se guarda completa y se reanuda igual", () => {
  const c = reta(bien(pon(con(1), "punta", "g1")), "cuerpo");
  const { coleccion, aviso } = lee(escribe(c));
  assert.equal(aviso, null);
  assert.deepEqual(coleccion.reta, {
    mia: "g1",
    quiero: "cuerpo",
    rival: RIVAL,
    ...CANCHA,
    avance: null,
  });
  assert.deepEqual(danoDe(coleccion), { ...sanas(), punta: 1 });
  mal(
    gana(coleccion, RIVAL, () => 0),
    "hay-reta",
  );
  mal(apuesta(coleccion, RIVAL, "punta", CANCHA), "hay-reta");
});

// A media partida (ADR 0034): 0 a 1, con la punta rota y ya repuesta.
const AVANCE = {
  marcador: [0, 1],
  abre: 1,
  piezas: [
    { punta: 0, cuerpo: 1, cabeza: 0 },
    { punta: 0, cuerpo: 1, cabeza: 2 },
  ],
  cuenta: [
    { punta: ROTA, cuerpo: 1, cabeza: 0 },
    { punta: 0, cuerpo: 1, cabeza: 2 },
  ],
};
const aMedias = () => reta(bien(pon(con(1), "punta", "g1")), "cuerpo");
test("la reta recuerda cómo iba, y de ahí sigue", () => {
  const c = aMedias();
  assert.deepEqual(desdeDonde(c).marcador, [0, 0]);
  assert.deepEqual(desdeDonde(c).piezas[0], { ...sanas(), punta: 1 });
  const va = bien(sigue(c, AVANCE));
  const { coleccion, aviso } = lee(escribe(va));
  assert.equal(aviso, null);
  // Idéntica también en su orden: con ese texto se reconoce la que se juega.
  assert.equal(escribe(coleccion), escribe(va));
  assert.deepEqual(desdeDonde(coleccion), AVANCE);
  const uno = { ...structuredClone(AVANCE), marcador: [1, 1], abre: 0 };
  assert.deepEqual(desdeDonde(bien(sigue(va, uno))), uno);
  mal(sigue(con(0), AVANCE), "sin-reta");
  // Lo que se dañó antes de cerrar no se compone al volver.
  const sana = structuredClone(uno);
  sana.cuenta[0].punta = 1;
  sana.piezas[0].punta = 1;
  mal(sigue(va, sana), "dano-invalido");
});
test("tras reanudar se cobra lo de antes: la que se rompió sale rota, aunque tuviera repuesto", () => {
  const va = lee(escribe(bien(sigue(aMedias(), AVANCE)))).coleccion;
  const [mias, suyas] = desdeDonde(va).cuenta;
  const g = bien(acaba(va, { gano: true, mias, suyas }));
  assert.equal(busca(g, "g1").estado, ROTA);
  assert.equal(g.puestas.punta, "inicial-punta-bola");
  // Cobrar solo lo de la última ronda no se vale.
  mal(
    acaba(va, { gano: true, mias: { ...mias, punta: 1 }, suyas }),
    "dano-invalido",
  );
  assert.deepEqual(ids(bien(acaba(va, { gano: false, mias, suyas }))), []);
});
test("si lo que iba no se entiende, la reta empieza de 0 a 0 y nada se pierde", () => {
  const limpia = aMedias();
  const d = JSON.parse(escribe(bien(sigue(limpia, AVANCE))));
  const cambios = [
    (a) => delete a.marcador,
    (a) => (a.marcador = [0, 0]),
    (a) => (a.marcador = [0, 2]),
    (a) => (a.marcador = [0, -1]),
    (a) => (a.marcador = ["0", 1]),
    (a) => (a.abre = 0),
    (a) => (a.abre = 2),
    (a) => (a.abre = null),
    (a) => (a.piezas = null),
    (a) => a.piezas.pop(),
    (a) => (a.piezas[0].punta = ROTA),
    (a) => (a.piezas[0].cuerpo = 0),
    (a) => (a.piezas[1].cabeza = 9),
    (a) => (a.cuenta[0].punta = 0),
    (a) => (a.cuenta[1].cabeza = 1),
    (a) => delete a.cuenta,
  ];
  const malos = [undefined, null, 7, [], "x"].map((v) => ({
    ...d.reta,
    avance: v,
  }));
  for (const cambia of cambios) {
    const reta = structuredClone(d.reta);
    cambia(reta.avance);
    malos.push(reta);
  }
  for (const reta of malos) {
    const { coleccion } = lee(JSON.stringify({ ...d, reta }));
    assert.deepEqual(coleccion, limpia, JSON.stringify(reta.avance));
  }
});

// Lleva la cuenta aparte: qué ejemplares debe haber después de cada acción.
test("al azar, ningún ejemplar se duplica ni se pierde", () => {
  let hechas = 0;
  let llenas = 0;
  let regalos = 0;
  let dobles = 0;
  const vistas = new Set();
  for (let semilla = 1; semilla <= 18; semilla++) {
    const r = azar(semilla);
    // Unas empiezan con la caja llena; otras viven solo de regalos y apuestas.
    const pobre = semilla % 3 === 1;
    const llena = semilla % 3 === 0 ? new Array(LIMITE).fill(0) : [];
    let c = hielo({ ...con(...llena), regalaron: [] });
    const estado = () => Math.floor(r() * 4);
    const pieza = () => {
      const { lugar, modelo } = una(r, INICIALES);
      return { lugar, modelo, estado: estado() };
    };
    const alguna = () =>
      r() < 0.1 ? "g9999" : una(r, [...ejemplares(c), ...c.espera]).id;
    const unRival = () => ({
      vecino: una(r, ["tona", "chuy", "lola"]),
      semilla: Math.floor(r() * 1000),
      piezas: Object.fromEntries(
        LUGARES.map((l) => {
          const de = INICIALES.filter((e) => e.lugar === l);
          const estado = Math.floor(r() * 3);
          return [l, { modelo: una(r, de).modelo, estado }];
        }),
      ),
    });
    // Cuántos regalos tocan, contados aparte de las reglas.
    const dio = new Set();
    const toca = (vecino, quedan) => {
      const si = !dio.has(vecino) || quedan.every((e) => e.estado === ROTA);
      dio.add(vecino);
      return si ? 1 : 0;
    };
    // Cada una → [resultado, las que se deben ir, cuántas llegan].
    const acciones = {
      recibe: () => [recibe(c, pieza()), [], 1],
      pon: () => [pon(c, una(r, LUGARES), alguna()), [], 0],
      ponGanada() {
        const e = una(r, c.ganadas) ?? INICIALES[0];
        return [pon(c, e.lugar, e.id), [], 0];
      },
      apuesta: () => [apuesta(c, unRival(), una(r, LUGARES), CANCHA), [], 0],
      gana() {
        const rival = unRival();
        const llegan = c.reta
          ? 0
          : toca(rival.vecino, [...c.ganadas, ...c.espera]);
        return [gana(c, rival, r), [], llegan];
      },
      termina() {
        const gano = r() < (pobre ? 0.3 : 0.6);
        const sube = (n) => Math.min(ROTA, n + estado());
        const mias = danoDe(c);
        const suyas = sanas();
        for (const l of LUGARES) {
          mias[l] = sube(mias[l]);
          suyas[l] = sube(c.reta?.rival.piezas[l].estado ?? 0);
        }
        const res = termina(c, { gano, mias, suyas }, r);
        if (!c.reta) return [res, [], 0];
        if (!gano) return [res, [c.reta.mia], 0];
        const quedan = c.ganadas.map((e) =>
          estaPuesta(c, e.id) ? { estado: mias[e.lugar] } : e,
        );
        quedan.push({ estado: suyas[c.reta.quiero] });
        return [res, [], 1 + toca(c.reta.rival.vecino, quedan)];
      },
      deshace: () => [deshace(c), [], 0],
      repara() {
        const e = una(r, c.ganadas) ?? INICIALES[0];
        const sirven = pagos(c, e.id).map((p) => p.id);
        const pago =
          r() < 0.8
            ? sirven.slice(0, precio(e))
            : Array.from({ length: estado() }, alguna);
        return [repara(c, e.id, pago), pago, 0];
      },
      escoge() {
        const id = alguna();
        return [escoge(c, id), [id], 0];
      },
    };
    const nombres = Object.keys(acciones).filter(
      (n) => !pobre || n !== "recibe",
    );
    if (!pobre) nombres.push("recibe", "recibe");
    nombres.push("termina");
    const todas = (x) => [...x.ganadas, ...x.espera].map((e) => e.id);
    for (let i = 0; i < 400; i++) {
      const cual = una(r, nombres);
      const antes = escribe(c);
      const [res, van, llegan] = acciones[cual]();
      assert.equal(escribe(c), antes);
      if (!res.ok) {
        assert.equal(typeof res.motivo, "string");
        continue;
      }
      const debe = todas(c).filter((id) => !van.includes(id));
      for (let k = 0; k < llegan; k++) debe.push(`g${c.sigue + k}`);
      const previas = new Map(
        [...c.ganadas, ...c.espera].map((e) => [e.id, e]),
      );
      // Solo la pelea daña, solo lo puesto; solo el taller compone.
      const cambia = (e, a) =>
        cual === "termina"
          ? e.estado > a.estado && estabaPuesta.has(e.id)
          : cual === "repara" && e.estado === 0;
      const estabaPuesta = new Set(Object.values(c.puestas));
      c = hielo(res.coleccion);
      assert.equal(todas(c).length, debe.length, `${semilla}: ${cual}`);
      assert.deepEqual(new Set(todas(c)), new Set(debe));
      for (const e of c.ganadas) {
        const a = previas.get(e.id);
        if (!a) continue;
        assert.equal(e.modelo, a.modelo);
        assert.deepEqual(e.origen, a.origen);
        assert.ok(e.estado === a.estado || cambia(e, a), cual);
      }
      sano(c);
      const { coleccion, aviso } = lee(escribe(c));
      assert.equal(aviso, null);
      assert.deepEqual(coleccion, c);
      assert.deepEqual(new Set(c.regalaron), dio);
      hechas++;
      if (c.espera.length) llenas++;
      if (c.espera.length > 1) dobles++;
      if (res.regalo) regalos++;
      vistas.add(cual);
    }
  }
  // Que de veras haya pasado por todo: más regalos que primeras veces, también.
  assert.equal(vistas.size, 9);
  const cuenta = { hechas, llenas, dobles, regalos };
  assert.ok(
    hechas > 2000 && llenas > 50 && dobles > 5 && regalos > 3 * 18,
    JSON.stringify(cuenta),
  );
});

test("sin guardado, o si no se entiende, está el juego inicial", () => {
  assert.deepEqual(lee(null), { coleccion: nueva(), aviso: null });
  for (const t of ["", "{", "null", "[]", "7", '"x"', "{}", '{"v":1}']) {
    const { coleccion, aviso } = lee(t, { punta: "clavo" });
    assert.deepEqual(coleccion, nueva({ punta: "clavo" }), t);
    assert.equal(aviso, "rescatada", t);
  }
});
test("se rescata cada pieza que sirva", () => {
  const g = (id, resto = {}) => ({ id, ...BOLA, ...resto });
  const { coleccion: c, aviso } = lee(
    JSON.stringify({
      v: 1,
      sigue: 2,
      ganadas: [
        g("g5"),
        g("g5", { modelo: "clavo" }),
        g("x"),
        g("g6", { estado: "nueva" }),
        g("g7", { modelo: "laser" }),
        g(["g8"]),
        null,
        3,
      ],
      puestas: { punta: "g6", cuerpo: "g5", cabeza: "inicial-cabeza-domo" },
      reta: { mia: "g5", quiero: "punta", rival: RIVAL, ...CANCHA },
      regalaron: ["tona", 3, "tona", ""],
    }),
  );
  assert.equal(aviso, "rescatada");
  assert.deepEqual(
    c.ganadas.map((e) => [e.id, e.modelo, e.estado]),
    [
      ["g5", "bola", 0],
      ["g7", "bola", 0],
      ["g6", "bola", ROTA],
      ["g8", "bola", 0],
    ],
  );
  assert.deepEqual(armadoDe(c), {
    punta: "bola",
    cuerpo: "panzon",
    cabeza: "domo",
  });
  assert.equal(c.reta, null);
  assert.deepEqual(c.regalaron, ["tona"]);
  sano(c);
});
test("un guardado descompuesto al azar nunca truena ni rompe las reglas", () => {
  const base = escribe(
    reta(bien(pon(con(0, 1, 2, ROTA, 0), "punta", "g1")), "cuerpo"),
  );
  const r = azar(31);
  const basura = [null, -1, 1e300, 2.5, "g1", "g3", [], {}, "rota", true];
  for (let i = 0; i < 4000; i++) {
    const d = JSON.parse(base);
    for (let k = 0; k < 3; k++) {
      let en = d;
      for (;;) {
        const llave = una(
          r,
          Object.keys(en).filter((x) => x !== "v"),
        );
        if (llave === undefined) break;
        if (en[llave] && typeof en[llave] === "object" && r() < 0.8)
          en = en[llave];
        else {
          en[llave] = una(r, basura);
          break;
        }
      }
    }
    const { coleccion } = lee(JSON.stringify(d));
    sano(coleccion);
    // Ya rescatada, se lee igual.
    assert.deepEqual(lee(escribe(coleccion)), { coleccion, aviso: null });
  }
});

test("el guardado del aparato", async (t) => {
  const hay = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const pone = (value) =>
    Object.defineProperty(globalThis, "localStorage", {
      value,
      configurable: true,
    });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
  pone({
    getItem: (k) => hay.get(k) ?? null,
    setItem: (k, v) => hay.set(k, v),
  });
  const ficha = { v: 1, semilla: 7, nombre: "Mari", elige: { punta: "chata" } };
  const orden = [1, 0, -1, -1, 2, 3, 4, -1, 5, 6, 7, -1];
  hay.set("trompo.mio", JSON.stringify(ficha));
  hay.set("trompo.tesoros.1", JSON.stringify(orden));

  await t.test("estrena con tu armado y no toca lo demás", () => {
    const { coleccion, aviso } = recuerdaColeccion();
    assert.equal(aviso, null);
    assert.equal(armadoDe(coleccion).punta, "chata");
    const c = bien(recibe(coleccion, BOLA));
    assert.equal(guardaColeccion(c), true);
    assert.deepEqual(recuerdaColeccion(), { coleccion: c, aviso: null });
    assert.equal(recuerda()?.nombre, "Mari");
    assert.deepEqual(recuerdaCaja(), orden);
  });
  await t.test("lo de una versión futura no se pisa", () => {
    const futura = '{"v":2,"algo":"nuevo"}';
    hay.set("trompo.coleccion", futura);
    const { coleccion, aviso } = recuerdaColeccion();
    assert.equal(aviso, "futura");
    assert.equal(guardaColeccion(coleccion), false);
    assert.equal(hay.get("trompo.coleccion"), futura);
  });
  await t.test("sin dónde guardar, lo dice y se juega igual", () => {
    pone(undefined);
    assert.equal(guardaColeccion(nueva()), false);
    assert.deepEqual(recuerdaColeccion(), { coleccion: nueva(), aviso: null });
  });
});
