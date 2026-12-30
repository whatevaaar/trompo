import assert from "node:assert/strict";
import test from "node:test";
import { giro, inclina, ponGiro } from "../src/fisica/cuerpo.js";
import { DT } from "../src/fisica/mundo.js";
import { AGUANTE, ROTA, desgasta, marcas, sanas } from "../src/partida/dano.js";
import { recoge, respinga } from "../src/partida/habilidades.js";
import { anota, partida } from "../src/partida/partida.js";
import { avanza, ronda, tira } from "../src/partida/ronda.js";
import { pinta } from "../src/piezas/pinta.js";
import { armados, armar } from "../src/piezas/catalogo.js";
import { juega } from "../tools/juega.js";

const A = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const TIRO = { x: 0, z: 0, fuerza: 0.5, jalon: 1, mano: 1, ladeo: 0 };
const corre = (r, s, pasa) => {
  for (let i = 0; i < s / DT; i++) avanza(r, pasa);
};
// Uno en el centro y el otro lejos, para que no se toquen.
const lejos = () => {
  const r = ronda(A, A);
  tira(r, 0, TIRO);
  tira(r, 1, { ...TIRO, z: -20 });
  corre(r, 0.6);
  return r;
};

test("la misma semilla juega la misma ronda", () => {
  const x = () => {
    const lado = { armado: A, mano: "experto" };
    const j = juega(lado, lado, { semilla: 42 });
    return [j.gana, j.t, j.golpes];
  };
  assert.deepEqual(x(), x());
});

test("nadie gana hasta que lanzan los dos", () => {
  const r = ronda(A, A);
  tira(r, 0, TIRO);
  corre(r, 3);
  assert.equal(r.gana, null);
});

test("pierde el primero que se detiene", () => {
  const r = lejos();
  ponGiro(r.lados[0].trompo, 0);
  avanza(r);
  assert.deepEqual([r.gana, r.motivo], [1, "detenido"]);
});

test("romperse pierde la ronda, aunque siga girando", () => {
  const r = lejos();
  r.lados[1].piezas.cabeza = ROTA - 1;
  // Le cae encima.
  const [a, b] = r.lados.map((l) => l.trompo);
  a.pos = { ...b.pos, y: b.pos.y + 8 };
  a.vel = { x: 0, y: -400, z: 0 };
  corre(r, 0.1);
  assert.deepEqual([r.gana, r.motivo], [0, "rotura"]);
});

test("un golpe baja un estado: nada sano se rompe de uno", () => {
  const p = sanas();
  assert.equal(desgasta(p, "cabeza"), false);
  assert.equal(p.cabeza, 1);
  assert.equal(desgasta(p, "cabeza"), false);
  assert.equal(desgasta(p, "cabeza"), true);
});

test("solo pica la punta, y picar fuerte también le cuesta a ella", () => {
  const g = { a: 0, b: 1, fuerza: 1e6, conA: "cuerpo", conB: "cuerpo" };
  assert.deepEqual(marcas(g), []);
  assert.deepEqual(marcas({ ...g, conA: "punta" }), [
    { lado: 0, lugar: "punta" },
    { lado: 1, lugar: "cuerpo" },
  ]);
  const medio = (AGUANTE.punta + AGUANTE.cabeza) / 2;
  const q = { ...g, conA: "punta", conB: "cabeza", fuerza: medio };
  assert.deepEqual(marcas(q), [{ lado: 1, lugar: "cabeza" }]);
});

test("respingo al aire: una vez, y cuesta estabilidad", () => {
  const r = lejos();
  const antes = inclina(r.lados[0].trompo);
  const sucesos = [];
  assert.ok(respinga(r, 0));
  assert.ok(!respinga(r, 0));
  corre(r, 0.2, (s) => sucesos.push(s.que));
  assert.deepEqual(sucesos, ["respingo"]);
  assert.ok(inclina(r.lados[0].trompo) > antes + 0.15);
});

test("estabilizar endereza y gasta giro", () => {
  const prueba = (aprieta) => {
    const r = lejos();
    respinga(r, 0);
    corre(r, 0.2);
    r.lados[0].aprieta = aprieta;
    corre(r, 1);
    return r.lados[0].trompo;
  };
  const [sin, con] = [prueba(false), prueba(true)];
  assert.ok(inclina(con) < inclina(sin));
  assert.ok(Math.abs(giro(con)) < Math.abs(giro(sin)));
});

test("a la mano: una vez, cae donde se pidió y no regala giro", () => {
  const r = lejos();
  const antes = giro(r.lados[0].trompo);
  assert.ok(recoge(r, 0, 10, 5));
  corre(r, 0.62);
  const { pos } = r.lados[0].trompo;
  assert.ok(Math.hypot(pos.x - 10, pos.z - 5) < 1);
  assert.ok(giro(r.lados[0].trompo) < antes);
  assert.ok(!recoge(r, 0, 0, 0));
});

test("partida: gana quien llega a dos, abre el que ganó y hay repuesto", () => {
  const p = partida(0);
  p.piezas[0].cabeza = ROTA;
  p.piezas[1].punta = 1;
  anota(p, { ...ronda(A, A), gana: 1 });
  assert.deepEqual([p.abre, p.gana, p.marcador], [1, null, [0, 1]]);
  assert.equal(p.piezas[0].cabeza, 0);
  assert.equal(p.piezas[1].punta, 1, "el desgaste se queda");
  anota(p, { ...ronda(A, A), gana: 1 });
  assert.equal(p.gana, 1);
});

test("la pinta sale de su semilla y no toca la forma", () => {
  assert.deepEqual(pinta(5), pinta(5));
  const vistas = new Set(
    Array.from({ length: 200 }, (_, i) => JSON.stringify(pinta(i))),
  );
  assert.equal(vistas.size, 200);
  for (const a of armados()) assert.deepEqual(armar(a), armar({ ...a }));
});
