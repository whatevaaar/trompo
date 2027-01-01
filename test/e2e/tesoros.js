// La caja de Tesoros (ADR 0021) en cada tamaño de pantalla, sin juntar memoria,
// sin contexto WebGL y tocada mientras se abre. Lo que se hace con ella, en caja.js.
import assert from "node:assert/strict";
import {
  abertura,
  bajaLaTapa,
  boton,
  caja,
  cuadros,
  deCerca,
  enLugar,
  entra,
  foto,
  hondo,
  LENTO,
  lista,
  nombres,
  pieza,
  toca,
} from "./caja.js";

const TAMANOS = [
  ["360x640", 360, 640],
  ["390x844", 390, 844],
  ["acostado", 844, 390],
  ["acostado-chico", 640, 360],
];
// Lo mínimo que se toca con el dedo (px).
const DEDO = 44;

/** Lo que se toca cabe, tiene buen tamaño y nadie lo tapa. */
async function cabe(page, donde) {
  const mal = await page.evaluate((min) => {
    const abre = document.querySelector("#tesoros:not([hidden])");
    const mal = [];
    for (const e of (abre ?? document).querySelectorAll(
      "button, #rotulo, #pista",
    )) {
      const r = e.getBoundingClientRect();
      if (!r.width) continue;
      const quien = e.ariaLabel || e.textContent;
      if (e.matches("button") && (r.width < min || r.height < min))
        mal.push(`${quien}: chico`);
      if (
        r.left < 0 ||
        r.top < 0 ||
        r.right > innerWidth ||
        r.bottom > innerHeight
      )
        mal.push(`${quien}: se sale`);
      // Los lugares los toca la caja, no el botón; lo demás no debe taparse.
      if (e.matches("#lugares button, #volver, #mudar, p")) continue;
      const en = document.elementFromPoint(
        (r.left + r.right) / 2,
        (r.top + r.bottom) / 2,
      );
      if (!e.contains(en)) mal.push(`${quien}: tapado`);
    }
    return mal;
  }, DEDO);
  assert.deepEqual(mal, [], donde);
}
async function tamanos(page) {
  for (const [nombre, width, height] of TAMANOS) {
    await page.setViewportSize({ width, height });
    await boton(page, "Tesoros").waitFor();
    await cuadros(page, 2);
    await cabe(page, `inicio ${nombre}`);
    await foto(page, `inicio-${nombre}`);
    await boton(page, "Tesoros").click();
    await lista(page);
    await cuadros(page, 2);
    await cabe(page, `caja ${nombre}`);
    await foto(page, nombre);
    await toca(page, 7);
    await deCerca(page);
    await cuadros(page, 2);
    await cabe(page, `pieza ${nombre}`);
    await foto(page, `pieza-${nombre}`);
    // Tocar fuera del trompo lo regresa.
    await page.mouse.click(width - 8, height - 8);
    await enLugar(page, 7);
    await bajaLaTapa(page);
    await caja(page).waitFor({ state: "hidden" });
  }
  await page.setViewportSize({ width: 390, height: 844 });
}

/** Abrir y cerrar no junta nada: un solo contexto y las mismas texturas. */
async function noJunta(page) {
  const abre = async () => {
    await boton(page, "Tesoros").click();
    await lista(page);
    await cuadros(page, 2);
    await toca(page, 7);
    await deCerca(page);
    await page.waitForFunction(() => window.__trompo.caja.fina());
    await page.keyboard.press("Escape");
    await hondo(page, 1);
    await page.keyboard.press("Escape");
    await caja(page).waitFor({ state: "hidden" });
    return page.evaluate(() => ({ ...window.__gasta }));
  };
  const antes = await abre();
  assert.equal(antes.contextos, 1);
  for (let i = 0; i < 4; i++) await abre();
  assert.deepEqual(await abre(), antes);
}
/** El teléfono le quita el contexto a la app mientras está al fondo. */
async function sinContexto(page) {
  await page.evaluate(() => {
    const gl = document.getElementById("mesa").getContext("webgl2");
    window.__gl = gl.getExtension("WEBGL_lose_context");
  });
  await boton(page, "Tesoros").click();
  await lista(page);
  await page.evaluate(() => window.__gl.loseContext());
  await cuadros(page, 2);
  await toca(page, 7);
  await deCerca(page);
  await page.evaluate(() => window.__gl.restoreContext());
  await cuadros(page, 4);
  await foto(page, "tras-perder-contexto");
  await page.keyboard.press("Escape");
  await hondo(page, 1);
  await page.keyboard.press("Escape");
  await caja(page).waitFor({ state: "hidden" });
}

/** Con movimiento y el reloj en la mano: tocar un trompo que ya se ve, aunque la
 * tapa siga abriéndose, lo saca. */
async function abriendo({ browser, url }) {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(LENTO);
  await page.goto(url);
  await page.waitForSelector("[data-fase=arma]");
  await boton(page, "Tesoros").click();
  await lista(page);
  const nombre = (await nombres(page))[4];
  await page.keyboard.press("Escape");
  await caja(page).waitFor({ state: "hidden" });
  await page.waitForFunction(() => window.__trompo.caja.abertura() === 0);
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  const hasta = async (cuanto) => {
    while ((await abertura(page)) < cuanto) await page.clock.runFor(16);
  };
  await boton(page, "Tesoros").click();
  await hasta(0.6);
  assert.ok((await abertura(page)) < 0.9, "todavía se está abriendo");
  await foto(page, "abriendo");
  // La cámara también viene en camino: se toca donde se ve ahora.
  const { x, y, w, h } = await page.evaluate(() =>
    window.__trompo.caja.marco(4),
  );
  await page.mouse.click(x + w / 2, y + h / 2);
  assert.equal(await pieza(page), 1, "el toque no se perdió");
  assert.equal(await page.locator("#rotulo > *").first().textContent(), nombre);
  await page.close();
}

export default async function tesoros(sitio) {
  const { page, cierra } = await entra(sitio);
  await tamanos(page);
  await noJunta(page);
  await sinContexto(page);
  await cierra();
  await abriendo(sitio);
}
