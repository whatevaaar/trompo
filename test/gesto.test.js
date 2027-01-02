import assert from "node:assert/strict";
import test from "node:test";
import { ladoDe, latigazo, lee } from "../src/entrada/gesto.js";

const H = 844;
// Sostiene la cuerda `espera` ms, baja `largo` (partes del alto) en `ms`, se
// queda abajo `pausa` y al final regresa `vuelve`.
function jala({ largo = 0.15, ms = 45, espera = 0, pausa = 0, vuelve = 0 }) {
  const m = [
    { x: 0, y: 600, t: 0 },
    { x: 0, y: 600, t: espera },
  ];
  for (let i = 1; i <= 10; i++)
    m.push({ x: 0, y: 600 + (largo * H * i) / 10, t: espera + (ms * i) / 10 });
  const t = espera + ms + pausa;
  m.push({ x: 0, y: 600 + (largo - vuelve) * H, t });
  return lee(m, H);
}

test("rápido y largo da todo", () => {
  const { fuerza, jalon } = jala({});
  assert.ok(jalon > 0.95 && fuerza > 0.99, `${jalon} ${fuerza}`);
});
test("la rapidez es el giro y el largo, la fuerza", () => {
  const corto = jala({ largo: 0.06, ms: 25 });
  assert.ok(corto.jalon > 0.7, `${corto.jalon}`);
  assert.ok(corto.fuerza < 0.2, `${corto.fuerza}`);
  const lento = jala({ ms: 500 });
  assert.ok(lento.jalon < 0.2, `${lento.jalon}`);
  assert.ok(lento.fuerza > 0.99);
});
test("esperar con la cuerda en la mano o abajo no cuesta", () => {
  const { jalon } = jala({});
  assert.ok(Math.abs(jala({ espera: 3000 }).jalon - jalon) < 0.02);
  assert.equal(jala({ pausa: 800 }).jalon, jalon);
});
test("regresar la argolla es arrepentirse", () => {
  assert.equal(jala({ vuelve: 0.14 }), null);
  assert.equal(jala({ largo: 0.01 }), null);
  assert.equal(lee([], H), null);
});

test("se jala a un lado o al otro, y derecho es no decir", () => {
  const a = (...puntos) =>
    lee(
      [[0, 0], ...puntos].map(([x, y], i) => ({ x, y: 600 + y, t: i * 50 })),
      H,
    );
  assert.equal(a([-80, 90]).lado, -1);
  assert.equal(a([80, 90]).lado, 1);
  for (const x of [-10, 0, 10]) assert.equal(a([x, 120]).lado, 0);
  // De lado cuenta igual que para abajo, y para arriba no cuenta.
  const { lado, ...fuerza } = a([-120, 0]);
  const { lado: derecho, ...igual } = a([0, 120]);
  assert.deepEqual([fuerza, lado, derecho], [igual, -1, 0]);
  assert.equal(a([0, -120]), null);
  // Vale el lado de donde se suelta, aunque antes se haya ido más al otro.
  assert.equal(a([120, 60], [-60, 60]).lado, -1);
  assert.equal(ladoDe(-6, 2, H), 0, "apenas se movió: todavía no se sabe");
});

// Un dedo que va de (200, 500) a otro lado en `ms` y se espera antes de soltar.
function latiga(dx, dy, ms, espera = 0) {
  const m = [];
  for (let i = 0; i <= 8; i++)
    m.push({ x: 200 + (dx * i) / 8, y: 500 + (dy * i) / 8, t: (ms * i) / 8 });
  m.push({ x: 200 + dx, y: 500 + dy, t: ms + espera });
  return latigazo(m, H);
}
test("latigazo: a donde sea, y más rápido es más fuerte", () => {
  for (const [dx, dy] of [
    [120, 0],
    [-120, 0],
    [0, 120],
    [-80, -80],
  ]) {
    const l = latiga(dx, dy, 80);
    assert.ok(l && l.dx * dx + l.dy * dy > 0);
    assert.ok(Math.abs(l.dx * dy - l.dy * dx) < 1e-6, "misma dirección");
  }
  assert.ok(latiga(150, 0, 70).potencia > latiga(150, 0, 250).potencia);
  assert.ok(latiga(200, 0, 100).potencia > 0.95);
});
test("despacio, corto o detenido no embiste", () => {
  assert.equal(latiga(100, 0, 900), null);
  assert.equal(latiga(8, 0, 20), null);
  assert.equal(latiga(150, 0, 80, 200), null);
  assert.equal(latigazo([], H), null);
});
