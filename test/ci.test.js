// Qué corre el CI y cuándo pasa (ADR 0003).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import test from "node:test";
import { checkCi } from "../tools/check-ci.js";
import {
  alcance,
  baseVerde,
  decide,
  pide,
  vale,
  veredicto,
} from "../tools/ci-plan.js";

const lee = (f) => fs.readFileSync(f, "utf8");
const reglas = JSON.parse(lee("tools/repo-rules.json"));
const conf = reglas.ci.plan;
const archivos = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter((f) => f && fs.existsSync(f));
const alcances = Object.fromEntries(
  Object.entries(conf.grupos).map(([g, { raices }]) => [
    g,
    alcance(raices, archivos, lee),
  ]),
);
const grupos = (...cambios) => Object.keys(pide(conf, cambios, alcances));

// --- A dónde llega cada grupo -----------------------------------------------

test("el alcance sale de los imports de verdad", () => {
  const { balance, e2e } = alcances;
  for (const f of [
    "tools/campo.js",
    "tools/contras.js",
    "tools/juega.js",
    "tools/balance-controles.json",
    "src/partida/picada.js",
    "src/fisica/mundo.js",
    "src/piezas/catalogo.js",
    "src/base/rng.js",
  ])
    assert.ok(balance.has(f), f);
  assert.ok(![...balance].some((f) => /^src\/(dibujo|interfaz|main)/.test(f)));
  for (const f of ["test/e2e/patio.js", "src/interfaz/menu.css", "index.html"])
    assert.ok(e2e.has(f), f);
});
test("sigue rutas, carpetas y hojas de estilo; lo ilegible falla", () => {
  const repo = {
    "a.js": 'import "./b.js"; import "three"; lee(`./datos/${x}.json`);',
    "b.js": 'const u = new URL("./c.json", import.meta.url); // "./no.js"',
    "c.json": "{}",
    "no.js": "",
    "datos/1.json": "",
    "e.css": '@import "./f.css"; a { background: url("g.png") }',
    "f.css": "",
    "g.png": "",
    "roto.js": 'import "./nada.js";',
    "ciego.js": "import(cual);",
  };
  const de = (...r) => [...alcance(r, Object.keys(repo), (f) => repo[f])];
  assert.deepEqual(de("a.js").sort(), [
    "a.js",
    "b.js",
    "c.json",
    "datos/1.json",
  ]);
  assert.deepEqual(de("e.css").sort(), ["e.css", "f.css", "g.png"]);
  for (const r of ["roto.js", "ciego.js", "falta.js"])
    assert.throws(() => de(r));
});

// --- Qué pide cada cambio ---------------------------------------------------

test("cada cambio pide lo suyo", () => {
  assert.deepEqual(
    grupos("HANDOFF.md", "docs/adr/0003-main-siempre-en-verde.md"),
    [],
  );
  assert.deepEqual(grupos("test/partida.test.js", "eslint.config.js"), []);
  assert.deepEqual(grupos("src/dibujo/marcas.js"), ["e2e"]);
  assert.deepEqual(grupos("tools/contras.js"), ["balance"]);
  assert.deepEqual(grupos("src/partida/picada.js"), ["e2e", "balance"]);
});
test("dependencias, el workflow y lo que nadie conoce piden todo", () => {
  for (const f of [
    "package-lock.json",
    ".github/workflows/ci.yml",
    "tools/ci-plan.js",
    "tools/ci-partes.json",
    "algo/nuevo.bin",
  ])
    assert.deepEqual(grupos("README.md", f), ["e2e", "balance"], f);
});

// --- El plan ----------------------------------------------------------------

const PR = { evento: "pull_request", borrador: false, antes: null };
const estados = (datos) =>
  Object.values(decide(conf, { ...PR, ...datos })).map((p) => p.estado);

test("el plan dice por qué corre o no cada grupo", () => {
  const pedido = { e2e: "cambió x" };
  assert.deepEqual(estados({ pedido }), ["corre", "no toca"]);
  assert.deepEqual(estados({ pedido, borrador: true }), [
    "borrador",
    "no toca",
  ]);
  assert.deepEqual(estados({ pedido, antes: "la 7" }), ["ya pasó", "ya pasó"]);
  assert.deepEqual(estados({ pedido: null }), ["corre", "corre"]);
  const aMano = { evento: "workflow_dispatch", antes: "la 7", borrador: true };
  assert.deepEqual(estados({ pedido, ...aMano }), ["corre", "corre"]);
});

// --- El veredicto -----------------------------------------------------------

const CAROS = ["e2e", "balance", "campo", "campo-junto"];
/** Lo que GitHub le da a `regression`. */
function needs(plan, resultados = {}) {
  const corre = { e2e: plan.e2e, balance: plan.balance };
  const de = (id) => corre[id] ?? plan.balance;
  return {
    basico: { result: "success", outputs: { plan: JSON.stringify(plan) } },
    ...Object.fromEntries(
      CAROS.map((id) => [
        id,
        { result: de(id).estado === "corre" ? "success" : "skipped" },
      ]),
    ),
    ...resultados,
  };
}
const plan = (datos) => decide(conf, { ...PR, ...datos });
const juzga = (n) => {
  const { bien, completo } = veredicto(conf, n);
  return [bien, completo];
};
const TODO = plan({ pedido: null });
const NADA = plan({ pedido: {} });

test("pasa si corrió todo, o si lo omitido está en el plan", () => {
  assert.deepEqual(juzga(needs(TODO)), [true, true]);
  assert.deepEqual(juzga(needs(NADA)), [true, true]);
  assert.deepEqual(juzga(needs(plan({ antes: "la 7" }))), [true, true]);
  const { lineas } = veredicto(conf, needs(NADA));
  assert.match(lineas.join("\n"), /e2e: skipped · no toca/);
});
test("un borrador pasa, pero no cuenta como completo", () => {
  const pedido = { e2e: "cambió x" };
  const n = needs(plan({ pedido, borrador: true }));
  assert.deepEqual(juzga(n), [true, false]);
  // Si no le tocaba nada caro, no le falta nada.
  const doc = needs(plan({ pedido: {}, borrador: true }));
  assert.deepEqual(juzga(doc), [true, true]);
});
test("no pasa si algo falló, se canceló o no corrió sin motivo", () => {
  for (const id of ["basico", ...CAROS])
    for (const result of ["failure", "cancelled", "skipped"]) {
      const n = needs(TODO);
      n[id] = { ...n[id], result };
      assert.deepEqual(juzga(n), [false, false], `${id} ${result}`);
    }
  // Omitido por el plan, pero cancelado o en rojo, tampoco.
  for (const result of ["failure", "cancelled"])
    assert.equal(juzga(needs(NADA, { campo: { result } }))[0], false);
});
test("no pasa sin plan, con uno raro o si falta un trabajo", () => {
  const omitido = needs(NADA);
  for (const outputs of [{}, { plan: "" }, { plan: "{}" }, { plan: "null" }])
    assert.equal(
      juzga({ ...omitido, basico: { result: "success", outputs } })[0],
      false,
    );
  const raro = needs({ ...NADA, e2e: { estado: "quién sabe", por: "" } });
  raro.e2e = { result: "skipped" };
  assert.equal(juzga(raro)[0], false);
  const { campo: _, ...sinCampo } = needs(TODO);
  assert.equal(juzga(sinCampo)[0], false);
  assert.equal(
    juzga({ ...needs(TODO), otro: { result: "skipped" } })[0],
    false,
  );
  assert.equal(juzga({})[0], false);
});

// --- Con qué se compara -----------------------------------------------------

test("la base es el último main verde de esta historia", () => {
  const c = (head_sha, mas) => ({
    head_sha,
    event: "push",
    head_branch: "main",
    conclusion: "success",
    ...mas,
  });
  const corridas = [
    c("rojo", { conclusion: "failure" }),
    c("ajeno", { event: "pull_request" }),
    c("adelante"),
    c("bueno"),
    c("viejo"),
  ];
  const historia = (sha) => sha !== "adelante";
  assert.equal(baseVerde(corridas, historia), "bueno");
  assert.equal(baseVerde([], historia), null);
});
test("el comprobante solo vale de una corrida verde de este repo", () => {
  const c = {
    conclusion: "success",
    path: "ci.yml",
    head_repository: { full_name: "yo/trompo" },
  };
  const si = (mas) => vale({ ...c, ...mas }, "ci.yml", "yo/trompo");
  assert.ok(si({}));
  assert.ok(!si({ conclusion: "failure" }) && !si({ conclusion: null }));
  assert.ok(!si({ path: "otro.yml" }));
  assert.ok(!si({ head_repository: { full_name: "otro/trompo" } }));
});

// --- La forma del workflow --------------------------------------------------

test("check:repo no deja omitir un trabajo fuera del plan", () => {
  const entradas = archivos.map((path) => ({ path, text: lee(path) }));
  const { workflow } = reglas.ci;
  const con = (de, a) => {
    const text = lee(workflow).replace(/\r\n/g, "\n");
    assert.ok(text.includes(de), de);
    return checkCi(reglas, [
      ...entradas.filter((e) => e.path !== workflow),
      { path: workflow, text: text.replace(de, a) },
    ]).length;
  };
  const IF = "    if: ${{ needs.basico.outputs.e2e != 'no' }}\n";
  assert.equal(con("jobs:", "jobs:"), 0);
  assert.ok(con(IF, "    if: false\n"));
  assert.ok(con(IF, ""));
  assert.ok(con("  basico:\n", "  basico:\n    if: github.actor\n"));
  assert.ok(con("needs: [basico, e2e, ", "needs: [basico, "));
  assert.ok(con("ci.js veredicto", "ci.js veredicto || true"));
});
