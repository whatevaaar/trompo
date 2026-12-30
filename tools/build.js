// Compila el patio a dist/. `--servir`: además lo sirve y recompila.
import fs from "node:fs";
import * as esbuild from "esbuild";

const PUERTO = 5173;
fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist", { recursive: true });
fs.copyFileSync("index.html", "dist/index.html");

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
await esbuild.build({ ...opciones, entryPoints: { patio: "src/estilo.css" } });
const juego = { ...opciones, entryPoints: { patio: "src/main.js" } };
if (process.argv.includes("--servir")) {
  const c = await esbuild.context(juego);
  await c.watch();
  await c.serve({ servedir: "dist", port: PUERTO });
} else await esbuild.build(juego);
