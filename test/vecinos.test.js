// Los vecinos rivales (ADR 0027): quién sale dónde, su busto, sus caras y
// cuándo las pone.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { busto } from "../src/dibujo/rivales/busto.js";
import { cuadroDe } from "../src/dibujo/rivales/cara.js";
import { brazo, firme, impulso } from "../src/dibujo/rivales/gestos.js";
import { MUECAS } from "../src/dibujo/rivales/muecas.js";
import { alPasar, mueca } from "../src/dibujo/rivales/reacciones.js";
import { elenco } from "../src/dibujo/rivales/vecinos.js";
import { VIVEN, teTocan } from "../src/partida/cuadra.js";
import { ESCENARIOS } from "../src/piezas/escenarios.js";
import { PIEL, TINTA } from "../src/piezas/tintas.js";

const todos = Object.values(elenco).flat();
/** Los materiales de todos, como los pone el retrato. */
const tintas = () => ({
  cuerpo: new THREE.MeshLambertMaterial({ vertexColors: true }),
  filo: new THREE.MeshBasicMaterial(),
  cara: new THREE.MeshBasicMaterial({ map: new THREE.Texture() }),
  hilo: new THREE.MeshBasicMaterial(),
});
const mallas = (raiz) => {
  const m = [];
  raiz.traverse((o) => o.isMesh && m.push(o));
  return m;
};
/** Qué tanto brilla un color, de 0 a 1 (WCAG). */
const brillo = (color) => {
  const { r, g, b } = new THREE.Color(color);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test("siete vecinos repartidos en los cuatro lugares, por turnos", () => {
  const nombres = todos.map((f) => f.nombre);
  assert.equal(new Set(nombres).size, 7);
  assert.ok(nombres.every((n) => n.length <= 12));
  for (const lugar of Object.keys(ESCENARIOS)) {
    const suyos = elenco[lugar].map((f) => f.mana);
    assert.deepEqual(VIVEN[lugar], suyos);
    for (const [i, quien] of [...suyos, suyos[0]].entries())
      assert.deepEqual(teTocan(lugar, 1, i), [quien]);
  }
});
test("cada quien tiene su piel, y la tinta se lee sobre todas", () => {
  assert.equal(new Set(todos.map((f) => f.rasgos.piel)).size, 7);
  for (const { base } of Object.values(PIEL)) {
    const contraste = (brillo(base) + 0.05) / (brillo(TINTA) + 0.05);
    assert.ok(contraste > 2.2, `${base}: ${contraste.toFixed(2)}`);
  }
});
test("nadie comparte cara: ni en reposo, ni ganando, ni perdiendo", () => {
  const cara = (m) => JSON.stringify(m);
  const vistas = todos.flatMap(({ rasgos: { muecas } }) =>
    MUECAS.map((cual) => cara(muecas[cual])),
  );
  assert.equal(new Set(vistas).size, 7 * MUECAS.length);
  // Las bocas en reposo también son siete, para leerse sin color ni nombre.
  const bocas = todos.map((f) => f.rasgos.muecas.reposo.boca);
  assert.equal(new Set(bocas).size, 7);
});
test("cada mueca es otro cuadro de la hoja", () => {
  const donde = MUECAS.map((m) =>
    cuadroDe(m)
      .map((v) => v.toFixed(3))
      .join(),
  );
  assert.equal(new Set(donde).size, MUECAS.length);
});
for (const ficha of todos)
  test(`${ficha.nombre}: anima sin armar nada nuevo y suelta lo suyo`, () => {
    const m = tintas();
    const { raiz, anima, suelta } = busto(ficha, m);
    const antes = mallas(raiz);
    assert.ok(antes.length <= 20, `${antes.length} dibujos`);
    let t = 0;
    for (const cual of MUECAS)
      for (let i = 0; i < 12; i++) anima((t += 0.13), cual, 1 / 12);
    assert.deepEqual(mallas(raiz), antes);
    raiz.updateMatrixWorld(true);
    for (const o of antes)
      assert.ok(o.matrixWorld.elements.every(Number.isFinite));
    const libres = new Set();
    for (const { geometry } of antes)
      geometry.addEventListener("dispose", () => libres.add(geometry));
    for (const material of Object.values(m))
      material.addEventListener("dispose", () => assert.fail("es de todos"));
    suelta();
    assert.equal(libres.size, new Set(antes.map((o) => o.geometry)).size);
  });
test("los brazos se preparan, van uno tras otro y regresan", () => {
  assert.equal(impulso(0, 0), 0);
  assert.ok(impulso(0.12, 0) < 0);
  assert.ok(impulso(0.42, 0) > impulso(0.42, 1));
  for (const i of [0, 1]) {
    assert.equal(impulso(0.75, i), 1);
    assert.equal(impulso(2, i), 0);
    const { grupo, mueve } = brazo(PIEL.miel.base, i, firme, tintas());
    mueve(1, 0.7, 1);
    const abre = grupo.rotation.y;
    mueve(1, 0.7, -1);
    assert.notEqual(grupo.rotation.y, abre, "ganar y perder no se parecen");
  }
});
test("solo reacciona a lo suyo", () => {
  const cual = (s) => alPasar(s)?.cual ?? null;
  const golpe = (fuerza) => ({ que: "golpe", golpe: { a: 0, b: 1, fuerza } });
  assert.equal(cual(golpe(300)), null, "un roce no le duele");
  assert.equal(cual(golpe(8000)), "golpe");
  for (const que of ["embestida", "picada"]) {
    assert.equal(cual({ que, lado: 1, como: "avisa" }), "trama");
    assert.equal(cual({ que, lado: 0, como: "avisa" }), null);
    assert.equal(cual({ que, lado: 0, como: "acierta", a: 1 }), "golpe");
    assert.equal(cual({ que, lado: 1, como: "falla" }), null);
  }
  assert.equal(cual({ que: "embestida", lado: 1, como: "rebota" }), "golpe");
  assert.equal(cual({ que: "marca", lado: 1, lugar: "cuerpo" }), "golpe");
  assert.equal(cual({ que: "rompe", lado: 0, lugar: "cuerpo" }), null);
});
test("manda cómo acabó; luego, lo que acaba de pasar", () => {
  assert.equal(mueca(1, 1, "golpe", true), "gana");
  assert.equal(mueca(1, 0, "trama", true), "pierde");
  assert.equal(mueca(1, null, "golpe", true), "golpe");
  // Se asoma o se va al vacío: cara de que se cae, y luego la de perder.
  for (const que of ["asoma", "caida"]) {
    assert.equal(alPasar({ que, lado: 1 })?.cual, "apuro");
    assert.equal(alPasar({ que, lado: 0 }), null);
  }
  assert.equal(mueca(1, 0, "apuro", false), "apuro");
  assert.equal(mueca(1, 0, undefined, false), "pierde");
  assert.equal(mueca(1, 1, "apuro", false), "gana");
  assert.equal(mueca(1, null, undefined, true), "apuro");
  assert.equal(mueca(0, null, undefined, false), "reposo");
  const solas = new Set();
  for (let t = 0; t < 12; t += 1 / 12)
    solas.add(mueca(t, null, undefined, false));
  assert.deepEqual([...solas].sort(), ["parpadea", "reojo", "reposo"]);
});

test("los siete tienen una entrada breve, que se puede saltar sin dejar una pose pendiente", () => {
  const firmas = new Set();
  for (const ficha of todos) {
    const { raiz, anima, suelta } = busto(ficha, tintas());
    function pose(t, presenta) {
      anima(t, "reposo", Infinity, presenta);
      raiz.updateMatrixWorld(true);
      return mallas(raiz).flatMap((m) => m.matrixWorld.elements);
    }
    assert.deepEqual(
      pose(0, true),
      pose(0, false),
      "sin movimiento al tiempo cero",
    );
    const marca = pose(0.63, true);
    assert.notDeepEqual(marca, pose(0.63, false), ficha.nombre);
    assert.deepEqual(
      pose(1.7, true),
      pose(1.7, false),
      "termina antes de la partida",
    );
    firmas.add(ficha.entrada);
    suelta();
  }
  assert.equal(firmas.size, todos.length);
});

test("el trompo se mantiene vertical en la palma aunque gire la muñeca", () => {
  const ficha = todos.find((f) => f.agarres[1] === "palma");
  const { grupo, mano, mueve } = brazo(
    PIEL[ficha.rasgos.piel].base,
    1,
    ficha.gesto,
    tintas(),
    ficha.derecha,
    "palma",
  );
  const objeto = mano.children.find((m) => m.isGroup);
  const vertical = new THREE.Vector3(0, 1, 0);
  const centro = objeto.position.clone();
  const primera = new THREE.Quaternion();
  for (const t of [0, 0.3, 0.65, 1.2, 1.7]) {
    mueve(t, t, 1);
    grupo.updateMatrixWorld(true);
    const giro = objeto.getWorldQuaternion(new THREE.Quaternion());
    assert.ok(
      vertical.clone().applyQuaternion(giro).distanceTo(vertical) < 1e-6,
    );
    assert.deepEqual(objeto.position, centro);
    if (!t) primera.copy(giro);
    else assert.ok(primera.angleTo(giro) > 0.1, "sí gira");
  }
});
