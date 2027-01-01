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

test("la pelea cobra una vez, antes del remate y con el daño de todas las rondas", () => {
  const nada = () =>
    new Proxy(() => nada(), {
      get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nada()),
    });
  const armado = { punta: "clavo", cuerpo: "panzon", cabeza: "domo" };
  const pasos = [];
  const cobradas = [];
  const reto = pelea({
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
    ponFase: (f) => pasos.push(f),
    raja() {},
    cobra(f) {
      cobradas.push(f);
      pasos.push("cobra");
    },
    luego: () => pasos.push("luego"),
  });
  const entran = [
    { punta: 1, cuerpo: 0, cabeza: 2 },
    { punta: 0, cuerpo: 0, cabeza: 0 },
  ];
  reto.otraVez(structuredClone(entran));
  assert.deepEqual(reto.cuentas(), entran);
  const ronda = (gana) => {
    const r = reto.ronda();
    r.motivo = "detenido";
    r.gana = gana;
    for (const f of ["juega", "acabo"])
      for (let i = 0; i < 240; i++) {
        if (f === "acabo" && reto.ronda() !== r) break;
        reto.avanza(f, 1 / 60);
        if (f === "juega") break;
      }
  };
  // Se rompe en la primera: luego hay repuesto, pero la cuenta la recuerda.
  reto.partida().piezas[0].cabeza = 3;
  ronda(1);
  assert.equal(reto.partida().piezas[0].cabeza, 0);
  assert.equal(reto.cuentas()[0].cabeza, 3);
  assert.deepEqual(cobradas, [], "una ronda no es la partida");
  ronda(0);
  reto.partida().piezas[1].cuerpo = 1;
  ronda(0);
  assert.deepEqual(cobradas, [
    {
      gano: true,
      mias: { punta: 1, cuerpo: 0, cabeza: 3 },
      suyas: { punta: 0, cuerpo: 1, cabeza: 0 },
    },
  ]);
  assert.deepEqual(pasos.slice(-3), ["cobra", "acabo", "luego"]);
  // Otra, de a mentís: todo entra sano.
  reto.otraVez();
  assert.deepEqual(reto.cuentas(), [SANAS, SANAS]);
});
