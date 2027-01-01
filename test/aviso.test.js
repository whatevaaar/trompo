// Lo que dura un aviso (ADR 0036): con el reloj del juego, para que se alcance a leer
// también en un aparato lento.
import assert from "node:assert/strict";
import test from "node:test";
import { aviso } from "../src/interfaz/aviso.js";

/** Lo más que avanza el juego en un cuadro, por lento que vaya (main.js). */
const CUADRO = 0.05;

function escrito() {
  const e = { texto: "", ademas: "", veces: 0 };
  const a = aviso((texto, ademas) =>
    Object.assign(e, { texto, ademas, veces: e.veces + 1 }),
  );
  return { e, a };
}

test("un aviso se ve los mismos cuadros aunque cada uno tarde segundos", () => {
  const { e, a } = escrito();
  a.di("Te sacó Chispa", 1.7, "Chispa lleva 1 de 3.");
  assert.deepEqual(
    [e.texto, e.ademas],
    ["Te sacó Chispa", "Chispa lleva 1 de 3."],
  );
  let cuadros = 0;
  for (; e.texto && cuadros < 100; cuadros++) a.avanza(CUADRO);
  assert.ok(cuadros >= 34 && cuadros <= 35, `${cuadros} cuadros`);
  // Ya quitado, no se vuelve a escribir en cada cuadro.
  const { veces } = e;
  for (let i = 0; i < 10; i++) a.avanza(CUADRO);
  assert.equal(e.veces, veces);
});
test("en pausa espera, y sin decir cuánto se queda hasta el que sigue", () => {
  const { e, a } = escrito();
  a.di("¡Le caíste encima!", 1.4);
  for (let i = 0; i < 1000; i++) a.avanza(0);
  assert.equal(e.texto, "¡Le caíste encima!");
  a.di("Abre Chispa");
  for (let i = 0; i < 1000; i++) a.avanza(CUADRO);
  assert.equal(e.texto, "Abre Chispa");
  a.di("Otro", 1);
  a.avanza(0.5);
  a.di("El que sigue", 1);
  a.avanza(0.6);
  assert.equal(e.texto, "El que sigue");
});
