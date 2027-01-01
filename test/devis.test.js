// De a devis (ADR 0034): lo que se enseña de lo ya cobrado, cuándo se ofrece, y
// que la pelea cobre una sola vez, con el daño de todas las rondas.
import assert from "node:assert/strict";
import test from "node:test";
import { comoSeDice, seRompio } from "../src/cobro.js";
import { dondeQueda } from "../src/dibujo/premio.js";
import { conocido } from "../src/dibujo/rivales/vecinos.js";
import { BARRANCO, CERCADO } from "../src/fisica/relieve.js";
import { armario } from "../src/interfaz/armario.js";
import { apuesta, termina } from "../src/partida/apuesta.js";
import { MANAS } from "../src/partida/manas.js";
import { MANOS } from "../src/partida/manos.js";
import { loQueCambio } from "../src/partida/premios.js";
import { gana } from "../src/partida/regalo.js";
import { pagos, precio, repara } from "../src/partida/taller.js";
import { pelea } from "../src/pelea.js";
import { retas } from "../src/reta.js";
import { pinta } from "../src/piezas/pinta.js";
import { eleccion } from "../src/interfaz/opciones.js";
import { tuTrompo } from "../src/interfaz/mio.js";
import { escribe, lee } from "../src/piezas/cofre.js";
import { LIMITE, nueva } from "../src/piezas/coleccion.js";

const COLECCION = "trompo.coleccion";
const g = (n, lugar, modelo, estado = 0) => ({
  id: `g${n}`,
  lugar,
  modelo,
  estado,
  origen: { vecino: "paloma", semilla: n },
  inicial: false,
});
const RIVAL = {
  vecino: "clavo",
  semilla: 35,
  piezas: {
    punta: { modelo: "chata", estado: 0 },
    cuerpo: { modelo: "ancho", estado: 0 },
    cabeza: { modelo: "plana", estado: 0 },
  },
};
const CANCHA = { donde: "carpinteria", nivel: "novato" };
const SANAS = { punta: 0, cuerpo: 0, cabeza: 0 };
/** Con esas ganadas y esas puestas. */
const con = (ganadas, puestas = {}, mas = {}) => {
  const c = { ...nueva(), sigue: 90, ganadas, regalaron: ["clavo"], ...mas };
  return { ...c, puestas: { ...c.puestas, ...puestas } };
};
const enReta = (c) => apuesta(c, RIVAL, "cabeza", CANCHA).coleccion;
const cobra = (c, gano, mias = {}) => {
  const fin = { gano, mias: { ...SANAS, ...mias }, suyas: SANAS };
  return loQueCambio(
    c,
    termina(c, fin, () => 0),
    fin.mias,
  );
};
const resumen = ({ premios }) =>
  premios.map(({ como, pieza, cabe }) => [como, pieza.id, pieza.estado, cabe]);

test("se enseña lo que cambió: la ganada, la perdida como quedó y el regalo", () => {
  const c = enReta(con([g(1, "punta", "bola")], { punta: "g1" }));
  assert.deepEqual(resumen(cobra(c, true)), [["ganas", "g90", 0, true]]);
  assert.deepEqual(resumen(cobra(c, false, { punta: 2 })), [
    ["pierdes", "g1", 2, true],
  ]);
  // Lo apostado y, después, el regalo.
  assert.deepEqual(resumen(cobra({ ...c, regalaron: [] }, true)), [
    ["ganas", "g90", 0, true],
    ["regalo", "g91", 0, true],
  ]);
  const mentis = con([]);
  const r = gana({ ...mentis, regalaron: [] }, RIVAL, () => 0);
  assert.deepEqual(resumen(loQueCambio(mentis, r, SANAS)), [
    ["regalo", "g90", 0, true],
  ]);
});
test("dice cuál se rompió y cuál no cupo", () => {
  const llenas = Array.from({ length: LIMITE }, (_, i) =>
    g(i + 1, "punta", "bola"),
  );
  const c = enReta(con(llenas, { punta: "g1" }));
  const cambio = cobra(c, true, { punta: 3 });
  assert.deepEqual(resumen(cambio), [["ganas", "g90", 0, false]]);
  assert.deepEqual(cambio.rotas, ["punta"]);
  assert.match(comoSeDice(cambio.premios[0], "Don Clavo")[1], /no cabe/);
  assert.equal(seRompio([]), "");
  assert.match(seRompio(cambio.rotas), /^Se te rompió la punta:/);
});
test("cada cosa con su frase, y con su daño", () => {
  const frase = (como, pieza) =>
    comoSeDice({ como, pieza, cabe: true }, "Chícharo")[0];
  assert.equal(frase("ganas", g(1, "punta", "bola")), "Te llevas su punta");
  assert.equal(
    frase("pierdes", g(1, "cuerpo", "alto", 2)),
    "Se llevó tu cuerpo rajado",
  );
  assert.equal(
    frase("regalo", g(1, "cabeza", "domo")),
    "Chícharo te regala su cabeza",
  );
});

/** El aparato con eso guardado. */
function aparato(t, c) {
  const hay = new Map(c ? [[COLECCION, escribe(c)]] : []);
  const estado = { falla: false };
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k) => hay.get(k) ?? null,
      setItem(k, v) {
        if (estado.falla) throw new Error("lleno");
        hay.set(k, v);
      },
    },
  });
  t.after(() => delete globalThis.localStorage);
  return { hay, estado, guardada: () => lee(hay.get(COLECCION)).coleccion };
}
const suyo = () => armario({ precio, pagos, repara });

test("de a devis se ofrece desde la primera ganada, y si no se puede dice por qué", (t) => {
  const { hay, estado } = aparato(t);
  const pon = (c) => hay.set(COLECCION, escribe(c));
  assert.equal(suyo().devis().hay, false);
  pon(con([g(1, "punta", "bola")]));
  assert.deepEqual(suyo().devis(), {
    hay: true,
    falta: "Ponte una pieza ganada",
    espera: "",
    dano: false,
  });
  pon(con([g(1, "punta", "bola", 3)]));
  assert.equal(suyo().devis().falta, "Gana una de a mentís");
  pon(con([g(1, "punta", "bola", 1)], { punta: "g1" }));
  const { falta, dano } = suyo().devis();
  assert.deepEqual([falta, dano], ["", true]);
  pon(enReta(con([g(1, "punta", "bola")], { punta: "g1" })));
  assert.equal(suyo().devis().espera, "Don Clavo");
  assert.ok(suyo().detenida());
  estado.falla = true;
  assert.equal(suyo().devis().hay, false, "sin dónde guardar");
  estado.falla = false;
  hay.set(COLECCION, '{"v":2}');
  assert.equal(suyo().devis().hay, false, "de una versión futura");
});
test("la bolita sale con la primera pieza o, sin dónde guardar, de una vez", (t) => {
  const { hay, estado } = aparato(t);
  const enBolita = (l) => l !== "azotea";
  const reglas = { precio, pagos, repara, enBolita };
  const ofrece = (lugar) => {
    const elige = eleccion(null, "");
    elige.pon("lugar", lugar);
    return tuTrompo(elige, 7, reglas).bolita();
  };
  assert.equal(ofrece("patio").hay, false);
  hay.set(COLECCION, escribe(con([g(1, "punta", "bola")])));
  assert.deepEqual(ofrece("patio"), { hay: true, falta: "" });
  assert.equal(ofrece("azotea").falta, "Aquí solo de a dos");
  hay.set(COLECCION, '{"v":2}');
  assert.equal(ofrece("patio").hay, false, "de una versión futura");
  hay.delete(COLECCION);
  estado.falla = true;
  assert.equal(ofrece("patio").hay, true, "sin dónde guardar");
});
test("lo de la apuesta solo vale si quedó guardado", (t) => {
  const c = con([g(1, "punta", "bola")], { punta: "g1" });
  const { estado, guardada } = aparato(t, c);
  const mio = suyo();
  const entra = (c) => apuesta(c, RIVAL, "cabeza", CANCHA);
  estado.falla = true;
  assert.equal(mio.fija(entra), null);
  assert.equal(mio.lee().reta, null);
  estado.falla = false;
  assert.ok(mio.fija(entra).ok);
  assert.deepEqual(guardada().reta, mio.lee().reta);
  assert.equal(mio.fija(entra).motivo, "hay-reta");
});
test("cada vecino con maña se puede volver a parar enfrente", () => {
  for (const mana of Object.keys(MANAS))
    assert.equal(conocido(mana).mana, mana);
  assert.equal(conocido("nadie"), undefined);
  assert.equal(conocido(undefined), undefined);
});

test("la pieza cae adentro del ruedo y del lado donde no hay trompo", () => {
  const derecha = dondeQueda({ x: 0, z: 0 }, [{ x: -12, z: 2 }], CERCADO);
  const izquierda = dondeQueda({ x: 0, z: 0 }, [{ x: 12, z: 2 }], CERCADO);
  assert.ok(derecha.x > 0 && izquierda.x < 0);
  for (const rel of [CERCADO, BARRANCO]) {
    const { radio } = rel.filo ?? rel.bordo;
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      const caja = { x: 18 * Math.cos(a), z: 18 * Math.sin(a) };
      const p = dondeQueda(caja, [], rel);
      assert.ok(Math.hypot(p.x, p.z) < radio, `${i}`);
      assert.ok(Math.abs(p.x - caja.x) > 10, `${i}: tapa la caja`);
    }
  }
});

const nada = () =>
  new Proxy(() => nada(), {
    get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nada()),
  });
const armado = { punta: "clavo", cuerpo: "panzon", cabeza: "domo" };
const unaPelea = (on) =>
  pelea({
    vista: nada(),
    oido: nada(),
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
  reto.partida().piezas[1].cuerpo = 1;
  ronda(reto, 0);
  const fin = {
    gano: true,
    mias: { punta: 1, cuerpo: 0, cabeza: 3 },
    suyas: { punta: 0, cuerpo: 1, cabeza: 0 },
  };
  assert.deepEqual(cobradas, [fin]);
  assert.equal(anotadas.length, 2, "la que decide no se anota: se cobra");
  assert.deepEqual(pasos.slice(-3), ["cobra", "acabo", "luego"]);
  // Otra, de a mentís: todo entra sano.
  reto.otraVez();
  assert.deepEqual(reto.cuentas(), [SANAS, SANAS]);

  // Cerrada después de la primera, sigue de ahí y cobra lo mismo.
  const otras = [];
  const sigue = unaPelea({ cobra: (f) => otras.push(f) });
  sigue.otraVez(structuredClone(va));
  assert.deepEqual(sigue.partida(), {
    marcador: [0, 1],
    abre: 1,
    piezas: va.piezas,
    gana: null,
  });
  assert.deepEqual(sigue.cuentas(), va.cuenta);
  ronda(sigue, 0);
  sigue.partida().piezas[1].cuerpo = 1;
  ronda(sigue, 0);
  assert.deepEqual(otras, [fin]);
});

test("el aviso de la reta no le quita su lugar a la pista de la orilla", () => {
  const consejos = [];
  const escribe = (donde, texto) => {
    if (donde === "consejo") consejos.push(texto);
  };
  unaPelea({ escribe }).otraVez(undefined, "Aviso");
  assert.equal(consejos.at(-1), "Aviso");
  unaPelea({ escribe, relieve: () => BARRANCO }).otraVez(undefined, "Aviso");
  assert.match(consejos.at(-1), /no hay bordo/);
});

/** La reta de verdad, sin página: con lo guardado y la pelea, y lo demás de
 * mentiras. */
function mesa(t, c) {
  const { estado, guardada } = aparato(t, c);
  const suya = new Map();
  /** Un elemento que recuerda lo que le ponen. */
  const elemento = () => {
    const oye = {};
    return new Proxy(
      { oye, dataset: {}, querySelector: () => null },
      {
        get: (o, k) =>
          k === "addEventListener"
            ? (que, f) => (oye[que] = f)
            : k in o
              ? o[k]
              : nada(),
      },
    );
  };
  globalThis.document = {
    getElementById(id) {
      if (!suya.has(id)) suya.set(id, elemento());
      return suya.get(id);
    },
  };
  globalThis.IntersectionObserver = class {};
  t.after(() => {
    delete globalThis.document;
    delete globalThis.IntersectionObserver;
  });
  const elige = eleccion(null, "");
  const mio = tuTrompo(elige, 7, {
    precio,
    pagos,
    repara,
    enBolita: () => true,
  });
  const pintas = [{ pinta: mio.pinta() }, { pinta: pinta(1) }];
  const equipo = [mio.armario.armado(), mio.armario.armado()];
  const vista = new Proxy(
    {
      lugar: { cual: () => "carpinteria", cambia() {}, listo() {} },
      careo: {
        llega: () => ({ nombre: "Don Clavo", mana: "clavo" }),
        siente() {},
      },
    },
    { get: (o, k) => o[k] ?? nada() },
  );
  const reta = retas({
    mio,
    elige,
    vista,
    oido: nada(),
    rand: () => 0.1,
    semilla: () => 35,
    reto: () => reto,
    equipo,
    mesa: { pintas, viste() {} },
    repinta: (i, p) => (pintas[i] = { pinta: p }),
    fase: () => "lanza",
    ponFase() {},
    avisa() {},
    escribe() {},
    cambia() {},
    inicio() {},
  });
  const reto = unaPelea({
    equipo,
    cobra: (f) => reta.cobra(f),
    anotada: (a) => reta.anotada(a),
  });
  return { reta, reto, guardada, estado };
}
const TRAE = () => enReta(con([g(1, "punta", "bola", 1)], { punta: "g1" }));

test("la reta guardada cambia en cada ronda y al final sí se cobra", (t) => {
  const { reta, reto, guardada } = mesa(t, TRAE());
  reta.juega();
  reto.partida().piezas[0].punta = 3;
  ronda(reto, 1);
  assert.deepEqual(guardada().reta.avance.marcador, [0, 1]);
  assert.equal(reta.enJuego().van, "0 a 1");
  ronda(reto, 0);
  assert.deepEqual(guardada().reta.avance.marcador, [1, 1]);
  ronda(reto, 0);
  const ya = guardada();
  assert.equal(ya.reta, null);
  assert.deepEqual(
    ya.ganadas.map((e) => [e.id, e.estado]),
    [
      ["g1", 3],
      ["g90", 0],
    ],
  );
});
test("cerrar y volver sigue de donde iba; rajarse cobra lo de antes de cerrar", (t) => {
  const c = enReta(
    con([g(1, "punta", "bola", 1), g(2, "cuerpo", "alto")], {
      punta: "g1",
      cuerpo: "g2",
    }),
  );
  const antes = mesa(t, c);
  antes.reta.juega();
  for (const l of ["punta", "cuerpo"]) antes.reto.partida().piezas[0][l] = 3;
  ronda(antes.reto, 1);
  // Otro aparato igual, con lo que quedó guardado.
  const ya = mesa(t, antes.guardada());
  ya.reta.juega();
  assert.deepEqual(ya.reto.partida().marcador, [0, 1]);
  assert.equal(ya.reto.partida().piezas[0].punta, 0, "con su repuesto");
  ya.reta.raja();
  const { reta, ganadas } = ya.guardada();
  assert.equal(reta, null);
  const queda = ["g1", "g2"].filter((id) => id !== c.reta.mia);
  assert.deepEqual(
    ganadas.map((e) => [e.id, e.estado]),
    [[queda[0], 3]],
  );
});
test("si no se pudo guardar entre rondas, la partida sigue y se cobra igual", (t) => {
  const { reta, reto, guardada, estado } = mesa(t, TRAE());
  reta.juega();
  reto.partida().piezas[0].punta = 2;
  estado.falla = true;
  ronda(reto, 1);
  assert.equal(guardada().reta.avance, null);
  assert.deepEqual(reto.partida().marcador, [0, 1]);
  estado.falla = false;
  ronda(reto, 0);
  ronda(reto, 0);
  assert.equal(guardada().reta, null);
  assert.equal(guardada().ganadas[0].estado, 2);
});
