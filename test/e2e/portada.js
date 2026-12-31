// La portada en los dos extremos de su vaivén: el letrero cabe completo y la
// bocina no toca ni al letrero ni al trompo.
import assert from "node:assert/strict";
import fs from "node:fs";

const TAMANOS = [
  ["360x640", 360, 640],
  ["360x800", 360, 800],
  ["390x844", 390, 844],
  ["430x932", 430, 932],
  ["acostado-640x360", 640, 360],
  ["acostado-844x390", 844, 390],
  ["acostado-932x430", 932, 430],
];
// Lo mínimo que se toca con el dedo, y lo que se deja entre las cosas (px).
const DEDO = 44;
const AIRE = 2;
const CERCA = 20;
// El CI dibuja sin GPU: todo tarda más (ms).
const LENTO = 180000;
// El más ancho: si ese deja lugar, los otros también.
const PANZON = {
  v: 1,
  semilla: 7,
  nombre: "Tepache",
  elige: { punta: "clavo", cuerpo: "panzon", cabeza: "plana" },
};

/** Adelanta el reloj hasta la otra punta del vaivén y espera a que se dibuje. */
async function hasta(page, lado) {
  const falta = await page.evaluate((lado) => {
    // Lo que tarda en ir y venir (s), como en \`PORTADA.mece\`.
    const vuelta = (2 * Math.PI) / 0.45;
    const punta = (lado > 0 ? 1 / 4 : 3 / 4) * vuelta;
    const va = (performance.now() / 1000) % vuelta;
    return ((punta - va + vuelta) % vuelta) * 1000;
  }, lado);
  await page.clock.fastForward(Math.round(falta));
  await page.waitForFunction(
    (lado) => window.__trompo.portada().vaiven * lado > 0.99,
    lado,
  );
}
const mide = (page) =>
  page.evaluate((cerca) => {
    const caja = (e) => {
      const { left, right, top, bottom } = e.getBoundingClientRect();
      return { left, right, top, bottom };
    };
    const inicio = document.getElementById("inicio");
    const marco = caja(inicio);
    const faja = caja(inicio.querySelector(".faja"));
    // Por dentro de la raya; acostado, la faja va a la derecha.
    const raya = inicio.clientLeft;
    const acostado = faja.top < innerHeight / 3;
    const bocina = caja(inicio.querySelector(".bocina"));
    // El trompo se angosta abajo: cuenta lo que queda a la altura del botón.
    const { letrero, cosa } = window.__trompo.portada(bocina.top - cerca);
    return {
      hueco: {
        left: marco.left + raya,
        top: marco.top + raya,
        right: acostado ? faja.left : marco.right - raya,
        bottom: acostado ? marco.bottom - raya : faja.top,
      },
      letrero,
      trompo: cosa,
      bocina,
      tesoros: caja(document.getElementById("a-tesoros")),
    };
  }, CERCA);
const cabe = (a, en) =>
  a.left >= en.left + AIRE &&
  a.right <= en.right - AIRE &&
  a.top >= en.top + AIRE &&
  a.bottom <= en.bottom - AIRE;
const separados = (a, b) =>
  !b ||
  a.right + AIRE <= b.left ||
  b.right + AIRE <= a.left ||
  a.bottom + AIRE <= b.top ||
  b.bottom + AIRE <= a.top;

export default async function portada({ browser, url }) {
  fs.mkdirSync("artifacts/portada", { recursive: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(LENTO);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.addInitScript(
    (f) => localStorage.setItem("trompo.mio", JSON.stringify(f)),
    PANZON,
  );
  await page.clock.install();
  const mal = [];
  for (const [nombre, width, height] of TAMANOS) {
    await page.setViewportSize({ width, height });
    await page.goto(url);
    await page.waitForSelector("[data-fase=arma]");
    for (const [punta, lado] of [
      ["izq", -1],
      ["der", 1],
    ]) {
      await hasta(page, lado);
      const m = await mide(page);
      const donde = `${nombre} ${punta}: ${JSON.stringify(m, (_, v) => (typeof v === "number" ? Math.round(v) : v))}`;
      console.log(`     ${donde}`);
      const { bocina: b } = m;
      if (!cabe(m.letrero, m.hueco)) mal.push(`letrero cortado · ${donde}`);
      if (b.right - b.left < DEDO || b.bottom - b.top < DEDO)
        mal.push(`bocina chica · ${donde}`);
      if (!cabe(b, m.hueco)) mal.push(`bocina fuera · ${donde}`);
      for (const que of ["letrero", "trompo", "tesoros"])
        if (!separados(b, m[que])) mal.push(`bocina en ${que} · ${donde}`);
      await page.screenshot({
        path: `artifacts/portada/${nombre}-${punta}.png`,
      });
    }
  }
  // Antes de revisar: si falla, que no se quede dibujando.
  await page.close();
  assert.deepEqual(mal, []);
  assert.deepEqual(errores, []);
}
