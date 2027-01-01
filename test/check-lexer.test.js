// El lexer que leen las revisiones de capas y de colores: si confunde código
// con texto, las dos dejan de ver.
import assert from "node:assert/strict";
import test from "node:test";
import { lexJs, resolve } from "../tools/lexer.js";

const textos = (src) => lexJs(src).literals.map((l) => l.text);
const codigo = (src) => lexJs(src).code;

test("las cadenas salen del código y dejan su índice", () => {
  assert.deepEqual(lexJs(`a = "uno" + 'dos'`), {
    code: 'a = "#0" + "#1"',
    literals: [
      { text: "uno", whole: true },
      { text: "dos", whole: true },
    ],
  });
});
test("una comilla escapada o de la otra no cierra la cadena", () => {
  assert.deepEqual(textos(String.raw`a = "di \"ya\""; b = "fin"`), [
    String.raw`di \"ya\"`,
    "fin",
  ]);
  assert.deepEqual(textos(`a = "it's"; b = 'x"y'`), ["it's", 'x"y']);
});
test("los comentarios se borran sin mover las líneas", () => {
  assert.equal(codigo('a; // "no"\nb;'), "a; \nb;");
  assert.equal(codigo('a; /* "x"\n y */ b;'), "a;       \n      b;");
  assert.equal(codigo("a; /* sin cerrar"), "a;              ");
  assert.deepEqual(textos('// "no"\n/* `tampoco` */ "sí"'), ["sí"]);
  assert.deepEqual(textos('a = "http://x" // "no"'), ["http://x"]);
});
test("el #! del principio no es código", () => {
  assert.equal(codigo("#!/usr/bin/env node\na;"), "\na;");
  assert.equal(codigo("#!/usr/bin/env node"), "");
});
test("una plantilla sin huecos es una cadena entera", () => {
  assert.deepEqual(lexJs("a = `uno\n\\`dos`;").literals, [
    { text: "uno\n\\`dos", whole: true },
  ]);
});
test("los huecos de una plantilla son código, y sus trozos no son enteros", () => {
  const { code, literals } = lexJs('`a${ f({ k: "b" }) }c${`d${e}`}`; g');
  assert.match(code, /f\(\{ k: "#1" \}\)/);
  assert.match(code, /\be\b/);
  assert.match(code, /; g$/);
  assert.deepEqual(
    literals.filter((l) => l.text).map((l) => [l.text, l.whole]),
    [
      ["a", false],
      ["b", true],
      ["c", false],
      ["d", false],
    ],
  );
});
test("una expresión regular no abre cadenas ni comentarios", () => {
  for (const antes of ["a = ", "f(", "return ", "a && ", "{}\n"])
    assert.deepEqual(textos(`${antes}/["'/*]\\//g; b = "x"`), ["x"], antes);
});
test("una división no es una expresión regular", () => {
  for (const division of ["a / 2", "a() / 2", "a[0] / 2", "4 / 2"])
    assert.deepEqual(textos(`${division}; b = "x" / c`), ["x"], division);
});
test("resolve: la ruta de un import, desde la raíz", () => {
  assert.equal(resolve("src/a/b.js", "./c.js"), "src/a/c.js");
  assert.equal(resolve("src/a/b.js", "../d/c.js"), "src/d/c.js");
  assert.equal(resolve("src/a/b.js", "../../raiz.js"), "raiz.js");
});
test(
  "dividir después de ++ no esconde la cadena que sigue",
  { todo: "«++» cuenta como si abriera una expresión regular" },
  () => assert.deepEqual(textos('a = i++ / 2; b = "x"'), ["x"]),
);
test(
  "una expresión regular después de un if no abre cadenas",
  { todo: "después de «)» toda «/» cuenta como división" },
  () => assert.deepEqual(textos('if (a) /"/.test(b); c = "x"'), ["x"]),
);
