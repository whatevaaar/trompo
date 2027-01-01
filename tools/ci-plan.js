// Qué corre el CI y si lo que corrió basta (ADR 0003). Solo la decisión, sin git
// ni red: eso es de tools/ci.js. Las reglas viven en `ci.plan` de
// tools/repo-rules.json.
//
// Cada archivo que cambió pide los grupos (e2e, balance) que llegan a él. A
// dónde llega cada grupo no se escribe: sale de sus imports y de las rutas que
// nombra. Lo que nadie conoce pide todo.
import { lexJs, resolve } from "./lexer.js";

const cumple = (patrones, file) =>
  patrones.some((p) => new RegExp(p).test(file));

/** Las rutas que nombra un fuente: { ruta, importa }. */
function nombra(file, texto) {
  if (/\.css$/.test(file))
    return (
      [...texto.matchAll(/(?:@import\s+|url\(\s*)["']?([^"')\s]+)/g)]
        // Lo que va dentro de la hoja (`data:`) no es un archivo.
        .filter(([, ruta]) => !/^(data:|#)/.test(ruta))
        .map(([, ruta]) => ({ ruta: resolve(file, ruta), importa: true }))
    );
  if (!/\.js$/.test(file)) return [];
  const { code, literals } = lexJs(texto);
  if (/\bimport\s*\((?!\s*"#)/.test(code))
    throw new Error(`${file}: importa algo que no se puede leer.`);
  const importados = new Set(
    [...code.matchAll(/\b(?:from|import)\b[\s(]*"#(\d+)"/g)].map((m) =>
      Number(m[1]),
    ),
  );
  return literals.flatMap(({ text, whole }, k) => {
    if (/^\.\.?\//.test(text))
      return [{ ruta: resolve(file, text), importa: importados.has(k) }];
    // «three» viene de package.json, que pide todo.
    if (importados.has(k) && whole) return [];
    return text.includes("/") ? [{ ruta: text, importa: false }] : [];
  });
}

/** Todo lo que alcanzan las raíces. `lee(ruta)` da el texto. Una raíz o un
 * nombre que acaba en «/» es la carpeta entera.
 * → Set de rutas. Falla si un import no lleva a ningún archivo. */
export function alcance(raices, archivos, lee) {
  const todos = new Set(archivos);
  const busca = (ruta) =>
    todos.has(ruta)
      ? [ruta]
      : archivos.filter((f) =>
          f.startsWith(ruta.endsWith("/") ? ruta : `${ruta}/`),
        );
  const visto = new Set();
  const cola = raices.flatMap((r) => {
    const hay = busca(r);
    if (!hay.length) throw new Error(`No existe la raíz ${r}.`);
    return hay;
  });
  while (cola.length) {
    const file = cola.pop();
    if (visto.has(file)) continue;
    visto.add(file);
    if (!/\.(js|css)$/.test(file)) continue;
    for (const { ruta, importa } of nombra(file, lee(file))) {
      const hay = busca(ruta);
      if (importa && !hay.length && !ruta.startsWith("node_modules/"))
        throw new Error(`${file} importa ${ruta}, que no existe.`);
      cola.push(...hay);
    }
  }
  return visto;
}

/** Qué grupos pide cada cambio. → { grupo: motivo }, solo los que pide.
 * `alcances` es { grupo: Set }. */
export function pide(conf, cambios, alcances) {
  const grupos = Object.keys(conf.grupos);
  const out = {};
  for (const file of cambios) {
    const llegan = grupos.filter((g) => alcances[g].has(file));
    const todo =
      cumple(conf.todo, file) || (!llegan.length && !cumple(conf.nada, file));
    for (const g of todo ? grupos : llegan) out[g] ??= `cambió ${file}`;
  }
  return out;
}

/** El plan: { grupo: { estado, por } }. `estado` es «corre» o por qué no:
 * «no toca» (nada de lo suyo cambió), «ya pasó» (este contenido, en otra
 * corrida) o «borrador» (le toca, pero hasta que el PR esté listo).
 * `pedido` es lo que da `pide`, o null si no se pudo saber: corre todo. */
export function decide(conf, { evento, borrador, antes, pedido }) {
  const uno = (g) => {
    if (evento === "workflow_dispatch")
      return { estado: "corre", por: "se pidió a mano" };
    if (antes) return { estado: "ya pasó", por: antes };
    const por = pedido ? pedido[g] : "no se pudo saber qué cambió";
    if (!por) return { estado: "no toca", por: "nada de lo suyo cambió" };
    return { estado: borrador ? "borrador" : "corre", por };
  };
  return Object.fromEntries(Object.keys(conf.grupos).map((g) => [g, uno(g)]));
}

const ESTADOS = ["corre", "no toca", "ya pasó", "borrador"];

/** Si los resultados cumplen el plan. `needs` es el de GitHub.
 * → { bien, completo, lineas }. `completo`: no quedó nada pendiente. */
export function veredicto(conf, needs) {
  let plan = null;
  try {
    plan = JSON.parse(needs[conf.trabajo].outputs.plan);
  } catch {
    // Sin plan nada está justificado: todo debió correr.
  }
  const grupoDe = Object.fromEntries(
    Object.entries(conf.grupos).flatMap(([g, { trabajos }]) =>
      trabajos.map((t) => [t, g]),
    ),
  );
  const ids = [
    ...new Set([conf.trabajo, ...Object.keys(grupoDe), ...Object.keys(needs)]),
  ];
  const filas = ids.map((id) => {
    const result = needs[id]?.result ?? "no está";
    const { estado, por } = plan?.[grupoDe[id]] ?? {};
    const salta = ESTADOS.includes(estado) && estado !== "corre";
    const bien = result === (salta ? "skipped" : "success");
    const motivo = salta ? ` · ${estado}: ${por}` : "";
    return {
      bien,
      texto: `${bien ? "ok  " : "MAL "} ${id}: ${result}${motivo}`,
    };
  });
  const bien = filas.every((f) => f.bien);
  const pendiente = Object.values(plan ?? {}).some(
    (p) => p.estado === "borrador",
  );
  return {
    bien,
    completo: bien && !pendiente,
    lineas: filas.map((f) => f.texto),
  };
}

/** De las corridas verdes de main (de la más nueva a la más vieja), el primer
 * commit que esté en la historia de este. */
export const baseVerde = (corridas, esAncestro) =>
  corridas
    .filter((c) => ["push", "workflow_dispatch"].includes(c.event))
    .filter((c) => c.head_branch === "main" && c.conclusion === "success")
    .map((c) => c.head_sha)
    .find(esAncestro) ?? null;

/** El comprobante que deja una corrida verde y completa: el árbol de git que probó. */
export const comprobante = (arbol) => `verde-${arbol}`;

/** Si esa corrida prueba de verdad el árbol: de este workflow, de este repo y
 * con todo en verde. */
export const vale = (corrida, workflow, repo) =>
  corrida.conclusion === "success" &&
  corrida.path === workflow &&
  corrida.head_repository?.full_name === repo;
