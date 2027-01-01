// Regla `colores` (ADR 0024): una sola fuente de color. La usa
// tools/check-repo.js; los archivos y la lista viven en `colores` de
// tools/repo-rules.json.
//
// 1. Fuera de colores.fuente no se escribe ningún color: ni «#rrggbb», ni
//    rgb(), hsl() y parientes, ni 0xrrggbb, ni un nombre de CSS («white»).
//    Los comentarios no cuentan. En CSS se mira solo el valor de cada regla;
//    en HTML, los atributos y los <style>.
// 2. Un estilo puesto a mano (`e.style`) mueve o mide: solo las propiedades y
//    variables de colores.estilos. En HTML no hay atributo `style`.
import { lexJs } from "./lexer.js";

const HEX = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b/i;
const FUNCION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const NUMERO = /\b0x[\da-f]{6}\b/i;
// Los 148 nombres de color de CSS. `transparent` y `currentcolor` no pintan.
const NOMBRES = new Set(
  (
    "aliceblue antiquewhite aqua aquamarine azure beige bisque black " +
    "blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse " +
    "chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan " +
    "darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta " +
    "darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen " +
    "darkslateblue darkslategray darkslategrey darkturquoise darkviolet " +
    "deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite " +
    "forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green " +
    "greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender " +
    "lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan " +
    "lightgoldenrodyellow lightgray lightgreen lightgrey lightpink " +
    "lightsalmon lightseagreen lightskyblue lightslategray lightslategrey " +
    "lightsteelblue lightyellow lime limegreen linen magenta maroon " +
    "mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen " +
    "mediumslateblue mediumspringgreen mediumturquoise mediumvioletred " +
    "midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive " +
    "olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise " +
    "palevioletred papayawhip peachpuff peru pink plum powderblue purple " +
    "rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown " +
    "seagreen seashell sienna silver skyblue slateblue slategray slategrey " +
    "snow springgreen steelblue tan teal thistle tomato turquoise violet " +
    "wheat white whitesmoke yellow yellowgreen"
  ).split(" "),
);
// Lo que acompaña a un color en un valor de CSS: medidas, trazos y degradados.
const DE_CSS = new RegExp(
  "^(?:[-+]?[\\d.]+(?:[a-z]+|%)?|px|r?em|%|--[\\w-]+|var|solid|dashed|dotted|" +
    "double|groove|ridge|inset|outset|thin|medium|thick|none|drop-shadow|" +
    "(?:repeating-)?(?:linear|radial|conic)-gradient|to|at|from|top|right|" +
    "bottom|left|center|circle|ellipse)$",
  "i",
);

/** Un nombre de color, solo o en un valor de CSS. En una frase («no seas tan
 * gacho») no cuenta: basta una palabra que no sea de CSS. */
function nombre(texto) {
  const partes = texto.split(/[\s,()]+/).filter(Boolean);
  const color = partes.find((p) => NOMBRES.has(p.toLowerCase()));
  const deCss = (p) => NOMBRES.has(p.toLowerCase()) || DE_CSS.test(p);
  return color && partes.every(deCss) ? color : null;
}
const literal = (texto) =>
  HEX.exec(texto)?.[0] ?? FUNCION.exec(texto)?.[0] ?? nombre(texto);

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
const sinComentarios = (html) => html.replace(/<!--[\s\S]*?(?:-->|$)/g, " ");
/** Los de un .html: en los valores de sus atributos y en sus <style>. */
function enHtml(texto) {
  const colores = [];
  const resto = texto.replace(
    /<style\b[^>]*>([\s\S]*?)(?:<\/style\s*>|$)/gi,
    (_, css) => {
      colores.push(...enCss(css));
      return " ";
    },
  );
  for (const [, doble, simple] of resto.matchAll(
    /=\s*(?:"([^"]*)"|'([^']*)')/g,
  ))
    colores.push(literal(doble ?? simple));
  return colores;
}

/** Los estilos puestos a mano que no están en la lista. */
function estilos({ code, literals }, permitidos) {
  const fuera = [];
  for (const m of code.matchAll(/\bstyle\b(\s*\??\.\s*(\w+))?/g)) {
    const [, , propiedad] = m;
    const sigue = code.slice(m.index + m[0].length);
    // El nombre va entero: «`--tira${n}`» y «"--tira" + n» son otra variable.
    const primero = /^\s*\(\s*"#(\d+)"\s*[,)]/.exec(sigue);
    const entero = primero && literals[Number(primero[1])];
    const cual =
      propiedad === "setProperty" || propiedad === "removeProperty"
        ? entero?.text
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
  for (const { path: file, text: crudo } of entries) {
    if (crudo == null || !new RegExp(conf.files).test(file)) continue;
    const text = file.endsWith(".html") ? sinComentarios(crudo) : crudo;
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
