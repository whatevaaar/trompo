// El CI le pregunta a esto qué correr y si quedó bien (ADR 0003). La decisión es
// de tools/ci-plan.js; aquí solo se lee git, la API de GitHub y el evento.
//
//   node tools/ci.js plan                   en el CI: qué toca
//   node tools/ci.js veredicto              en el CI: si `regression` pasa
//   node tools/ci.js prueba <base> [hasta]  en local: qué pediría ese cambio
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import {
  alcance,
  baseVerde,
  decide,
  pide,
  comprobante,
  vale,
  veredicto,
} from "./ci-plan.js";

const { ci } = JSON.parse(
  fs.readFileSync(new URL("./repo-rules.json", import.meta.url), "utf8"),
);
const conf = ci.plan;
const ESPERA = 20000;
const MEGAS = 64 * 1024 * 1024;

// Donde lo deja su instalador, y no el primero que salga en el PATH: esto corre
// con el token del CI.
const GIT =
  process.platform === "win32"
    ? "C:/Program Files/Git/cmd/git.exe"
    : "/usr/bin/git";

const git = (...args) =>
  execFileSync(GIT, args, { encoding: "utf8", maxBuffer: MEGAS });
const lista = (...args) =>
  git(...args)
    .split("\0")
    .filter(Boolean);
const esAncestro = (sha) => {
  try {
    git("merge-base", "--is-ancestor", sha, "HEAD");
    return true;
  } catch {
    return false;
  }
};

/** Los archivos de un commit y su código, de una sola leída.
 * → { archivos, lee } */
function commit(rev) {
  const archivos = lista("ls-tree", "-rz", "--name-only", rev);
  const fuentes = archivos.filter((f) => /\.(js|css)$/.test(f));
  const todo = execFileSync(GIT, ["cat-file", "--batch"], {
    input: fuentes.map((f) => `${rev}:${f}\n`).join(""),
    maxBuffer: MEGAS,
  });
  const textos = new Map();
  let i = 0;
  for (const f of fuentes) {
    // «sha blob tamaño», un salto, el contenido y otro salto.
    const fin = todo.indexOf("\n", i);
    const largo = Number(todo.toString("utf8", i, fin).split(" ")[2]);
    if (!(largo >= 0)) throw new Error(`No se pudo leer ${rev}:${f}`);
    textos.set(f, todo.toString("utf8", fin + 1, fin + 1 + largo));
    i = fin + 1 + largo + 1;
  }
  return { archivos, lee: (f) => textos.get(f) };
}
/** Lo que alcanza cada grupo antes o después: así también cuenta lo borrado. */
function alcances(revs) {
  const commits = revs.map(commit);
  return Object.fromEntries(
    Object.entries(conf.grupos).map(([g, { raices }]) => [
      g,
      new Set(
        commits.flatMap(({ archivos, lee }) => [
          ...alcance(raices, archivos, lee),
        ]),
      ),
    ]),
  );
}
function pedido(base, hasta) {
  const cambios = lista(
    ...["diff", "--name-only", "--no-renames", "-z", base, hasta],
  );
  return pide(conf, cambios, alcances([base, hasta]));
}

async function api(ruta) {
  const { GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_TOKEN } = process.env;
  const r = await fetch(
    `${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/${ruta}`,
    {
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${GITHUB_TOKEN}`,
      },
      signal: AbortSignal.timeout(ESPERA),
    },
  );
  if (!r.ok) throw new Error(`GitHub contestó ${r.status} a ${ruta}`);
  return r.json();
}
/** Si no se puede saber, se dice y se sigue como si no: corre de más. */
async function oNada(que, f) {
  try {
    return await f();
  } catch (e) {
    console.log(`${que}: ${e.message}`);
    return null;
  }
}
/** Una corrida verde y completa sobre este mismo árbol, o null. */
async function buscaComprobante() {
  const nombre = comprobante(git("rev-parse", "HEAD^{tree}").trim());
  const { artifacts } = await api(`actions/artifacts?name=${nombre}`);
  for (const a of artifacts.filter((q) => !q.expired)) {
    const c = await api(`actions/runs/${a.workflow_run.id}`);
    if (vale(c, ci.workflow, process.env.GITHUB_REPOSITORY))
      return `el mismo contenido, en ${c.html_url}`;
  }
  return null;
}
/** Contra el último main verde y no contra el último main: si aquel falló, lo
 * que no se ha probado sigue pendiente. */
async function comparaConMain() {
  const nombre = ci.workflow.split("/").at(-1);
  const { workflow_runs: corridas } = await api(
    `actions/workflows/${nombre}/runs?branch=main&status=success&per_page=30`,
  );
  const base = baseVerde(corridas, esAncestro);
  if (!base) throw new Error("ningún main verde en la historia de este commit");
  console.log(`Se compara con ${base}, el último main verde.`);
  return pedido(base, "HEAD");
}

const saca = (clave, valor) =>
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `${clave}=${valor}\n`);
/** En el registro y en el resumen de la corrida. */
function escribe(lineas) {
  console.log(lineas.join("\n"));
  const { GITHUB_STEP_SUMMARY: resumen } = process.env;
  if (resumen)
    fs.appendFileSync(resumen, lineas.map((l) => `- ${l}\n`).join(""));
}
const renglones = (plan) =>
  Object.entries(plan).map(
    ([g, { estado, por }]) => `${g}: ${estado} (${por})`,
  );

async function planea() {
  const evento = process.env.GITHUB_EVENT_NAME;
  const { pull_request: pr } = JSON.parse(
    fs.readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"),
  );
  const aMano = evento === "workflow_dispatch";
  const antes = aMano ? null : await oNada("Sin comprobante", buscaComprobante);
  const falta =
    aMano || antes ? null : await oNada("Sin comparar", comparaConMain);
  const plan = decide(conf, {
    evento,
    borrador: !!pr?.draft,
    antes,
    pedido: falta,
  });
  escribe(renglones(plan));
  for (const [g, { estado }] of Object.entries(plan))
    saca(g, estado === "corre" ? "si" : "no");
  saca("plan", JSON.stringify(plan));
}

function juzga() {
  const { bien, completo, lineas } = veredicto(
    conf,
    JSON.parse(process.env.RESULTADOS),
  );
  const falta = bien && !completo;
  escribe([
    ...lineas,
    ...(falta ? ["Es un borrador: falta lo de arriba para integrar."] : []),
  ]);
  if (completo) {
    const arbol = git("rev-parse", "HEAD^{tree}").trim();
    fs.mkdirSync("artifacts/ci", { recursive: true });
    fs.writeFileSync("artifacts/ci/arbol.txt", `${arbol}\n`);
    saca("comprobante", comprobante(arbol));
  }
  if (!bien) process.exitCode = 1;
}

const [que, base, hasta = "HEAD"] = process.argv.slice(2);
if (que === "plan") await planea();
else if (que === "veredicto") juzga();
else if (que === "prueba" && base) {
  const datos = { evento: "pull_request", pedido: pedido(base, hasta) };
  escribe(renglones(decide(conf, { ...datos, borrador: false })));
} else throw new Error("Es `plan`, `veredicto` o `prueba <base> [hasta]`.");
