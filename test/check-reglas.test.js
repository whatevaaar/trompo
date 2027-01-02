// Las reglas de verdad (tools/repo-rules.json) contra archivos inventados: si
// alguien quita o afloja una, aquí se nota. Los topes se escriben a mano, como
// los dicen los ADR. El grupo `ci` tiene sus propias pruebas.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { esPuro } from "../tools/check-capas.js";
import { check, checkBundle } from "../tools/check-repo.js";

const REGLAS = JSON.parse(
  fs.readFileSync(new URL("../tools/repo-rules.json", import.meta.url), "utf8"),
);
const KB = 1024;
/** Lo que dice un grupo de reglas de unos archivos. */
const revisa = (grupo, ...entradas) =>
  check({ [grupo]: REGLAS[grupo] }, entradas).filter((p) => p.rule === grupo);
const malos = (grupo, ...entradas) =>
  revisa(grupo, ...entradas).map((p) => p.file);

test("cada grupo cita el ADR que lo explica", () => {
  const citas = Object.entries(REGLAS)
    .filter(([grupo]) => grupo !== "$comment")
    .map(([grupo, { adr }]) => [grupo, adr]);
  assert.deepEqual(Object.fromEntries(citas), {
    markdown: "0001",
    root: "0001",
    size: "0001",
    bundle: "0001",
    adrs: "0002",
    ci: "0003",
    capas: "0005",
    colores: "0024",
  });
});
test("markdown: README, HANDOFF, los ADR y la estética; nada más", () => {
  for (const path of [
    "README.md",
    "HANDOFF.md",
    "docs/adr/0001-x.md",
    "docs/estetica/guia-1.md",
  ])
    assert.deepEqual(malos("markdown", { path }), [], path);
  for (const path of ["PLAN.md", "docs/plan.md", "src/README.md"])
    assert.deepEqual(malos("markdown", { path }), [path]);
});
test("root: el código no vive en la raíz ni en carpetas nuevas", () => {
  const bien = ["package.json", "src/a.js", "test/a.js", "tools/a.js"];
  assert.deepEqual(malos("root", ...bien.map((path) => ({ path }))), []);
  assert.deepEqual(malos("root", { path: "game.js" }), ["game.js"]);
  assert.deepEqual(malos("root", { path: "lib/a.js" }), ["lib/"]);
});
test("size: los topes del ADR 0001", () => {
  for (const [path, medida, max] of [
    ["src/a.js", "lines", 400],
    ["src/a.css", "lines", 400],
    ["tools/a.js", "lines", 600],
    ["index.html", "lines", 600],
    ["test/a.test.js", "lines", 800],
    ["HANDOFF.md", "bytes", 60 * KB],
    ["assets/a.webp", "bytes", 600 * KB],
    ["test/e2e/a.js", "waits", 0],
  ]) {
    assert.deepEqual(malos("size", { path, [medida]: max }), [], path);
    assert.deepEqual(malos("size", { path, [medida]: max + 1 }), [path]);
  }
});
test("bundle: 1 MB de primera descarga y aparte, 100 KB de íconos, de arte y de vecinos, y 30 de tallar", () => {
  const pesa = (juego, icono, arte = 1, careo = 1, gubia = 1) =>
    checkBundle(
      REGLAS,
      (f) =>
        ({
          "dist/main.js": juego,
          "dist/arte-A.js": arte,
          "dist/careo-A.js": careo,
          "dist/banco-A.js": 0,
          "dist/gubia-A.js": gubia,
          "dist/apertura-A.js": 0,
          "dist/teatro-A.js": 0,
        })[f] ?? icono,
      () => [
        "main.js",
        "icono-512.png",
        "arte-A.js",
        "careo-A.js",
        "banco-A.js",
        "gubia-A.js",
        "apertura-A.js",
        "teatro-A.js",
      ],
    ).map((p) => p.file);
  const [descarga, iconos] = [KB * KB, 100 * KB];
  assert.deepEqual(pesa(descarga, iconos), []);
  assert.match(pesa(descarga + 1, iconos).join(), /^dist\/ \(primera descarga/);
  assert.deepEqual(pesa(descarga, iconos, iconos), []);
  assert.match(
    pesa(descarga, iconos, iconos + 1).join(),
    /^dist\/ \(el arte de las familias/,
  );
  assert.match(
    pesa(descarga, iconos, 1, iconos + 1).join(),
    /^dist\/ \(los vecinos y el taller/,
  );
  assert.match(pesa(descarga, iconos + 1).join(), /^dist\/ \(íconos/);
  assert.deepEqual(pesa(descarga, iconos, 1, 1, 30 * KB), []);
  assert.match(
    pesa(descarga, iconos, 1, 1, 30 * KB + 1).join(),
    /^dist\/ \(lo que talla el daño/,
  );
});
test("adrs: uno mal nombrado falla", () => {
  const text = "# ADR 0002 · X\n\nEstado: aceptada\n\ntools/check-repo.js";
  const bien = { path: "docs/adr/0002-x.md", text };
  assert.deepEqual(malos("adrs", bien), []);
  const path = "docs/adr/Decision.md";
  assert.deepEqual(malos("adrs", bien, { path, text }), [path]);
});

/** La tabla del ADR 0005, más `app` (ADR 0028): de quién importa cada capa. */
const CAPAS = {
  interfaz: ["entrada", "piezas", "base"],
  dibujo: ["fisica", "piezas", "base"],
  app: [],
  efectos: ["base"],
  entrada: ["base"],
  partida: ["fisica", "piezas", "base"],
  fisica: ["piezas", "base"],
  piezas: ["base"],
  base: [],
};
test("capas: cada una importa solo de las que dice el ADR 0005", () => {
  for (const [de, usa] of Object.entries(CAPAS))
    for (const a of ["main", ...Object.keys(CAPAS)]) {
      if (a === de) continue;
      const destino = a === "main" ? "main.js" : `${a}/b.js`;
      const avisos = revisa(
        "capas",
        { path: `src/${de}/a.js`, text: `import "../${destino}";` },
        { path: `src/${destino}`, text: "" },
      );
      const falla = avisos.some((p) => p.message.includes("no importa de"));
      assert.equal(falla, !usa.includes(a), `${de} → ${a}`);
    }
});
test("capas: los que unen importan de todas, y nadie más vive suelto", () => {
  const text = Object.keys(CAPAS)
    .filter((c) => c !== "app")
    .map((c) => `import "./${c}/b.js";`)
    .join("\n");
  const capas = Object.keys(CAPAS).map((c) => ({
    path: `src/${c}/b.js`,
    text: "",
  }));
  for (const f of ["main", "pelea", "sucesos"])
    assert.deepEqual(
      malos("capas", { path: `src/${f}.js`, text }, ...capas),
      [],
    );
  const suelto = { path: "src/suelto.js", text: "" };
  assert.deepEqual(malos("capas", suelto), [suelto.path]);
});
test("capas: cuáles son puras, y que no importen lo que no lo es", () => {
  const puras = Object.keys(CAPAS).filter((c) =>
    esPuro(REGLAS.capas, `src/${c}/a.js`),
  );
  const esperadas = ["base", "piezas", "fisica", "partida", "entrada"];
  assert.deepEqual(puras.sort(), esperadas.sort());
  const trato = { path: "src/app/trato.js", text: 'import "./b.js";' };
  const otro = { path: "src/app/b.js", text: "" };
  assert.deepEqual(malos("capas", trato, otro), [trato.path]);
});
test("capas: un ciclo falla aunque sea de la misma capa", () => {
  const a = { path: "src/base/a.js", text: 'import "./b.js";' };
  const b = { path: "src/base/b.js", text: 'import "./a.js";' };
  assert.deepEqual(malos("capas", a, b), [a.path]);
});
test("colores: en el código, el CSS y la página, salvo en las tintas", () => {
  const tintas = { path: "src/piezas/tintas.js", text: 'x = "#cf2430"' };
  assert.deepEqual(malos("colores", tintas), []);
  for (const [path, text] of [
    ["src/dibujo/a.js", 'x = "#cf2430"'],
    ["src/a.css", "a{color:#cf2430}"],
    ["index.html", '<meta content="#cf2430" />'],
  ])
    assert.deepEqual(malos("colores", tintas, { path, text }), [path]);
});
test("colores: a mano solo se mueve y se mide", () => {
  const tintas = { path: "src/piezas/tintas.js", text: "" };
  const con = (text) => malos("colores", tintas, { path: "src/a.js", text });
  for (const bien of ["height", "translate", "width"])
    assert.deepEqual(con(`e.style.${bien} = a`), [], bien);
  assert.deepEqual(con('e.style.setProperty("--tira", a)'), []);
  for (const mal of ["color", "background", "cssText", "display", "opacity"])
    assert.deepEqual(con(`e.style.${mal} = a`), ["src/a.js"], mal);
});
