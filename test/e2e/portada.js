// El menú, cerrado y abierto, con el trompo más alto y el más ancho: el letrero
// cabe completo y nadie lo tapa, y las corcholatas no tocan al trompo.
import assert from "node:assert/strict";
import fs from "node:fs";

const TAMANOS = [
  ["360x560", 360, 560],
  ["393x600", 393, 600],
  ["390x664", 390, 664],
  ["412x740", 412, 740],
  ["360x640", 360, 640],
  ["360x800", 360, 800],
  ["390x844", 390, 844],
  ["430x932", 430, 932],
  ["acostado-640x360", 640, 360],
  ["acostado-844x390", 844, 390],
  ["acostado-932x430", 932, 430],
];
// Lo que se deja a la orilla (px).
const AIRE = 2;
// El CI dibuja sin GPU: todo tarda más (ms).
const LENTO = 180000;
const TROMPOS = {
  alto: { punta: "clavo", cuerpo: "alto", cabeza: "corona" },
  panzon: { punta: "chata", cuerpo: "panzon", cabeza: "plana" },
};

const mide = (page) =>
  page.evaluate(() => {
    const { letrero, cosa } = window.__trompo.portada();
    const caja = (id) => {
      const e = document.getElementById(id);
      if (!e.checkVisibility({ visibilityProperty: true })) return null;
      const { left, right, top, bottom } = e.getBoundingClientRect();
      return { left, right, top, bottom };
    };
    return {
      letrero,
      trompo: cosa,
      sonido: caja("sonido"),
      vibra: caja("vibra"),
      tesoros: caja("a-tesoros"),
      pantalla: { left: 0, top: 0, right: innerWidth, bottom: innerHeight },
    };
  });
const cabe = (a, en) =>
  a.left >= en.left + AIRE &&
  a.right <= en.right - AIRE &&
  a.top >= en.top + AIRE &&
  a.bottom <= en.bottom - AIRE;
const separados = (a, b) =>
  !a ||
  !b ||
  a.right <= b.left ||
  b.right <= a.left ||
  a.bottom <= b.top ||
  b.bottom <= a.top;

/** Lo que está mal, así como se ve ahora. */
async function revisa(page, donde, acostado) {
  await page.evaluate(async () => {
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
  });
  const m = await mide(page);
  const como = `${donde}: ${JSON.stringify(m, (_, v) => (typeof v === "number" ? Math.round(v) : v))}`;
  await page.screenshot({ path: `artifacts/portada/${donde}.png` });
  const mal = [];
  // Acostado y abierta, el letrero sale de cuadro: manda la caja.
  if (!acostado || donde.endsWith("cerrada")) {
    if (!cabe(m.letrero, m.pantalla)) mal.push(`letrero cortado · ${como}`);
    if (!separados(m.letrero, m.trompo)) mal.push(`letrero tapado · ${como}`);
  }
  if (!cabe(m.trompo, m.pantalla)) mal.push(`trompo cortado · ${como}`);
  for (const que of ["sonido", "vibra"])
    for (const con of ["letrero", "tesoros"])
      if (!separados(m[que], m[con])) mal.push(`${que} en ${con} · ${como}`);
  if (!separados(m.sonido, m.vibra)) mal.push(`se enciman · ${como}`);
  return mal;
}

export default async function portada({ browser, url }) {
  fs.mkdirSync("artifacts/portada", { recursive: true });
  const contexto = await browser.newContext({ reducedMotion: "reduce" });
  const page = await contexto.newPage();
  page.setDefaultTimeout(LENTO);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  const mal = [];
  for (const [cual, elige] of Object.entries(TROMPOS)) {
    await page.goto(url);
    await page.waitForSelector("[data-fase=arma]");
    await page.evaluate(
      (f) => {
        // Sin colección, se empieza con lo de la ficha (ADR 0032).
        localStorage.removeItem("trompo.coleccion");
        localStorage.setItem("trompo.mio", JSON.stringify(f));
      },
      { v: 1, semilla: 7, nombre: "Tepachequete", elige },
    );
    await page.reload();
    await page.waitForSelector("[data-fase=arma]");
    for (const [nombre, width, height] of TAMANOS) {
      await page.setViewportSize({ width, height });
      const donde = `${cual}-${nombre}`;
      const acostado = width > height;
      mal.push(...(await revisa(page, `${donde}-cerrada`, acostado)));
      await page.click("#a-taller");
      mal.push(...(await revisa(page, `${donde}-abierta`, acostado)));
      await page.keyboard.press("Escape");
    }
  }
  // Antes de revisar: si falla, que no se quede dibujando.
  await contexto.close();
  assert.deepEqual(mal, []);
  assert.deepEqual(errores, []);
}
