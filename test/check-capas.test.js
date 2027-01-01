// La revisión de capas (ADR 0005), con un mapa y unos módulos inventados.
import assert from "node:assert/strict";
import test from "node:test";
import {
  capaDe,
  checkCapas,
  ciclos,
  escrituras,
  esPuro,
  ratchetCapas,
} from "../tools/check-capas.js";

/** Un mapa chico: la mesa usa las reglas, y las reglas no usan nada. */
const conf = (extra = {}) => ({
  adr: "0005",
  files: "^src/.*\\.js$",
  mapa: [
    { id: "mesa", match: "^src/mesa/", usa: ["reglas", "aviso"] },
    { id: "reglas", match: "^src/reglas/", usa: ["aviso"] },
    { id: "aviso", match: "^src/aviso/", usa: [] },
  ],
  puros: { files: ["^src/reglas/"], salvo: ["^src/reglas/sucio\\.js$"] },
  estado: { duena: "reglas" },
  baseline: { imports: {}, estado: {} },
  ...extra,
});
const archivos = (fuentes) =>
  Object.entries(fuentes).map(([path, text]) => ({ path, text }));
const revisa = (fuentes, extra) =>
  checkCapas({ capas: conf(extra) }, archivos(fuentes));
/** Un solo problema, con su archivo, qué pasa y cómo se arregla. */
function unico(problemas, file, mensaje, arreglo) {
  assert.equal(problemas.length, 1, JSON.stringify(problemas));
  const [p] = problemas;
  assert.deepEqual([p.rule, p.adr, p.file], ["capas", "0005", file]);
  assert.match(p.message, mensaje);
  assert.match(p.fix, arreglo);
}

const BIEN = {
  "src/mesa/a.js": 'import { b } from "../reglas/b.js";',
  "src/reglas/b.js": 'import "./c.js";',
  "src/reglas/c.js": "",
};

test("sin la regla no se revisa nada; con ella, lo que va hacia abajo pasa", () => {
  assert.deepEqual(checkCapas({}, archivos({ "src/x.js": "" })), []);
  assert.deepEqual(revisa(BIEN), []);
});
test("un módulo sin capa falla; fuera de src/ no hace falta", () => {
  unico(
    revisa({ ...BIEN, "src/suelto.js": "" }),
    "src/suelto.js",
    /no tiene capa/,
    /ADR 0005/,
  );
  assert.deepEqual(revisa({ ...BIEN, "tools/suelto.js": "" }), []);
});
test("importar hacia arriba falla, se escriba como se escriba", () => {
  const sucio = "src/reglas/sucio.js";
  for (const mal of [
    'import { a } from "../mesa/a.js";',
    "import '../mesa/a.js';",
    'import {\n  a,\n} from /* ya */ "../mesa/a.js";',
    'export * from "../mesa/a.js";',
    'const a = await import("../mesa/a.js");',
    "const a = await import(`../mesa/a.js`);",
  ])
    unico(
      revisa({ "src/mesa/a.js": "", [sucio]: mal }),
      sucio,
      /«reglas» no importa de «mesa» \(src\/mesa\/a\.js\)/,
      /Puede usar: aviso\./,
    );
  const comentado = '// import "../mesa/a.js"\nx = "from ../mesa/a.js";';
  assert.deepEqual(revisa({ "src/mesa/a.js": "", [sucio]: comentado }), []);
});
test("la línea base de imports perdona lo anotado y avisa cuando ya no está", () => {
  const baseline = {
    imports: { "src/reglas/sucio.js": ["src/mesa/a.js"] },
  };
  const con = (text) =>
    revisa({ "src/mesa/a.js": "", "src/reglas/sucio.js": text }, { baseline });
  assert.deepEqual(con('import "../mesa/a.js";'), []);
  unico(
    con(""),
    "src/reglas/sucio.js",
    /ya no importa src\/mesa\/a\.js/,
    /--update-baseline/,
  );
});
test("un puro no importa lo impuro, aunque su capa lo deje", () => {
  const fuentes = {
    "src/aviso/a.js": "",
    "src/reglas/b.js": 'import "../aviso/a.js";',
  };
  unico(
    revisa(fuentes),
    "src/reglas/b.js",
    /puro e importa src\/aviso\/a\.js/,
    /recibe el resultado como argumento/,
  );
  assert.deepEqual(revisa(fuentes, { registro: "aviso" }), [], "el registro");
  const { "src/reglas/b.js": text } = fuentes;
  assert.deepEqual(
    revisa({ "src/aviso/a.js": "", "src/reglas/sucio.js": text }),
    [],
    "salvo",
  );
});
test("la línea base de los puros solo nombra puros que existen", () => {
  const con = (file) =>
    revisa(BIEN, {
      puros: { files: ["^src/reglas/"], baseline: { [file]: 1 } },
    });
  assert.deepEqual(con("src/reglas/b.js"), []);
  for (const file of ["src/mesa/a.js", "src/reglas/ido.js"])
    unico(con(file), file, /no es un módulo puro/, /repo-rules\.json/);
});
test("un ciclo falla y dice quiénes lo forman", () => {
  unico(
    revisa({
      "src/reglas/a.js": 'import "./b.js";',
      "src/reglas/b.js": 'import "./c.js";',
      "src/reglas/c.js": 'import "./a.js";',
    }),
    "src/reglas/a.js",
    /src\/reglas\/a\.js ↔ src\/reglas\/b\.js ↔ src\/reglas\/c\.js/,
    /no tienen excepción/,
  );
});
test("ciclos: los sueltos, los de uno mismo y los rombos", () => {
  assert.deepEqual(ciclos({ a: ["b", "c"], b: ["d"], c: ["d"], d: [] }), []);
  assert.deepEqual(ciclos({ a: ["a"], b: [] }), [["a"]]);
  const dos = ciclos({ a: ["b"], b: ["a", "c"], c: ["d"], d: ["c"] });
  assert.deepEqual(dos.sort(), [
    ["a", "b"],
    ["c", "d"],
  ]);
});
test("escrituras: cuenta las que cambian el estado y no las que lo leen", () => {
  for (const mal of [
    "state.x = 1",
    "state?.x.y += 1",
    "state.x[i] ??= 1",
    "state.x++",
    "--state.x",
    "delete state.x",
    "state.x.push(1)",
    "Object.assign(state, a)",
  ])
    assert.equal(escrituras(mal), 1, mal);
  for (const bien of [
    "a = state.x",
    "state.x === 1",
    "state.x >= 1",
    "state.x.map(f)",
    "mi.estado = 1",
    "mistate.x = 1",
  ])
    assert.equal(escrituras(bien), 0, bien);
});
test("el estado se escribe en su capa; afuera, solo lo anotado", () => {
  const con = (n, estado) =>
    revisa(
      { "src/mesa/a.js": "state.x = 1;\n".repeat(n) },
      { baseline: { estado } },
    );
  assert.deepEqual(revisa({ "src/reglas/b.js": "state.x = 1" }), []);
  assert.deepEqual(con(2, { "src/mesa/a.js": 2 }), []);
  const file = "src/mesa/a.js";
  unico(con(1, {}), file, /1 veces; la línea base dice 0/, /capa «reglas»/);
  unico(con(3, { [file]: 2 }), file, /3 veces.* dice 2/, /capa «reglas»/);
  unico(con(1, { [file]: 2 }), file, /bajó de 2 a 1/, /--update-baseline/);
});
test("capaDe toma la primera que cumple; esPuro respeta las salvedades", () => {
  assert.equal(capaDe(conf(), "src/mesa/a.js").id, "mesa");
  assert.equal(capaDe(conf(), "src/otro.js"), null);
  const dos = { mapa: [{ id: "uno", match: "a" }, ...conf().mapa] };
  assert.equal(capaDe(dos, "src/mesa/a.js").id, "uno");
  assert.equal(esPuro(conf(), "src/reglas/b.js"), true);
  assert.equal(esPuro(conf(), "src/reglas/sucio.js"), false);
  assert.equal(esPuro(conf(), "src/mesa/a.js"), false);
});
test("--update-baseline baja lo que se quitó y nunca agrega", () => {
  const capas = conf({
    baseline: {
      imports: { "src/reglas/sucio.js": ["src/mesa/a.js", "src/mesa/b.js"] },
      estado: { "src/mesa/a.js": 3, "src/mesa/b.js": 1, "src/mesa/c.js": 1 },
    },
  });
  const cambios = [];
  const fuentes = {
    "src/mesa/a.js": "state.x = 1",
    "src/mesa/b.js": "",
    "src/mesa/c.js": "state.x = 1; state.y = 2",
    "src/mesa/nuevo.js": "state.x = 1",
    "src/reglas/sucio.js": 'import "../mesa/a.js"; import "../mesa/c.js";',
  };
  ratchetCapas({ capas }, archivos(fuentes), cambios);
  assert.deepEqual(capas.baseline, {
    imports: { "src/reglas/sucio.js": ["src/mesa/a.js"] },
    estado: { "src/mesa/a.js": 1, "src/mesa/c.js": 1 },
  });
  assert.equal(cambios.length, 3);
  assert.match(cambios.join("\n"), /sucio\.js .*src\/mesa\/b\.js/);
  assert.match(cambios.join("\n"), /a\.js .*3 → 1/);
});
test(
  "sin capa dueña, escribir en `state` avisa en vez de tronar",
  { todo: "lee conf.estado.duena, y el repo no define capas.estado" },
  () =>
    unico(
      revisa({ "src/mesa/a.js": "state.x = 1" }, { estado: undefined }),
      "src/mesa/a.js",
      /escribe directo/,
      /./,
    ),
);
test(
  "importar hacia arriba sin la extensión también falla",
  { todo: "un destino sin .js no se reconoce como módulo del juego" },
  () =>
    unico(
      revisa({
        "src/mesa/a.js": "",
        "src/reglas/sucio.js": 'import "../mesa/a";',
      }),
      "src/reglas/sucio.js",
      /no importa de «mesa»/,
      /./,
    ),
);
test(
  "un módulo puro no importa un paquete de fuera",
  { todo: "solo se miran las rutas relativas: `three` pasa" },
  () =>
    unico(
      revisa({ "src/reglas/b.js": 'import * as T from "three";' }),
      "src/reglas/b.js",
      /./,
      /./,
    ),
);
