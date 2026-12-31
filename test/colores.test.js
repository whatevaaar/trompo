// La paleta (ADR 0024): los medios tonos, los contrastes y la revisión que no
// deja escribir colores fuera de ella.
import assert from "node:assert/strict";
import test from "node:test";
import {
  aguada,
  cuarto,
  medio,
  OFICIOS,
  papel,
  TINTA,
} from "../src/piezas/tintas.js";
import { checkColores } from "../tools/check-colores.js";
import { contraste } from "./contraste.js";

const REGLA = {
  colores: {
    adr: "0024",
    files: "^src/",
    fuente: "src/tintas.js",
    estilos: ["width", "--tira"],
  },
};
/** Lo que dice la revisión de un archivo. */
const revisa = (path, text) =>
  checkColores(REGLA, [
    { path: "src/tintas.js", text: 'x = "#123456"' },
    { path, text },
  ]);

test("los medios tonos van por cuartos entre dos tintas", () => {
  assert.equal(cuarto("#000000", "#ff8040"), "#402010");
  assert.equal(medio("#000000", "#ff8040"), "#804020");
  assert.equal(medio("#102030", "#102030"), "#102030");
  assert.equal(aguada("#102030", 100), "#102030ff");
  assert.equal(aguada("#102030", 0), "#10203000");
});
test("los oficios se leen: texto en papel y papel en lo que se toca", () => {
  const { fondo, texto, juega, mio, rival, peligro, lugar, tesoro, puesto } =
    OFICIOS;
  assert.ok(contraste(texto, fondo) >= 7);
  for (const c of [juega, mio, rival, peligro, lugar, tesoro])
    assert.ok(contraste(papel.base, c) >= 4.5, c);
  assert.ok(contraste(TINTA, puesto) >= 4.5);
  const todos = Object.values(OFICIOS);
  assert.equal(new Set(todos).size, todos.length, "un color, un oficio");
});
test("un color fuera de la paleta no pasa", () => {
  for (const mal of [
    'x = "#cf2430"',
    'x = "#fff"',
    "x = `rgb(${r} 0 0)`",
    'x = "hsl(20 50% 50%)"',
    "x = 0xcf2430",
    'x = "white"',
  ])
    assert.equal(revisa("src/a.js", mal).length, 1, mal);
  for (const mal of ["#fff", "rgb(0 0 0 / 5%)", "1px solid black"])
    assert.equal(revisa("src/a.css", `a{border:${mal}}`).length, 1, mal);
  assert.equal(revisa("src/a.html", '<meta content="#9c5426" />').length, 1);
});
test("lo que no es color pasa: comentarios, ids, el paso del azar", () => {
  for (const bien of [
    '// el rojo, "#cf2430"',
    'x = "#mesa"',
    "x = 0x6d2b79f5",
    'x = "rojo"',
    "x = rojo.base",
  ])
    assert.deepEqual(revisa("src/a.js", bien), [], bien);
  const css = "/* #fff */ #cae:hover{color:var(--rojo);white-space:nowrap}";
  assert.deepEqual(revisa("src/a.css", css), []);
});
test("a mano solo se mueve y se mide", () => {
  for (const bien of ["e.style.width = a", 'e.style.setProperty("--tira", a)'])
    assert.deepEqual(revisa("src/a.js", bien), [], bien);
  for (const mal of [
    "e.style.color = a",
    "e.style.cssText = a",
    'e.style.setProperty("--rojo", a)',
    "e.style.setProperty(cual, a)",
    "Object.assign(e.style, a)",
    'e.setAttribute("style", a)',
  ])
    assert.equal(revisa("src/a.js", mal).length, 1, mal);
  assert.equal(revisa("src/a.html", '<p style="top:0"></p>').length, 1);
});
