// Corre los recorridos de test/e2e/ contra dist/ en Chromium.
//   npm run test:e2e                una tras otra, todas
//   npm run test:e2e -- --parte a   las de una parte (tools/ci-partes.json)
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright";

const NO_ESTA = 404;
const MS = 1000;
const TIPOS = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
const partes = JSON.parse(
  fs.readFileSync(new URL("./ci-partes.json", import.meta.url), "utf8"),
).e2e;
const i = process.argv.indexOf("--parte");
const scripts =
  i < 0 ? Object.values(partes).flat() : partes[process.argv[i + 1]];
if (!scripts) throw new Error(`No hay parte «${process.argv[i + 1]}».`);

const sitio = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://x");
  const file = path.join("dist", path.basename(pathname) || "index.html");
  if (!fs.existsSync(file)) return res.writeHead(NO_ESTA).end();
  res.setHeader("Content-Type", TIPOS[path.extname(file)] ?? "text/plain");
  fs.createReadStream(file).pipe(res);
});
await new Promise((ok) => sitio.listen(0, ok));
const url = `http://localhost:${sitio.address().port}/`;
fs.mkdirSync("artifacts", { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
let mal = 0;
for (const id of scripts) {
  const ini = performance.now();
  const tarda = () => `${((performance.now() - ini) / MS).toFixed(0)} s`;
  try {
    const { default: corre } = await import(`../test/e2e/${id}.js`);
    await corre({ browser, url });
    console.log(`ok   ${id} · ${tarda()}`);
  } catch (e) {
    mal++;
    console.log(`MAL  ${id} · ${tarda()}\n${e.stack}`);
  }
  // El que falla deja su página dibujando, y le quita tiempo al que sigue.
  for (const c of browser.contexts()) await c.close();
}
await browser.close();
sitio.close();
process.exitCode = mal ? 1 : 0;
