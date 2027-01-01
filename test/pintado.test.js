// La pinta por campos (ADR 0039): qué se puede escoger y que el nombre se lea.
import assert from "node:assert/strict";
import test from "node:test";
import { COLORES, contraria, contrarias, pinta } from "../src/piezas/pinta.js";
import {
  OPCIONES,
  PINTURAS,
  abiertas,
  deSemilla,
  lee,
  paraDibujar,
  paraRivales,
  repinta,
  seLee,
} from "../src/piezas/pintado.js";
import { TINTA, TINTAS, contraste as suyo } from "../src/piezas/tintas.js";
import { contraste } from "./contraste.js";

const TODAS = Object.keys(TINTAS);

test("el contraste del juego es el de WCAG", () => {
  for (const a of TODAS)
    for (const b of [...Object.values(TINTAS), TINTA])
      assert.ok(Math.abs(suyo(TINTAS[a], b) - contraste(TINTAS[a], b)) < 1e-9);
});
test("las de siempre se leen, y las que se confunden no pasan", () => {
  for (const c of COLORES) assert.ok(seLee(c), JSON.stringify(c));
  for (const [base, cara] of [
    ["rojo", "azul"],
    ["azul", "turquesa"],
    ["rosa", "rojo"],
    ["oro", "oro"],
  ])
    assert.equal(
      seLee({ base, cara, filo: "papel" }),
      false,
      `${cara}/${base}`,
    );
  assert.equal(seLee({ base: "rojo", cara: "oro", filo: "rojo" }), false);
  // Con cualquier pintura hay de dónde escoger letra.
  for (const base of TODAS) {
    const sirven = TODAS.filter((cara) =>
      seLee({ base, cara, filo: TODAS.find((f) => f !== base) }),
    );
    assert.ok(sirven.length >= 2, `${base}: ${sirven}`);
  }
});
test("se cambia por campos, solo con lo que ya se ganó", () => {
  const g = deSemilla(77);
  const r = repinta(g, { base: "turquesa", cara: "papel" }, []);
  assert.equal(r.motivo, "falta-ganarla");
  const si = repinta(g, { base: "turquesa", cara: "oro", filo: "papel" }, [
    "turquesa",
  ]);
  assert.deepEqual(si.pinta, {
    ...g,
    colores: { ...g.colores, base: "turquesa", cara: "oro", filo: "papel" },
  });
  assert.equal(repinta(g, { base: "verde" }, []).motivo, "opcion-invalida");
  assert.equal(repinta(g, { toString: "x" }, []).motivo, "opcion-invalida");
  assert.equal(
    repinta(g, { base: "azul", cara: "rojo" }, []).motivo,
    "no-se-lee",
  );
  for (const [campo, opciones] of Object.entries(OPCIONES)) {
    const antes = abiertas(campo, []).length;
    assert.ok(antes >= 3);
    assert.equal(abiertas(campo, PINTURAS).length, opciones.length);
  }
});
test("una guardada que no se entiende completa conserva lo demás", () => {
  const g = { ...deSemilla(77), cono: "aros", letra: "gorda" };
  assert.deepEqual(lee(g, 1), g);
  const rara = lee({ ...g, cono: "zigzag", nombre: 3 }, 1);
  assert.deepEqual(rara, { ...g, cono: deSemilla(77).cono });
  const ciega = { ...g.colores, base: "azul", cara: "azul" };
  assert.deepEqual(lee({ ...g, colores: ciega }, 1), g);
  for (const nada of [null, 3, "x", []])
    assert.deepEqual(lee(nada, 9), deSemilla(9));
});
test("con las pinturas ganadas, los vecinos no salen de un color parecido", () => {
  for (const [base, parecida] of [
    ["turquesa", "azul"],
    ["rosa", "rojo"],
  ]) {
    const g = deSemilla(3);
    const mia = paraDibujar({ ...g, colores: { ...g.colores, base } }, "Yo");
    for (let i = 0; i < 60; i++) {
      let n = i;
      const semilla = () => n++;
      const suyas = [
        contraria(paraRivales(mia), semilla),
        ...contrarias(paraRivales(mia), semilla),
      ].map((p) => p.colores.base);
      assert.ok(!suyas.includes(parecida) && !suyas.includes(base));
    }
  }
  assert.deepEqual(paraRivales(pinta(4)), pinta(4));
});
