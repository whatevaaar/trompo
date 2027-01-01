// Dibuja las familias de trompos (ADR 0040) con lo mismo que el juego, para
// compararlas a ojo, y mide lo que cuestan.
//   npm run familias            las dos hojas de siempre, en artifacts/familias/
//   npm run familias -- mesa    una sola: todas, mesa, armados, letras, detalle
//                               o actual
//   npm run familias -- mide    cuánto tarda en pintar y en dibujar tres
import fs from "node:fs";
import * as esbuild from "esbuild";
import { chromium } from "playwright";

const SALE = "artifacts/familias";
const LADO = {
  todas: 420,
  mesa: 200,
  armados: 340,
  letras: 300,
  detalle: 300,
  actual: 300,
};
const LETRAS = {
  "Lobster Two": ["lobster-two", "700-italic"],
  "Oleo Script Swash Caps": ["oleo-script-swash-caps", "400-normal"],
  "Alfa Slab One": ["alfa-slab-one", "400-normal"],
  Chango: ["chango", "400-normal"],
  "Barlow Condensed": ["barlow-condensed", "700-normal"],
};
const pide = process.argv.slice(2);
const { outputFiles } = await esbuild.build({
  entryPoints: ["tools/familias-hoja.js"],
  bundle: true,
  format: "iife",
  write: false,
});
// Con tarjeta de video, si hay: es lo que se quiere medir.
const browser = await chromium.launch(
  pide.includes("mide")
    ? { args: ["--use-angle=d3d11", "--enable-gpu"] }
    : { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
);
const page = await browser.newPage();
page.on("pageerror", (e) => console.error(e));
const css = Object.entries(LETRAS).map(([nombre, [id, cual]]) => {
  const file = `node_modules/@fontsource/${id}/files/${id}-latin-${cual}.woff2`;
  const [peso, estilo] = cual.split("-");
  return (
    `@font-face{font-family:"${nombre}";font-weight:${peso};` +
    `font-style:${estilo};src:url(data:font/woff2;base64,` +
    `${fs.readFileSync(file, "base64")})}`
  );
});
await page.addStyleTag({ content: css.join("") });
await page.addScriptTag({ content: outputFiles[0].text });
if (pide.includes("mide")) {
  console.table(await page.evaluate(() => window.mide()));
} else {
  fs.mkdirSync(SALE, { recursive: true });
  const cuales = pide.length ? pide : ["todas", "armados"];
  const hojas = await page.evaluate(
    (h) => window.hojas(h),
    cuales.map((id) => [id, LADO[id]]),
  );
  for (const [id, url] of Object.entries(hojas)) {
    fs.writeFileSync(`${SALE}/${id}.png`, url.split(",")[1], "base64");
    console.log(`${SALE}/${id}.png`);
  }
}
await browser.close();
