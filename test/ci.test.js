// Qué corre el CI y cuándo pasa (ADR 0003).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import test from "node:test";
import * as esbuild from "esbuild";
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
test("llega a todo lo que se compila y a todo lo que se juega", async () => {
  const junta = async (entryPoints, mas) => {
    const { metafile } = await esbuild.build({
      entryPoints,
      bundle: true,
      write: false,
      metafile: true,
      outdir: "dist",
      format: "esm",
      logLevel: "error",
      ...mas,
    });
    return Object.keys(metafile.inputs);
  };
  const juego = await junta(
    ["src/main.js", "src/estilo.css", "src/app/sw.js", "src/app/retiro.js"],
    { loader: { ".woff2": "empty" } },
  );
  for (const f of juego.filter((q) => !/(^|\/)node_modules\//.test(q)))
    assert.ok(alcances.e2e.has(f), f);
  const suelto = /^(test\/e2e|assets\/icono)\//;
  for (const f of archivos.filter((q) => suelto.test(q)))
    assert.ok(alcances.e2e.has(f), f);
  // El trabajo de balance no instala nada: un paquete de npm lo rompería.
  const mesa = await junta(["tools/balance.js"], { platform: "node" });
  for (const f of mesa) assert.ok(alcances.balance.has(f), f);
});
test("sigue rutas, carpetas y hojas de estilo; lo ilegible falla", () => {
  const repo = {
    "a.js": 'import "./b.js"; import "three"; lee(`./datos/${x}.json`);',
    "b.js": 'const u = new URL("./c.json", import.meta.url); // "./no.js"',
    "c.json": "{}",
    "no.js": "",
    "datos/1.json": "",
    "e.css":
      '@import "./f.css"; a { background: url("g.png"), url("data:x,y") }',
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
    // esbuild también la lee.
    "tsconfig.json",
    "vercel.json",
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

const entradas = archivos.map((path) => ({
  path,
  text: lee(path).replace(/\r\n/g, "\n"),
}));
/** Las quejas de check-ci si ese archivo dijera otra cosa. */
function quejas(file, cambia) {
  const { text } = entradas.find((e) => e.path === file) ?? {};
  const nuevo = cambia(text);
  assert.notEqual(nuevo, text, file);
  const otras = entradas.filter((e) => e.path !== file);
  return checkCi(reglas, [
    ...otras,
    ...(nuevo === null ? [] : [{ path: file, text: nuevo }]),
  ]).map((q) => `${q.file}: ${q.message}`);
}
const { workflow, parts } = reglas.ci;

test("check:repo no deja omitir un trabajo fuera del plan", () => {
  const con = (de, a) => quejas(workflow, (t) => t.replace(de, a)).length;
  const IF = "    if: ${{ needs.basico.outputs.e2e != 'no' }}\n";
  assert.deepEqual(checkCi(reglas, entradas), []);
  assert.ok(con(IF, "    if: false\n"));
  assert.ok(con(IF, ""));
  assert.ok(con("  basico:\n", "  basico:\n    if: github.actor\n"));
  assert.ok(con("needs: [basico, e2e, ", "needs: [basico, "));
  assert.ok(con("ci.js veredicto", "ci.js veredicto || true"));
});
test("check:repo no deja tapar un fallo ni perder el check de main", () => {
  const dice = (de, a, que) =>
    assert.match(quejas(workflow, (t) => t.replace(de, a)).join("\n"), que);
  dice("  regression:\n", "  otro:\n", /no hay un trabajo «regression»/);
  dice("    if: always()\n", "", /no corre siempre/);
  dice("  regression:\n", "  regression:\n    name: Otro\n", /lleva `name`/);
  dice("fail-fast: false", "fail-fast: true", /se corta al primer fallo/);
  dice(
    "      - run: npm run check:repo\n",
    "      - run: npm run check:repo\n        continue-on-error: true\n",
    /continue-on-error/,
  );
});
test("check:repo no deja un recorrido ni una parte sin correr", () => {
  const sin = (id) =>
    quejas(parts, (t) => {
      const p = JSON.parse(t);
      for (const k of Object.keys(p.e2e))
        p.e2e[k] = p.e2e[k].filter((s) => s !== id);
      return JSON.stringify(p);
    });
  // También los que otro recorrido importa, como caja.js.
  const recorridos = Object.values(JSON.parse(lee(parts)).e2e).flat();
  for (const id of recorridos)
    assert.deepEqual(sin(id), [
      `test/e2e/${id}.js: ningún trabajo del CI lo corre.`,
    ]);
  const dice = (file, cambia, que) =>
    assert.match(quejas(file, cambia).join("\n"), que);
  dice(parts, (t) => t.replace('"menu"', '"menu", "sonido"'), /en 2 partes/);
  dice(parts, (t) => t.replace('"menu"', '"menu", "nada"'), /«nada» no existe/);
  dice(workflow, (t) => t.replace("[a, b]", "[a]"), /«b» de e2e no corre/);
  dice(workflow, (t) => t.replace("[a, b]", "[a, b, c]"), /e2e pide «c»/);
  dice("test/e2e/nuevo.js", () => "export default 1;", /nuevo.js: ningún/);
  dice(workflow, () => null, /no está versionado/);
  dice(parts, () => "{", /no se puede leer/);
});
