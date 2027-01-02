// Compila el patio a dist/. `--servir`: además lo sirve y recompila.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";
import * as tintas from "../src/piezas/tintas.js";

// Con `false`, el service worker de todos se retira solo (ADR 0028).
const SIN_CONEXION = true;
const PUERTO = 5173;
const HUELLA = 8;
const ICONOS = "assets/icono";
const sirve = process.argv.includes("--servir");
fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist", { recursive: true });

// Los colores de la página salen de la paleta (ADR 0024): `--rojo`,
// `--rojo-sombra`, `--rojo-luz`… y uno por oficio, `--juega`, `--peligro`…
const { ARENA, CIELO, OFICIOS, LEJOS } = tintas;
/** @type {[string, string][]} */
const variables = [
  ["lejos", LEJOS],
  ["tierra", ARENA.ruedo],
  ...Object.entries(OFICIOS),
];
for (const [nombre, t] of Object.entries(tintas))
  if (typeof t === "object" && "base" in t)
    variables.push(
      [nombre, t.base],
      [`${nombre}-sombra`, t.sombra],
      [`${nombre}-luz`, t.luz],
    );
const css = variables.map(([n, color]) => `--${n}:${color}`).join(";");
const cielo = CIELO.menu.lejos;

// Todo lleva la huella de su contenido en el nombre: se guarda para siempre y
// lo que cambia se llama distinto. Al servir en local, no.
/** @type {(datos: string | Buffer) => string} */
const huella = (datos) =>
  createHash("sha256")
    .update(datos)
    .digest("hex")
    .slice(0, HUELLA)
    .toUpperCase();
/** Con qué nombre salió cada archivo. @type {Record<string, string>} */
const sale = {};
for (const icono of fs.readdirSync(ICONOS)) {
  const datos = fs.readFileSync(`${ICONOS}/${icono}`);
  const { name, ext } = path.parse(icono);
  sale[icono] = `${name}-${huella(datos)}${ext}`;
  fs.writeFileSync(`dist/${sale[icono]}`, datos);
}

const opciones = {
  bundle: true,
  minify: true,
  // Los avisos de Three.js son para quien lo programa; los errores se quedan.
  pure: sirve ? [] : ["console.warn"],
  format: /** @type {const} */ ("esm"),
  target: "es2022",
  outdir: "dist",
  entryNames: sirve ? "[name]" : "[name]-[hash]",
  // Las tipografías salen junto al CSS, con el nombre de su contenido.
  loader: { ".woff2": /** @type {const} */ ("file") },
  logLevel: /** @type {const} */ ("info"),
  metafile: true,
};
const estilo = await esbuild.build({
  ...opciones,
  entryPoints: { patio: "src/estilo.css" },
  // El fondo de un diálogo no hereda de :root en navegadores de antes de 2024.
  banner: { css: `:root,::backdrop{${css}}` },
});
/** El de la apertura, con la letra del abuelo (ADR 0044). */
const apertura = await esbuild.build({
  ...opciones,
  entryPoints: { apertura: "src/interfaz/apertura.css" },
});
/** El del taller baja aparte, con lo suyo (ADR 0042). */
const banco = await esbuild.build({
  ...opciones,
  entryPoints: { banco: "src/interfaz/banco.css" },
});
// Los que nombra la página, y cómo los llama: una parte que baja aparte también es
// «entrada».
const ENTRADAS = {
  "src/main.js": "patio.js",
  "src/estilo.css": "patio.css",
  "src/interfaz/banco.css": "banco.css",
  "src/interfaz/apertura.css": "apertura.css",
};
const juego = {
  ...opciones,
  entryPoints: { patio: "src/main.js" },
  // Lo que se importa al momento baja aparte: el arte de las familias (ADR 0040).
  splitting: true,
  chunkNames: "[name]-[hash]",
};
/** Lo que `patio.js` importa de entrada: la página lo pide a la par, no después.
 * @type {string[]} */
let junto = [];
const salidas = [estilo, banco, apertura];
if (sirve) {
  const c = await esbuild.context(juego);
  await c.watch();
  await c.serve({ servedir: "dist", port: PUERTO });
  sale["patio.js"] = "patio.js";
} else salidas.push(await esbuild.build(juego));
const compilados = salidas
  .flatMap(({ metafile }) => Object.entries(metafile.outputs))
  .map(([ruta, { entryPoint, imports }]) => {
    const archivo = path.basename(ruta);
    const suyo = ENTRADAS[entryPoint ?? ""];
    if (suyo) {
      sale[suyo] = archivo;
      const suyos = imports.filter((i) => i.kind === "import-statement");
      junto = [...junto, ...suyos.map((i) => path.basename(i.path))];
    }
    return archivo;
  });

const manifiesto = {
  name: "Trompo",
  short_name: "Trompo",
  description: "Trompos en tu teléfono: échalo a girar y saca al otro.",
  lang: "es-MX",
  // Fijos: si cambian, quien ya la instaló se queda con otra app.
  id: "/",
  start_url: "/",
  scope: "/",
  display: "standalone",
  display_override: ["fullscreen", "standalone"],
  orientation: "portrait",
  theme_color: cielo,
  background_color: cielo,
  categories: ["games"],
  icons: [
    ["icono-192.png", "192x192", "any"],
    ["icono-512.png", "512x512", "any"],
    ["recortable-512.png", "512x512", "maskable"],
  ].map(([icono, sizes, purpose]) => ({
    src: sale[icono],
    sizes,
    type: "image/png",
    purpose,
  })),
};
fs.writeFileSync("dist/trompo.webmanifest", JSON.stringify(manifiesto));

const pagina = fs
  .readFileSync("index.html", "utf8")
  // Las notas y la sangría son para quien la lee aquí: son 4 KB.
  .replace(/<!--[^]*?-->/g, "")
  .replace(/\n +/g, "\n")
  .replaceAll("%cielo%", cielo)
  .replace(/%([\w-]+\.\w+)%/g, (_, archivo) => sale[archivo])
  .replace(
    "</head>",
    `${junto.map((a) => `<link rel="modulepreload" href="${a}" />`).join("")}</head>`,
  );
// La página ya nombra a todos por su huella: si algo cambia, cambia ella.
const version = huella(pagina);
fs.writeFileSync("dist/index.html", pagina.replace("%version%", version));

// Al servir en local no se guarda nada: siempre se ve lo último. Los íconos no
// van en la lista: solo bajan si el navegador los pide.
const guarda = SIN_CONEXION && !sirve;
const archivos = compilados.map((a) => `/${a}`);
await esbuild.build({
  ...opciones,
  format: "iife",
  entryNames: "[name]",
  entryPoints: { sw: guarda ? "src/app/sw.js" : "src/app/retiro.js" },
  banner: {
    js: `self.lanzamiento=${JSON.stringify({ version, archivos })};`,
  },
});
