// Compila el patio a dist/. `--servir`: además lo sirve y recompila.
import fs from "node:fs";
import * as esbuild from "esbuild";
import * as tintas from "../src/piezas/tintas.js";

const PUERTO = 5173;
fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist", { recursive: true });

// Los colores de la página salen de la paleta (ADR 0024): `--rojo`,
// `--rojo-sombra`, `--rojo-luz`… y uno por oficio, `--juega`, `--peligro`…
const { CIELO, OFICIOS, LEJOS } = tintas;
/** @type {[string, string][]} */
const variables = [["lejos", LEJOS], ...Object.entries(OFICIOS)];
for (const [nombre, t] of Object.entries(tintas))
  if (typeof t === "object" && "base" in t)
    variables.push(
      [nombre, t.base],
      [`${nombre}-sombra`, t.sombra],
      [`${nombre}-luz`, t.luz],
    );
const css = variables.map(([n, color]) => `--${n}:${color}`).join(";");
const pagina = fs.readFileSync("index.html", "utf8");
const cielo = CIELO.menu.lejos;
fs.writeFileSync("dist/index.html", pagina.replace("%cielo%", cielo));

const opciones = {
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2022",
  outdir: "dist",
  // Las tipografías salen junto al CSS, con el nombre de su contenido.
  loader: { ".woff2": /** @type {const} */ ("file") },
  logLevel: "info",
};
await esbuild.build({
  ...opciones,
  entryPoints: { patio: "src/estilo.css" },
  // El fondo de un diálogo no hereda de :root en navegadores de antes de 2024.
  banner: { css: `:root,::backdrop{${css}}` },
});
const juego = { ...opciones, entryPoints: { patio: "src/main.js" } };
if (process.argv.includes("--servir")) {
  const c = await esbuild.context(juego);
  await c.watch();
  await c.serve({ servedir: "dist", port: PUERTO });
} else await esbuild.build(juego);
