// Regla `capas` (ADR 0005): el mapa de capas. La usa tools/check-repo.js; el
// mapa vive en `capas` de tools/repo-rules.json.
//
// 1. Todo módulo del juego (capas.files) tiene una capa: la primera de
//    capas.mapa cuyo `match` cumple. Uno nuevo sin capa falla.
// 2. Un módulo importa solo de su capa y de las que dice su `usa`. Lo que ya
//    había queda en baseline.imports: { archivo: [destinos] }.
// 3. Un módulo puro (capas.puros) importa solo módulos puros o el registro, y
//    ningún paquete de fuera que no esté en capas.puros.paquetes.
//    Qué globales no toca lo revisa ESLint (tools/eslint-pureza.js).
// 4. Cero ciclos de imports. No hay línea base ni excepción.
//
// La línea base es un ratchet (ADR 0001): si sube, falla; si baja, también,
// hasta fijar la marca con --update-baseline.
import { lexJs, resolve } from "./lexer.js";

const UPDATE = "npm run check:repo -- --update-baseline";
const EXCEPTION = "ADR 0005, «Cómo pedir una excepción»";
const RULES = "tools/repo-rules.json";

const cumple = (patrones, file) =>
  (patrones ?? []).some((p) => new RegExp(p).test(file));

export const capaDe = (conf, file) =>
  conf.mapa.find((c) => new RegExp(c.match).test(file)) ?? null;

export const esPuro = (conf, file) =>
  cumple(conf.puros?.files, file) && !cumple(conf.puros?.salvo, file);

// Lo que importa un fuente (import, export … from e import()), sin repetir:
// los módulos del juego, desde la raíz, y los paquetes de fuera. Un
// `Array.from("…")` no es un import.
const IMPORTA = /(?<![\w$.])(?:from\s*|import\s*(?:\(\s*)?)"#(\d+)"/g;
function destinos(file, { code, literals }, juego) {
  const modulos = new Set();
  const paquetes = new Set();
  for (const m of code.matchAll(IMPORTA)) {
    const { text } = literals[Number(m[1])];
    if (!text.startsWith(".")) {
      if (text) paquetes.add(text);
      continue;
    }
    // esbuild también completa la extensión y el index.js de una carpeta.
    const ruta = resolve(file, text).replace(/\/$/, "");
    const d = [ruta, `${ruta}.js`, `${ruta}/index.js`].find((r) =>
      juego.has(r),
    );
    if (d) modulos.add(d);
  }
  return { modulos: [...modulos], paquetes: [...paquetes] };
}

// `three` permite también `three/addons/…`.
const permitido = (conf, paquete) =>
  (conf.puros?.paquetes ?? []).some(
    (p) => paquete === p || paquete.startsWith(`${p}/`),
  );

// El mismo orden en cualquier máquina, sin depender del idioma.
const porTexto = (a, b) => (a < b ? -1 : Number(a > b));

// Los ciclos de un grafo { archivo: [destinos] }: componentes fuertemente
// conexas de más de un módulo, o un módulo que se importa a sí mismo.
export function ciclos(grafo) {
  const orden = new Map();
  const bajo = new Map();
  const pila = [];
  const out = [];
  const visita = (f) => {
    orden.set(f, orden.size);
    bajo.set(f, orden.get(f));
    pila.push(f);
    for (const d of grafo[f]) {
      if (!orden.has(d)) visita(d);
      if (pila.includes(d)) bajo.set(f, Math.min(bajo.get(f), bajo.get(d)));
    }
    if (bajo.get(f) !== orden.get(f)) return;
    const grupo = pila.splice(pila.indexOf(f)).sort(porTexto);
    if (grupo.length > 1 || grafo[f].includes(f)) out.push(grupo);
  };
  for (const f of Object.keys(grafo)) if (!orden.has(f)) visita(f);
  return out;
}

// Todo lo que se mide del repo. `imports`: { archivo: [destinos fuera de su
// mapa] }; `impuros`: [módulo puro, lo impuro que importa]; `paquetes`:
// [módulo puro, el paquete de fuera que importa].
export function mide(conf, entries) {
  const fuentes = entries
    .filter((e) => e.text != null && new RegExp(conf.files).test(e.path))
    .map((e) => ({ file: e.path, lex: lexJs(e.text) }));
  const juego = new Set(fuentes.map((f) => f.file));
  const m = { grafo: {}, imports: {}, impuros: [], paquetes: [], sinCapa: [] };
  for (const { file, lex } of fuentes) {
    const capa = capaDe(conf, file);
    // Solo módulos del juego: un .webp o un .json no es de ninguna capa.
    const { modulos, paquetes } = destinos(file, lex, juego);
    m.grafo[file] = modulos;
    if (esPuro(conf, file))
      for (const p of paquetes)
        if (!permitido(conf, p)) m.paquetes.push([file, p]);
    if (!capa) {
      m.sinCapa.push(file);
      continue;
    }
    for (const d of m.grafo[file]) {
      const otra = capaDe(conf, d);
      if (otra && otra !== capa && !capa.usa.includes(otra.id))
        (m.imports[file] ??= []).push(d);
      if (esPuro(conf, file) && !esPuro(conf, d) && otra?.id !== conf.registro)
        m.impuros.push([file, d]);
    }
  }
  return m;
}

export function checkCapas(rules, entries) {
  const conf = rules.capas;
  if (!conf) return [];
  const out = [];
  const bad = (file, message, fix) =>
    out.push({ rule: "capas", adr: conf.adr, file, message, fix });
  const m = mide(conf, entries);
  const baja = `Corre \`${UPDATE}\` y sube el cambio en este mismo PR.`;

  for (const file of m.sinCapa)
    bad(
      file,
      "no tiene capa en capas.mapa.",
      "Ponlo en la carpeta de su capa (tabla del ADR 0005); la raíz de src/ " +
        "ya no recibe módulos nuevos.",
    );

  const base = conf.baseline?.imports ?? {};
  for (const [file, list] of Object.entries(m.imports)) {
    const capa = capaDe(conf, file);
    for (const d of list)
      if (!base[file]?.includes(d))
        bad(
          file,
          `la capa «${capa.id}» no importa de «${capaDe(conf, d).id}» (${d}).`,
          `Puede usar: ${capa.usa.join(", ") || "nada"}. Recibe lo que ` +
            "necesitas como argumento, desde quien compone, o mueve el código " +
            `a la capa que le toca (${EXCEPTION}).`,
        );
  }
  for (const [file, list] of Object.entries(base))
    for (const d of list)
      if (!m.imports[file]?.includes(d))
        bad(file, `ya no importa ${d}, pero sigue en la línea base.`, baja);

  for (const [file, d] of m.impuros)
    bad(
      file,
      `es un módulo puro e importa ${d}, que no lo es.`,
      "Separa la regla de la pantalla, o recibe el resultado como argumento " +
        `(${EXCEPTION}).`,
    );
  for (const [file, p] of m.paquetes)
    bad(
      file,
      `es un módulo puro e importa el paquete «${p}».`,
      "Recibe lo que necesitas como argumento, o agrega el paquete a " +
        `capas.puros.paquetes en ${RULES} (${EXCEPTION}).`,
    );
  for (const file of Object.keys(conf.puros?.baseline ?? {}))
    if (!(file in m.grafo) || !esPuro(conf, file))
      bad(
        file,
        "está en capas.puros.baseline, pero no es un módulo puro del repo.",
        `Quítalo a mano de ${RULES}, o renombra la clave si lo moviste.`,
      );

  for (const grupo of ciclos(m.grafo))
    bad(
      grupo[0],
      `ciclo de imports: ${grupo.join(" ↔ ")}.`,
      "Saca lo que comparten a un módulo que no importe a ninguno. Los ciclos " +
        "no tienen excepción (ADR 0005).",
    );

  return out;
}

// --update-baseline: quita los imports que ya no están.
// capas.puros.baseline la cuenta ESLint: se baja a mano.
export function ratchetCapas(rules, entries, changes) {
  const conf = rules.capas;
  if (!conf?.baseline) return;
  const m = mide(conf, entries);
  const imports = {};
  for (const [file, list] of Object.entries(conf.baseline.imports ?? {}))
    for (const d of list)
      if (m.imports[file]?.includes(d)) (imports[file] ??= []).push(d);
      else changes.push(`${file} (capas): ya no importa ${d}`);
  conf.baseline.imports = imports;
}
