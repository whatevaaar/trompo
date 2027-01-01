// La colección de antes de la campaña (ADR 0031): solo se lee, para mudarla (ADR
// 0039). Con lo que escribía esa versión, y con guardados descompuestos.
import assert from "node:assert/strict";
import test from "node:test";
import { azar, una } from "../src/base/rng.js";
import { peor, sanas } from "../src/partida/dano.js";
import { anota, partida } from "../src/partida/partida.js";
import { LUGARES } from "../src/piezas/catalogo.js";
import { escribe, lee } from "../src/piezas/cofre.js";
import {
  INICIALES,
  LIMITE,
  ejemplares,
  estaPuesta,
  nueva,
  puestas,
} from "../src/piezas/coleccion.js";
import { ROTA } from "../src/piezas/estados.js";

const BOLA = { lugar: "punta", modelo: "bola", estado: 0 };
const PIEZAS = {
  punta: { modelo: "clavo", estado: 0 },
  cuerpo: { modelo: "ancho", estado: 1 },
  cabeza: { modelo: "domo", estado: 2 },
};
const RIVAL = { vecino: "tona", semilla: 35, piezas: PIEZAS };
const CANCHA = { donde: "azotea", nivel: "experto" };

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
  assert.deepEqual(
    puestas(c).map((e) => e.modelo),
    ["bola", "panzon", "domo"],
  );
  assert.equal(c.reta, null);
  assert.deepEqual(c.regalaron, ["tona"]);
  sano(c);
});
test("un guardado descompuesto al azar nunca truena ni rompe las reglas", () => {
  const ganadas = [0, 1, 2, ROTA, 0].map((estado, i) => ({
    id: `g${i + 1}`,
    ...BOLA,
    estado,
    origen: null,
    inicial: false,
  }));
  const limpia = { ...nueva(), sigue: 6, ganadas, regalaron: ["tona"] };
  limpia.puestas.punta = "g1";
  const reta = { mia: "g1", quiero: "cuerpo", rival: RIVAL, ...CANCHA };
  const base = escribe({ ...limpia, reta: { ...reta, avance: null } });
  assert.equal(lee(base).aviso, null);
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

test("juntar el daño de cada ronda recuerda lo que `anota` repone", () => {
  const entro = { punta: 2, cuerpo: 0, cabeza: 0 };
  const p = { ...partida(0), piezas: [{ ...entro }, sanas()] };
  let mias = entro;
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
  assert.equal(mias.punta, ROTA);
});
