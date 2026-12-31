// Dónde se juega (ADR 0022): se escoge por su estampa, con dedo y con teclado,
// se queda guardado, el enlace manda y cambiar no junta memoria.
import assert from "node:assert/strict";
import { cuenta } from "./caja.js";

// El CI dibuja sin GPU: todo tarda más (ms).
const LENTO = 180000;
const LUGARES = [
  ["carpinteria", "Carpintería", "A la carpintería"],
  ["cancha", "Cancha", "A la cancha"],
  ["azotea", "Azotea", "A la azotea"],
  ["patio", "Patio", "Al patio"],
];
const boton = (page, name) => page.getByRole("button", { name, exact: true });
const opcion = (page, name) => page.getByRole("radio", { name, exact: true });
const enFase = (page, f) => page.waitForSelector(`[data-fase=${f}]`);
/** El lugar ya está puesto en la escena, no solo escogido. */
const puesto = (page, id) =>
  page.waitForFunction((id) => window.__trompo.lugar.cual() === id, id);
const guardado = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("trompo.mio")).elige);
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/lugar-${que}.png` });

/** Tocar la estampa cambia el lugar; en Inicio, el botón ya lo dice. */
async function escoge(page) {
  await boton(page, "Al patio").click();
  const grupo = page.getByRole("group", { name: "Dónde" });
  assert.equal(await grupo.getByRole("radio").count(), LUGARES.length);
  for (const [id, nombre, vamos] of LUGARES) {
    await page.getByText(nombre, { exact: true }).click();
    assert.ok(await opcion(page, nombre).isChecked());
    await puesto(page, id);
    assert.equal((await guardado(page)).lugar, id);
    await page.evaluate(() => history.back());
    await boton(page, vamos).waitFor();
    await foto(page, `${id}-portada`);
    if (id === "carpinteria") await cabe(page);
    await boton(page, vamos).click();
  }
}
/** El nombre más largo cabe en el botón de Inicio. */
async function cabe(page) {
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [640, 360],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    const sobra = await page
      .locator("#a-reta")
      .evaluate((e) => e.clientWidth - e.scrollWidth);
    assert.ok(sobra >= 0, `se corta en ${width}x${height}`);
  }
}
/** Dar otra vuelta por todos deja lo mismo en la tarjeta de video. */
async function noJunta(page) {
  const vuelta = async () => {
    for (const [id, nombre] of LUGARES) {
      await page.getByText(nombre, { exact: true }).click();
      await puesto(page, id);
    }
    await page.evaluate(async () => {
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    });
    return page.evaluate(() => ({ ...window.__gasta }));
  };
  const antes = await vuelta();
  assert.equal(antes.contextos, 1);
  assert.deepEqual(await vuelta(), antes);
}
/** Con flechas, y sin esperar a que esté puesto: se juega en el que quedó. */
async function teclado(page) {
  await opcion(page, "Patio").focus();
  await page.keyboard.press("ArrowRight");
  assert.ok(await opcion(page, "Carpintería").isChecked());
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await enFase(page, "lanza");
  assert.equal(
    await page.evaluate(() => window.__trompo.lugar.cual()),
    "cancha",
  );
  await foto(page, "cancha-mesa");
}
/** Recargar lo recuerda; el enlace escoge por ti y uno inventado se ignora. */
async function recuerda(page, url) {
  await page.goto(url);
  await boton(page, "A la cancha").waitFor();
  await puesto(page, "cancha");
  await page.goto(`${url}?escenario=luna`);
  await boton(page, "A la cancha").waitFor();
  await page.goto(`${url}?escenario=azotea`);
  await boton(page, "A la azotea").click();
  assert.ok(await opcion(page, "Azotea").isChecked());
  await boton(page, "Éntrale").click();
  await enFase(page, "lanza");
  await puesto(page, "azotea");
  await foto(page, "azotea-mesa");
}

export default async function lugares({ browser, url }) {
  const contexto = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  await contexto.addInitScript(cuenta);
  const page = await contexto.newPage();
  page.setDefaultTimeout(LENTO);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  await page.goto(url);
  await boton(page, "Al patio").waitFor();
  await escoge(page);
  await noJunta(page);
  await teclado(page);
  await recuerda(page, url);
  assert.deepEqual(errores, []);
  await contexto.close();
}
