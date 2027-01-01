// La revisión de colores (ADR 0024): lo que no prueba test/colores.test.js,
// que es dónde mira, qué dice y cómo se configura.
import assert from "node:assert/strict";
import test from "node:test";
import { checkColores } from "../tools/check-colores.js";

const FUENTE = "src/tintas.js";
const REGLA = {
  colores: {
    adr: "0024",
    files: "^(src/|index\\.html$)",
    fuente: FUENTE,
    estilos: ["width", "--tira"],
  },
};
const revisa = (path, text) =>
  checkColores(REGLA, [
    { path: FUENTE, text: "" },
    { path, text },
  ]);
const MAL = 'x = "#cf2430"';

test("sin la regla no se revisa nada", () => {
  assert.deepEqual(checkColores({}, [{ path: "src/a.js", text: MAL }]), []);
});
test("el aviso dice qué archivo, qué color y de dónde se toma", () => {
  const [p, ...mas] = revisa("src/a.js", `${MAL}; y = ["#cf2430", "white"]`);
  assert.equal(mas.length, 0);
  assert.deepEqual([p.rule, p.adr, p.file], ["colores", "0024", "src/a.js"]);
  assert.equal(p.message, "color escrito a mano: #cf2430, white.");
  assert.match(p.fix, /src\/tintas\.js/);
});
test("el aviso de un estilo dice cuál es y qué usar en su lugar", () => {
  const [p, ...mas] = revisa("src/a.js", "e.style.color = a");
  assert.equal(mas.length, 0);
  assert.equal(p.file, "src/a.js");
  assert.equal(p.message, "estilo puesto a mano: color.");
  assert.match(p.fix, /clase o un atributo `data-`/);
});
test("solo la fuente escribe colores, y tiene que existir", () => {
  const con = (path) => checkColores(REGLA, [{ path, text: MAL }]);
  assert.deepEqual(con(FUENTE), []);
  const [p, ...mas] = con("tools/a.js");
  assert.equal(mas.length, 0);
  assert.equal(p.file, FUENTE);
  assert.match(p.message, /no existe/);
  assert.match(p.fix, /colores\.fuente/);
});
test("mira solo los archivos de la regla, y salta los que no son texto", () => {
  assert.deepEqual(revisa("tools/a.js", MAL), []);
  assert.deepEqual(revisa("src/a.webp", null), []);
  assert.equal(revisa("src/sub/a.js", MAL).length, 1);
});
test("los colores modernos, con transparencia y dentro de otro texto", () => {
  for (const mal of [
    'x = "#cf243080"',
    'x = "oklch(50% 0.1 20)"',
    'x = "1px solid #cf2430"',
    "x = `1px solid #cf2430 ${y}`",
  ])
    assert.equal(revisa("src/a.js", mal).length, 1, mal);
  const css = "a{background:linear-gradient(red,var(--oro))}";
  assert.match(revisa("src/a.css", css)[0].message, /: red\.$/);
});
test("quitar o leer un estilo sigue la misma lista", () => {
  for (const bien of ['e.style.removeProperty("--tira")', "e.style?.width"])
    assert.deepEqual(revisa("src/a.js", bien), [], bien);
  for (const mal of [
    'e.style.removeProperty("--rojo")',
    'e.style["color"] = a',
    'e["style"].color = a',
    "x = `<p style=${a}>`",
  ])
    assert.equal(revisa("src/a.js", mal).length, 1, mal);
});

test("en una página también cuentan los <style> y la comilla simple", () => {
  for (const mal of [
    "<style>a{color:#fff}</style>",
    '<style media="print">\na { color: darkred; }\n</style>',
    "<meta content='#fff'>",
  ])
    assert.equal(revisa("index.html", mal).length, 1, mal);
  const bien = "<style>#cae{color:var(--rojo)}</style><p class='rojo'></p>";
  assert.deepEqual(revisa("index.html", bien), []);
});
test("un comentario de HTML no cuenta, y lo que sigue sí", () => {
  const nota = '<!-- <meta content="#fff" />\n<p style="top:0"> -->';
  assert.deepEqual(revisa("index.html", nota), []);
  const mal = `${nota}<meta content="#fff" /><!-- fin -->`;
  assert.equal(revisa("index.html", mal).length, 1);
});
test("todos los nombres de color de CSS cuentan", () => {
  for (const mal of ["darkred", "RebeccaPurple", "lightgoldenrodyellow"]) {
    assert.equal(revisa("src/a.css", `a{color:${mal}}`).length, 1, mal);
    assert.equal(revisa("src/a.js", `x = "${mal}"`).length, 1, mal);
  }
  for (const bien of ["transparent", "currentcolor", "var(--red)"])
    assert.deepEqual(revisa("src/a.css", `a{color:${bien}}`), [], bien);
});
test("un nombre cuenta en un valor de CSS, no en una frase ni en código", () => {
  for (const mal of [
    'x = "1px solid white"',
    "x = `${n}px solid white`",
    'x = "linear-gradient(to right, gold 10%, var(--oro))"',
  ])
    assert.equal(revisa("src/a.js", mal).length, 1, mal);
  for (const bien of [
    'x = "No seas tan gacho"',
    'x = "Chocolate para todos"',
    'x = "1px solid"',
    "const tan = red.gold",
  ])
    assert.deepEqual(revisa("src/a.js", bien), [], bien);
});
test("una variable armada con otra permitida no pasa", () => {
  for (const mal of [
    "e.style.setProperty(`--tira${n}`, a)",
    'e.style.setProperty("--tira" + n, a)',
  ])
    assert.equal(revisa("src/a.js", mal).length, 1, mal);
});
