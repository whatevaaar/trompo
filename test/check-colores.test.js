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

/** Lo que hoy se escapa: cada caso debería dar un aviso. */
for (const [que, path, text] of [
  ["un color en un <style>", "index.html", "<style>a{color:#fff}</style>"],
  ["un atributo con comilla simple", "index.html", "<meta content='#fff'>"],
  ["un nombre de CSS poco común", "src/a.css", "a{color:darkred}"],
  ["un nombre dentro de otro texto", "src/a.js", 'x = "1px solid white"'],
  [
    "una variable armada con otra permitida",
    "src/a.js",
    "e.style.setProperty(`--tira${n}`, a)",
  ],
])
  test(`${que} no pasa`, { todo: "hoy la revisión no lo ve" }, () =>
    assert.equal(revisa(path, text).length, 1),
  );
test(
  "un comentario de HTML no cuenta",
  { todo: "hoy la revisión lo marca" },
  () =>
    assert.deepEqual(
      revisa("index.html", '<!-- <meta content="#fff" /> -->'),
      [],
    ),
);
