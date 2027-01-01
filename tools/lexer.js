// Lexer mínimo de JS: separa código de literales y comentarios. Lo usa
// tools/check-capas.js para leer los imports. Portado de Volteazo.
const ID = /[\w$]/;
// Antes de una «/» que abre una expresión regular (y no una división).
const BEFORE_REGEX = new Set("(,=:[!&|?{};+-*%<>~^");
const KEYWORDS = new Set(
  "return typeof case do else in of new delete void throw yield await instanceof".split(
    " ",
  ),
);

// Su «)» no termina un valor: lo que sigue es otra instrucción.
const CONTROL = new Set(["if", "while", "for", "with"]);

// Separa un fuente JS en código y literales. `code` lleva los comentarios en
// blanco y cada literal como «"#k"» (k, su índice en `literals`). Cada
// literal es { text, whole }: whole si es la cadena entera (no un trozo de
// una plantilla con ${…}).
export function lexJs(src) {
  const literals = [];
  const tpl = []; // llaves abiertas dentro de cada ${…} pendiente
  const n = src.length;
  const parentesis = []; // por cada «(» abierto: ¿es de un if, un for…?
  let code = "";
  let i = src.startsWith("#!") ? src.indexOf("\n") : 0;
  if (i < 0) i = n;
  let last = ""; // último carácter significativo del código
  let word = ""; // último identificador
  const push = (text, whole) => {
    code += `"#${literals.length}"`;
    literals.push({ text, whole });
    last = '"';
  };
  // Lee una plantilla desde después de «`» o de la «}» de un ${…}.
  const template = (first) => {
    let text = "";
    while (i < n) {
      const c = src[i];
      if (c === "\\") {
        text += src.slice(i, i + 2);
        i += 2;
      } else if (c === "`") {
        i++;
        return push(text, first);
      } else if (c === "$" && src[i + 1] === "{") {
        i += 2;
        push(text, false);
        tpl.push(0);
        last = "{";
        return;
      } else {
        text += c;
        i++;
      }
    }
    push(text, first);
  };
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === "/" && d === "/") {
      while (i < n && src[i] !== "\n") i++;
    } else if (c === "/" && d === "*") {
      const end = src.indexOf("*/", i + 2);
      const stop = end < 0 ? n : end + 2;
      code += src.slice(i, stop).replace(/[^\n]/g, " ");
      i = stop;
    } else if (c === '"' || c === "'") {
      let text = "";
      i++;
      while (i < n && src[i] !== c && src[i] !== "\n") {
        if (src[i] === "\\") text += src[i++];
        text += src[i++];
      }
      i++;
      push(text, true);
    } else if (c === "`") {
      i++;
      template(true);
    } else if (
      c === "/" &&
      (!last ||
        BEFORE_REGEX.has(last) ||
        last === "}" ||
        (ID.test(last) && KEYWORDS.has(word)))
    ) {
      // Expresión regular: hasta la «/» que la cierra, fuera de [ ].
      let cls = false;
      code += src[i++];
      while (i < n && src[i] !== "\n") {
        const r = src[i];
        code += r;
        i++;
        if (r === "\\") code += src[i++] ?? "";
        else if (r === "[") cls = true;
        else if (r === "]") cls = false;
        else if (r === "/" && !cls) break;
      }
      last = "/";
      word = "";
    } else if (c === "}" && tpl.length && tpl.at(-1) === 0) {
      tpl.pop();
      i++;
      template(false);
    } else {
      if (tpl.length && c === "{") tpl[tpl.length - 1]++;
      if (tpl.length && c === "}") tpl[tpl.length - 1]--;
      if (ID.test(c)) {
        // «a.if» es una propiedad: el punto la distingue de la palabra clave.
        if (!ID.test(code.at(-1) ?? "")) word = last === "." ? "." : "";
        word += c;
      }
      if (c === "(") parentesis.push(ID.test(last) && CONTROL.has(word));
      if (c === ")" && parentesis.pop()) last = ";";
      // Después de «i++» una «/» divide.
      else if ((c === "+" || c === "-") && code.at(-1) === c) last = ")";
      else if (!/\s/.test(c)) last = c;
      code += c;
      i++;
    }
  }
  return { code, literals };
}

export function resolve(from, spec) {
  const parts = from.split("/").slice(0, -1);
  for (const p of spec.split("/")) {
    if (p === "..") parts.pop();
    else if (p !== ".") parts.push(p);
  }
  return parts.join("/");
}
