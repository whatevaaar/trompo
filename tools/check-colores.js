// Regla `colores` (ADR 0024): una sola fuente de color. La usa
// tools/check-repo.js; los archivos y la lista viven en `colores` de
// tools/repo-rules.json.
//
// 1. Fuera de colores.fuente no se escribe ningún color: ni «#rrggbb», ni
//    rgb(), hsl() y parientes, ni 0xrrggbb, ni un nombre de CSS («white»).
//    Los comentarios no cuentan. En CSS se mira solo el valor de cada regla.
// 2. Un estilo puesto a mano (`e.style`) mueve o mide: solo las propiedades y
//    variables de colores.estilos. En HTML no hay atributo `style`.
import { lexJs } from "./lexer.js";

const HEX = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b/i;
const FUNCION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const NUMERO = /\b0x[\da-f]{6}\b/i;
const NOMBRES = new Set(
  (
    "aqua beige black blue brown chocolate coral crimson cyan fuchsia gold " +
    "goldenrod gray green grey indigo ivory khaki lavender lime linen magenta " +
    "maroon navy olive orange orchid peru pink plum purple red salmon sienna " +
    "silver snow tan teal tomato turquoise violet wheat white yellow"
  ).split(" "),
);

const literal = (texto) =>
  HEX.exec(texto)?.[0] ??
  FUNCION.exec(texto)?.[0] ??
  (NOMBRES.has(texto.trim().toLowerCase()) ? texto.trim() : null);

/** Los colores escritos en un .js. */
function enJs({ code, literals }) {
  const numeros = code.match(new RegExp(NUMERO, "gi")) ?? [];
  return [...literals.map((l) => literal(l.text)), ...numeros];
}
/** Los de un .css: solo en los valores, que «#cae:hover» no es un color. */
function enCss(texto) {
  const limpio = texto.replace(/\/\*[\s\S]*?\*\//g, " ");
  const valores = limpio.matchAll(/[\w-]+\s*:\s*([^;{}]*)(?=[;}])/g);
  return [...valores].flatMap(([, valor]) => [
    literal(valor),
    ...valor.split(/[\s,()]+/).filter((p) => NOMBRES.has(p.toLowerCase())),
  ]);
}
/** Los de un .html: en los valores de sus atributos. */
const enHtml = (texto) =>
  [...texto.matchAll(/=\s*"([^"]*)"/g)].map(([, v]) => literal(v));

/** Los estilos puestos a mano que no están en la lista. */
function estilos({ code, literals }, permitidos) {
  const fuera = [];
  for (const m of code.matchAll(/\bstyle\b(\s*\??\.\s*(\w+))?/g)) {
    const [, , propiedad] = m;
    const sigue = code.slice(m.index + m[0].length);
    const nombre = /^\s*\(\s*"#(\d+)"/.exec(sigue);
    const cual =
      propiedad === "setProperty" || propiedad === "removeProperty"
        ? nombre && literals[Number(nombre[1])].text
        : propiedad;
    if (!permitidos.includes(cual)) fuera.push(cual ?? "style");
  }
  for (const { text } of literals)
    if (text === "style" || /\sstyle=/.test(text)) fuera.push("style");
  return fuera;
}

export function checkColores(rules, entries) {
  const conf = rules.colores;
  if (!conf) return [];
  const out = [];
  const bad = (file, message, fix) =>
    out.push({ rule: "colores", adr: conf.adr, file, message, fix });
  if (!entries.some((e) => e.path === conf.fuente))
    bad(
      conf.fuente,
      "la fuente de los colores no existe.",
      "Corrige colores.fuente en tools/repo-rules.json.",
    );
  for (const { path: file, text } of entries) {
    if (text == null || !new RegExp(conf.files).test(file)) continue;
    const js = file.endsWith(".js") ? lexJs(text) : null;
    const colores = js
      ? enJs(js)
      : file.endsWith(".css")
        ? enCss(text)
        : enHtml(text);
    const vistos = new Set(colores.filter(Boolean));
    if (vistos.size && file !== conf.fuente)
      bad(
        file,
        `color escrito a mano: ${[...vistos].join(", ")}.`,
        `Usa una tinta, un oficio o un medio tono de ${conf.fuente}; en CSS, ` +
          "su variable (`var(--rojo)`). Si falta uno, se agrega allá.",
      );
    const mal = js
      ? estilos(js, conf.estilos)
      : /\sstyle\s*=/.test(text) && file.endsWith(".html")
        ? ["style"]
        : [];
    if (mal.length)
      bad(
        file,
        `estilo puesto a mano: ${[...new Set(mal)].join(", ")}.`,
        "Usa una clase o un atributo `data-`. A mano van solo posición, tamaño " +
          "y variables que cambian en vivo (colores.estilos de " +
          "tools/repo-rules.json).",
      );
  }
  return out;
}
