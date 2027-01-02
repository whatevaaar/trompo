// Inicio y el taller, con el trompo más alto y el más ancho: el letrero cabe
// completo y nadie lo tapa, y el trompo se ve entero sobre lo que se toca.
import assert from "node:assert/strict";
import fs from "node:fs";
import { alVecino, enPantalla, entra } from "./comunes.js";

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
const TROMPOS = {
  alto: { punta: "clavo", cuerpo: "alto", cabeza: "corona" },
  ancho: { punta: "clavo", cuerpo: "ancho", cabeza: "corona" },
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
      carta: caja("a-carta"),
      vibra: caja("vibra"),
      abajo: caja("a-tesoros"),
      cajita: caja("jugar"),
      titulo: caja("taller-titulo"),
      banco: caja("taller-pie"),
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
async function revisa(page, donde) {
  await page.evaluate(async () => {
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
  });
  const m = await mide(page);
  const como = `${donde}: ${JSON.stringify(m, (_, v) => (typeof v === "number" ? Math.round(v) : v))}`;
  await page.screenshot({ path: `artifacts/portada/${donde}.png` });
  const mal = [];
  // En el taller no hay letrero: va el nombre, y el trompo queda entre él y el banco.
  if (donde.endsWith("cerrada")) {
    if (!cabe(m.letrero, m.pantalla)) mal.push(`letrero cortado · ${como}`);
    if (!separados(m.letrero, m.trompo)) mal.push(`letrero tapado · ${como}`);
  }
  if (!cabe(m.trompo, m.pantalla)) mal.push(`trompo cortado · ${como}`);
  for (const que of ["sonido", "vibra"])
    if (!separados(m[que], m.letrero)) mal.push(`${que} en letrero · ${como}`);
  for (const que of ["abajo", "cajita", "titulo", "banco"])
    if (!separados(m[que], m.trompo)) mal.push(`${que} en trompo · ${como}`);
  return mal;
}

export default async function portada(sitio) {
  fs.mkdirSync("artifacts/portada", { recursive: true });
  const mal = [];
  for (const [cual, elige] of Object.entries(TROMPOS)) {
    const { page, cierra } = await entra(sitio, 390, 844, {
      guardado: {
        "trompo.mio": { v: 1, semilla: 7, nombre: "Tepachequete", elige },
      },
    });
    // Lo de «Torneando los trompos…» se quita: si no, tapa el letrero.
    assert.equal(await page.textContent("#aviso"), "");
    for (const [nombre, width, height] of TAMANOS) {
      await page.setViewportSize({ width, height });
      const donde = `${cual}-${nombre}`;
      mal.push(...(await revisa(page, `${donde}-cerrada`)));
      await alVecino(page);
      await page.click("#al-taller");
      await enPantalla(page, "taller");
      mal.push(...(await revisa(page, `${donde}-abierta`)));
      await page.evaluate(() => history.go(-2));
      await enPantalla(page, "inicio");
    }
    await cierra();
  }
  assert.deepEqual(mal, []);
}
