// El trompo del abuelo (ADR 0044): con quién se empieza y cómo le llega a quien ya
// jugaba.
import assert from "node:assert/strict";
import { test } from "node:test";

import { deFrente } from "../src/interfaz/apertura/renegado.js";
import { empieza } from "../src/partida/campana.js";
import { activo, nuevo } from "../src/piezas/juego.js";
import { escribe, lee } from "../src/piezas/lectura.js";
import { muda } from "../src/piezas/mudanza.js";
import {
  GOLPES,
  RENEGADO,
  conElRenegado,
  esElRenegado,
  hereda,
} from "../src/piezas/renegado.js";

test("quien empieza, empieza con El Renegado", () => {
  const j = muda({}, 5);
  assert.deepEqual(activo(j).pinta, RENEGADO);
  assert.equal(hereda(j), j, "no le llega dos veces");
});
test("a quien ya jugaba le llega aparte y nada de lo suyo cambia", () => {
  const j = nuevo(5);
  const con = hereda(j);
  assert.deepEqual(con.trompos.slice(0, -1), j.trompos);
  const el = activo(con);
  assert.ok(esElRenegado(el.pinta));
  assert.ok(!j.trompos.some((t) => t.id === el.id));
  assert.ok(con.caja.includes(el.id), "está en la caja");
  assert.equal(hereda(con), con);
});
test("con una partida a medias, se sigue con el que se jugaba", () => {
  const r = empieza(nuevo(5), [1], null);
  assert.ok(r.ok);
  const con = hereda(r.juego);
  assert.equal(con.activo, r.juego.activo);
  assert.equal(con.trompos.length, r.juego.trompos.length + 1);
});
test("se guarda y se lee igual, y repintado sigue siendo él", () => {
  const j = conElRenegado(nuevo(5));
  const r = lee(escribe(j), 1);
  assert.equal(r.rescatado, false);
  assert.deepEqual(r.juego, j);
  assert.ok(esElRenegado({ ...RENEGADO, colores: { base: "azul" } }));
});
test("dándole una vuelta salen los tres golpes, uno a la vez", () => {
  const pasos = Array.from({ length: 360 }, (_, i) => deFrente(i / 360));
  const salen = pasos.filter((g, i) => g && g !== pasos.at(i - 1));
  assert.deepEqual(new Set(salen), new Set(Object.keys(GOLPES)));
  assert.equal(salen.length, 3);
  assert.equal(deFrente(0), undefined, "al limpiarlo todavía no se ve ninguno");
});
