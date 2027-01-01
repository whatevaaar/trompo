// La revisión general del repo (ADR 0001 y 0002), con reglas y archivos
// inventados. Las reglas de verdad se prueban en test/check-reglas.test.js.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  check,
  checkBundle,
  countLines,
  countWaits,
  isBinary,
  load,
  main,
  measure,
  ratchet,
  reminders,
  report,
} from "../tools/check-repo.js";

const RAIZ = path.resolve(import.meta.dirname, "..");
const rutas = (...paths) => paths.map((p) => ({ path: p }));
/** Un solo problema, con su regla, su archivo, qué pasa y cómo se arregla. */
function unico(problemas, [rule, file], mensaje, arreglo) {
  assert.equal(problemas.length, 1, JSON.stringify(problemas));
  const [p] = problemas;
  assert.deepEqual([p.rule, p.file], [rule, file]);
  assert.match(p.message, mensaje);
  assert.match(p.fix, arreglo);
}

// --- Medición ---------------------------------------------------------------

test("las líneas cuentan la última aunque no cierre", () => {
  for (const [texto, n] of [
    ["", 0],
    ["a", 1],
    ["a\n", 1],
    ["a\nb", 2],
  ])
    assert.equal(countLines(Buffer.from(texto)), n, JSON.stringify(texto));
});
test("un archivo pesa lo mismo con CRLF que con LF", () => {
  assert.deepEqual(measure(Buffer.from("a\r\nb\r\n")), { lines: 2, bytes: 4 });
  assert.deepEqual(measure(Buffer.from("a\nb\n")), { lines: 2, bytes: 4 });
  assert.equal(measure(Buffer.from("a\rb")).bytes, 3, "un \\r suelto cuenta");
});
test("un binario pesa, pero no tiene líneas", () => {
  const buf = Buffer.from([1, 0, 13, 10]);
  assert.equal(isBinary(buf), true);
  assert.equal(isBinary(Buffer.from("texto")), false);
  assert.deepEqual(measure(buf), { lines: null, bytes: 4 });
});
test("cuenta las esperas de tiempo fijo", () => {
  const dos = "await p.waitForTimeout(5);\nawait p.waitForTimeout(9);";
  assert.equal(countWaits(dos), 2);
  assert.equal(countWaits("await p.waitForSelector(a)"), 0);
});

// --- Markdown ---------------------------------------------------------------

const TEMPORAL = {
  path: "docs/guia.md",
  motivo: "Dura la fase.",
  retirar_cuando: "se implemente",
};
const markdown = (extra = {}) => ({
  markdown: {
    adr: "0001",
    allowed: ["README.md"],
    patterns: ["^docs/adr/"],
    ...extra,
  },
});

test("markdown: pasa lo permitido y falla lo demás", () => {
  const bien = rutas("README.md", "docs/adr/x.md", "src/a.js");
  assert.deepEqual(check(markdown(), bien), []);
  for (const mal of ["NOTAS.md", "docs/plan.MD", "src/a.mdx", "b.markdown"])
    unico(
      check(markdown(), rutas(mal)),
      ["markdown", mal],
      /no está permitido/,
      /HANDOFF\.md.*docs\/adr\//,
    );
});
test("markdown.temporary: pasa con motivo y retiro, y se recuerda", () => {
  const reglas = markdown({ temporary: [TEMPORAL] });
  assert.deepEqual(check(reglas, rutas("docs/guia.md")), []);
  const [aviso, ...mas] = reminders(reglas);
  assert.equal(mas.length, 0);
  assert.match(aviso, /docs\/guia\.md: Dura la fase\..*se implemente/);
  assert.deepEqual(reminders({}), []);
});
test("markdown.temporary: sin motivo no vale, y el .md tampoco pasa", () => {
  const reglas = markdown({ temporary: [{ ...TEMPORAL, motivo: " " }] });
  const [excepcion, ...resto] = check(reglas, rutas("docs/guia.md"));
  const par = ["markdown", "docs/guia.md"];
  unico([excepcion], par, /sin path, motivo/, /"retirar_cuando"/);
  unico(resto, par, /no está permitido/, /./);
  assert.deepEqual(reminders(reglas), []);
});
test("markdown.temporary: sobra si ya se permite o ya no existe", () => {
  const doble = markdown({ temporary: [{ ...TEMPORAL, path: "README.md" }] });
  unico(
    check(doble, rutas("README.md")),
    ["markdown", "README.md"],
    /ya lo permiten/,
    /Quítalo de markdown\.temporary/,
  );
  unico(
    check(markdown({ temporary: [TEMPORAL] }), []),
    ["markdown", "docs/guia.md"],
    /ya no existe/,
    /--update-baseline/,
  );
});

// --- Raíz -------------------------------------------------------------------

const raiz = (exceptions = []) => ({
  root: { adr: "0001", allowed: ["package.json"], dirs: ["src"], exceptions },
});

test("root: pasan los archivos y carpetas de la lista; otros no", () => {
  const bien = rutas("package.json", "src/a.js", "src/b/c.js");
  assert.deepEqual(check(raiz(), bien), []);
  unico(
    check(raiz(), rutas("juego.js", "src/a.js")),
    ["root", "juego.js"],
    /archivo en la raíz/,
    /va en src\/.*root\.allowed/,
  );
  unico(
    check(raiz(), rutas("lib/a.js", "lib/b.js")),
    ["root", "lib/"],
    /carpeta nueva/,
    /root\.dirs \(src\)/,
  );
});
test("root.exceptions: perdona lo que está y avisa de lo que sobra", () => {
  assert.deepEqual(check(raiz(["viejo.js"]), rutas("viejo.js")), []);
  unico(
    check(raiz(["viejo.js"]), []),
    ["root", "viejo.js"],
    /ya no está en la raíz/,
    /--update-baseline/,
  );
  unico(
    check(raiz(["package.json"]), rutas("package.json")),
    ["root", "package.json"],
    /a la vez/,
    /una sola lista/,
  );
});

// --- Tamaño -----------------------------------------------------------------

const tamano = (baseline) => ({
  size: {
    adr: "0001",
    lines: [
      { label: "pruebas", match: "^test/", max: 20 },
      { label: "código", match: "\\.js$", max: 10 },
    ],
    bytes: [{ label: "todo", match: ".", max: 1000 }],
    waits: [{ label: "e2e", match: "^test/e2e/", max: 0, fix: "Sin reloj." }],
    baseline,
  },
});
const mide = (file, medidas) => [{ path: file, ...medidas }];

test("size: en el límite pasa y uno más falla, en cada medida", () => {
  const justo = { lines: 10, bytes: 1000 };
  assert.deepEqual(check(tamano(), mide("src/a.js", justo)), []);
  for (const [file, medidas, mensaje, arreglo] of [
    ["src/a.js", { lines: 11 }, /11 líneas; límite 10 líneas.*código/, /Párt/],
    ["a.webp", { lines: null, bytes: 1001 }, /1001 bytes/, /comprímela/],
    ["test/e2e/a.js", { waits: 1 }, /1 esperas fijas/, /^Sin reloj\./],
  ])
    unico(
      check(tamano(), mide(file, medidas)),
      ["size", file],
      mensaje,
      arreglo,
    );
});
test("size: a cada archivo le toca el primer límite que cumple", () => {
  assert.deepEqual(check(tamano(), mide("test/a.js", { lines: 20 })), []);
  assert.equal(check(tamano(), mide("test/a.js", { lines: 21 })).length, 1);
});
test("size.baseline: igual pasa; crecer, bajar, cumplir o irse avisa", () => {
  const con = (lines) =>
    check(tamano({ "src/a.js": { lines: 30 } }), mide("src/a.js", { lines }));
  const par = ["size", "src/a.js"];
  assert.deepEqual(con(30), []);
  unico(con(31), par, /dice 30 \(\+1\).*no puede crecer/, /Saca lo nuevo/);
  unico(con(29), par, /\(−1\)\. Bajó/, /--update-baseline/);
  unico(con(10), par, /ya cumple/, /--update-baseline/);
  unico(con(null), par, /ya no existe o esa medida/, /renombra la clave/);
});

// --- ADR --------------------------------------------------------------------

const adr = (n, { titulo = `# ADR ${n} · Algo`, estado = "aceptada" } = {}) =>
  `${titulo}\n\nEstado: ${estado}\n\n## Verificación\n\ntools/check-repo.js\n`;
const revisaAdr = (archivos, reglas = {}) =>
  check(
    { adrs: { adr: "0002", dir: "docs/adr" }, ...reglas },
    Object.entries({ "docs/adr/0002-adrs.md": adr("0002"), ...archivos }).map(
      ([file, text]) => ({ path: file, text }),
    ),
  );

test("adrs: pasa uno bien escrito, en cualquiera de sus estados", () => {
  for (const estado of [
    "propuesta",
    "aceptada (2026-12-30)",
    "reemplazada por 0002",
    "obsoleta",
  ])
    assert.deepEqual(
      revisaAdr({ "docs/adr/0003-otro-mas.md": adr("0003", { estado }) }),
      [],
      estado,
    );
});
test("adrs: falla el nombre, el número, el título y el estado", () => {
  for (const mal of ["3-x.md", "0003-Título.md", "0003_x.md", "notas.txt"]) {
    const file = `docs/adr/${mal}`;
    unico(
      revisaAdr({ [file]: adr("0003") }),
      ["adrs", file],
      /nombre de ADR inválido/,
      /kebab-case/,
    );
  }
  unico(
    revisaAdr({ "docs/adr/0002-otro.md": adr("0002") }),
    ["adrs", "docs/adr/0002-otro.md"],
    /repite el número 0002 \(también docs\/adr\/0002-adrs\.md\)/,
    /siguiente número libre/,
  );
  const par = ["adrs", "docs/adr/0003-x.md"];
  for (const titulo of ["# ADR 0004 · Otro", "# Algo", "\n# ADR 0003 · Tarde"])
    unico(
      revisaAdr({ [par[1]]: adr("0003", { titulo }) }),
      par,
      /debe ser «# ADR 0003 · Título»/,
      /ADR 0002/,
    );
  for (const estado of ["", "aprobada", "reemplazada por otro"])
    unico(
      revisaAdr({ [par[1]]: adr("0003", { estado }) }),
      par,
      /falta la línea «Estado/,
      /propuesta \| aceptada/,
    );
});
test("adrs: cada grupo cita un ADR que existe y que dice quién lo revisa", () => {
  const root = { ...raiz().root, adr: "0003", dirs: ["docs"] };
  assert.deepEqual(
    revisaAdr({ "docs/adr/0003-x.md": adr("0003") }, { root }),
    [],
  );
  unico(
    revisaAdr({}, { root }),
    ["adrs", "tools/repo-rules.json"],
    /«root» cita el ADR 0003, que no existe/,
    /corrige el número/,
  );
  const mudo = adr("0003").replace("tools/check-repo.js", "nadie");
  unico(
    revisaAdr({ "docs/adr/0003-x.md": mudo }, { root }),
    ["adrs", "docs/adr/0003-x.md"],
    /«root» lo cita/,
    /«Verificación»/,
  );
});
test("adrs: un grupo que no cita ningún ADR falla; un comentario no", () => {
  const root = { ...raiz().root, adr: undefined, dirs: ["docs"] };
  unico(
    revisaAdr({}, { root }),
    ["adrs", "tools/repo-rules.json"],
    /«root» no cita ningún ADR/,
    /Agrega `adr`/,
  );
  assert.deepEqual(revisaAdr({}, { $comment: ["x"] }), []);
});

// --- Las reglas de otros archivos y el reporte ------------------------------

test("check también corre capas y colores", () => {
  const entradas = [{ path: "src/a.js", text: 'x = "#cf2430"' }];
  const capas = { adr: "0005", files: "^src/", mapa: [] };
  const colores = { adr: "0024", files: "^src/", fuente: "x", estilos: [] };
  const reglas = (o) => [...new Set(check(o, entradas).map((p) => p.rule))];
  assert.deepEqual(reglas({ capas }), ["capas"]);
  assert.deepEqual(reglas({ colores }), ["colores"]);
});
test("el reporte dice la regla, el archivo y cómo arreglarlo", () => {
  const lineas = [];
  const p = { rule: "root", adr: "0001", file: "a", message: "mal.", fix: "x" };
  report([p, { ...p, adr: undefined }], (l) => lineas.push(l));
  assert.deepEqual(lineas, [
    "ERROR [root · ADR 0001] a: mal.",
    "  Cómo arreglarlo: x",
    "ERROR [root] a: mal.",
    "  Cómo arreglarlo: x",
  ]);
});

// --- --update-baseline ------------------------------------------------------

test("--update-baseline solo baja, y no toca las reglas que recibió", () => {
  const reglas = {
    ...tamano({
      "baja.js": { lines: 30 },
      "crece.js": { lines: 30 },
      "cumple.js": { lines: 30 },
      "ido.js": { lines: 30 },
    }),
    ...raiz(["viejo.js", "ido.js"]),
    ...markdown({
      temporary: [TEMPORAL, { ...TEMPORAL, path: "docs/ido.md" }],
    }),
  };
  const antes = structuredClone(reglas);
  const { rules, changes } = ratchet(reglas, [
    { path: "baja.js", lines: 20 },
    { path: "crece.js", lines: 40 },
    { path: "cumple.js", lines: 5 },
    { path: "nuevo.js", lines: 99 },
    ...rutas("viejo.js", "docs/guia.md"),
  ]);
  assert.deepEqual(reglas, antes);
  assert.deepEqual(rules.size.baseline, {
    "baja.js": { lines: 20 },
    "crece.js": { lines: 30 },
  });
  assert.deepEqual(rules.root.exceptions, ["viejo.js"]);
  assert.deepEqual(rules.markdown.temporary, [TEMPORAL]);
  assert.equal(changes.length, 5, changes.join("\n"));
  assert.ok(changes.includes("baja.js (lines): 30 → 20"));
});
test("--update-baseline también baja las capas", () => {
  const capas = {
    files: "^src/",
    mapa: [],
    baseline: { imports: { "src/ido.js": ["src/otro.js"] } },
  };
  const { rules, changes } = ratchet({ capas }, []);
  assert.deepEqual(rules.capas.baseline.imports, {});
  assert.equal(changes.length, 1);
});

// --- --bundle ---------------------------------------------------------------

test("bundle: un grupo suma solo lo suyo y cabe justo", () => {
  const pesos = { "dist/a.js": 60, "dist/b.js": 40, "dist/icono.png": 999 };
  const con = (max, match = "\\.js$") =>
    checkBundle(
      {
        bundle: {
          adr: "0001",
          groups: [{ label: "x", dir: "dist", match, max }],
        },
      },
      (f) => pesos[f],
      () => ["a.js", "b.js", "icono.png"],
    );
  assert.deepEqual(con(100), []);
  const par = ["bundle", "dist/ (x)"];
  unico(con(99), par, /100 bytes .* en 2 archivos; el tope es 99/, /Comprime/);
  unico(con(99, "nada"), par, /no hay archivos/, /npm run build/);
});
test("bundle: un archivo tiene su tope y tiene que existir", () => {
  const con = (peso) =>
    checkBundle({ bundle: { files: { "dist/a.js": 100 } } }, () => peso);
  assert.deepEqual(con(100), []);
  const par = ["bundle", "dist/a.js"];
  unico(con(101), par, /101 bytes.*el tope es 100/, /Comprime/);
  unico(con(null), par, /no existe/, /npm run build/);
});

// --- Con el repo de verdad: solo lee ----------------------------------------

test("load lleva a cada regla lo que necesita leer", () => {
  const reglas = {
    capas: { files: "^src/base/" },
    colores: { files: "^index\\.html$" },
    ...tamano(),
  };
  const archivos = new Map(load(RAIZ, reglas).map((e) => [e.path, e]));
  const dame = (file) => archivos.get(file) ?? assert.fail(file);
  assert.match(dame("docs/adr/0001-reglas-del-repo.md").text, /^# ADR 0001/);
  assert.match(dame("index.html").text, /<html/);
  const base = [...archivos.values()].filter((e) =>
    e.path.startsWith("src/base/"),
  );
  assert.ok(base.length && base.every((e) => e.text != null && e.lines > 0));
  assert.equal(dame("package.json").text, undefined, "lo demás solo se mide");
  const e2e = [...archivos.values()].filter((e) =>
    e.path.startsWith("test/e2e/"),
  );
  assert.ok(e2e.length && e2e.every((e) => e.waits === 0));
  assert.ok(![...archivos.keys()].some((f) => f.startsWith("node_modules/")));
});
test("main sale con 1 si algo falla, y solo escribe al bajar la línea", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "trompo-reglas-"));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const archivo = path.join(dir, "reglas.json");
  const corre = (reglas, ...args) => {
    fs.writeFileSync(archivo, JSON.stringify(reglas));
    const lineas = [];
    const codigo = main(["--rules", archivo, ...args], {
      cwd: RAIZ,
      log: (l) => lineas.push(l),
    });
    return { codigo, salida: lineas.join("\n") };
  };
  const bien = corre({});
  assert.equal(bien.codigo, 0);
  assert.match(bien.salida, /todo en regla/);

  const reglas = { size: { baseline: { "no-existe.js": { lines: 9 } } } };
  const mal = corre(reglas);
  assert.equal(mal.codigo, 1);
  assert.match(mal.salida, /ERROR \[size\] no-existe\.js/);
  assert.match(mal.salida, /1 problema/);
  assert.deepEqual(JSON.parse(fs.readFileSync(archivo, "utf8")), reglas);

  const baja = corre(reglas, "--update-baseline");
  assert.equal(baja.codigo, 0);
  assert.match(baja.salida, /baja: no-existe\.js/);
  const { size } = JSON.parse(fs.readFileSync(archivo, "utf8"));
  assert.deepEqual(size.baseline, {});

  const files = { "package.json": 1 };
  assert.equal(corre({ bundle: { files } }, "--bundle").codigo, 1);
  files["package.json"] = 1e6;
  assert.equal(corre({ bundle: { files } }, "--bundle").codigo, 0);
  const groups = [{ label: "x", dir: "src", match: "^base/", max: 1 }];
  assert.equal(corre({ bundle: { groups } }, "--bundle").codigo, 1);
});
