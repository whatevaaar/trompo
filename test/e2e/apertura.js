// La apertura (ADR 0044): la caja, la carta y el primer tiro, con dedo y con teclado;
// que salga una sola vez, que se pueda saltar y que la carta se vuelva a leer.
import assert from "node:assert/strict";
import fs from "node:fs";

import { cuadros, enFase, juego, pagina } from "./comunes.js";

const FOTOS = "artifacts/apertura";
const TAMANOS = [
  ["360x640", 360, 640],
  ["390x844", 390, 844],
  ["acostado", 844, 390],
];
const DEDO = 44;
const SEMILLA = -1936;

const escena = (page, cual) =>
  page.waitForSelector(`#apertura[data-escena=${cual}] .es-${cual}`);
const seFue = (page) =>
  page.waitForSelector("#apertura", { state: "detached" });
/** Ya entró la escena y se fue la de antes. */
const quieta = (page) =>
  page.waitForFunction(
    () =>
      !document.querySelector("#apertura .se-va") &&
      document
        .querySelector("#apertura .escena")
        .getAnimations()
        .every((a) => a.playState === "finished"),
  );
const foto = (page, n) => page.screenshot({ path: `${FOTOS}/${n}.png` });
async function enMedio(page, cual) {
  const { x, y, width, height } = await page.locator(cual).boundingBox();
  return { x: x + width / 2, y: y + height / 2, width, height };
}
/** Lo que se toca se alcanza y cabe en la pantalla. */
async function seAlcanza(page, cual) {
  const { x, y, width, height } = await enMedio(page, cual);
  const { width: w, height: h } = page.viewportSize();
  assert.ok(width >= DEDO && height >= DEDO, `${cual}: ${width}x${height}`);
  assert.ok(x > 0 && x < w && y > 0 && y < h, `${cual} se sale`);
  const suyo = await page.evaluate(
    ([cual, x, y]) =>
      !!document.elementFromPoint(x, y)?.closest(cual.split(" ").at(-1)),
    [cual, x, y],
  );
  assert.ok(suyo, `algo tapa ${cual}`);
}
async function arrastra(page, cual, dx, dy, veces = 1) {
  const { x, y } = await enMedio(page, cual);
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 0; i < veces; i++) {
    await page.mouse.move(x + dx, y + dy, { steps: 4 });
    if (veces > 1) await page.mouse.move(x - dx, y - dy, { steps: 4 });
  }
  await page.mouse.up();
}
const llega = (page) => page.waitForSelector(".en-la-mano.llego");

/** Como se juega: con el dedo, de la puerta al primer tiro. */
async function conDedo(sitio) {
  const { page, cierra } = await pagina(sitio, { apertura: true });
  await escena(page, "paquete");
  await foto(page, "paquete");
  await page.click("#apertura button.paquete");
  await escena(page, "mecate");
  await arrastra(page, ".punta", 0, 40);
  assert.equal(
    await page.locator("#apertura").getAttribute("data-escena"),
    "mecate",
    "un jaloncito no la abre",
  );
  await arrastra(page, ".punta", 0, 190);
  await escena(page, "carta");
  await foto(page, "carta");
  const papel = page.locator(".hoja-de-carta");
  assert.match(await papel.textContent(), /^Para mi nieto/);
  await page.click(".hoja-de-carta .principal");
  await escena(page, "renegado");
  await llega(page);
  await quieta(page);
  // De lado a lado, bajando.
  const c = await enMedio(page, ".en-la-mano");
  await page.mouse.move(c.x, c.y - c.height / 2 + 8);
  await page.mouse.down();
  for (let v = -0.45; v < 0.5; v += 0.1)
    for (const u of [-0.45, 0.45])
      await page.mouse.move(c.x + u * c.width, c.y + v * c.height, {
        steps: 6,
      });
  await page.mouse.up();
  await page.waitForSelector(".en-la-mano.limpio");
  await foto(page, "renegado");
  const sigue = page.locator(".es-renegado .principal");
  assert.equal(await sigue.isVisible(), false, "falta hallarle los golpes");
  // Con calma, para no pasarse ninguno.
  for (let i = 0; i < 40 && !(await sigue.isVisible()); i++)
    await arrastra(page, ".en-la-mano", c.width * 0.05, 0);
  await sigue.click();
  await escena(page, "falta");
  await foto(page, "falta");
  await arrastra(page, ".la-cajita", 40, 0, 3);
  await escena(page, "camion");
  await foto(page, "camion");
  await page.click(".es-camion");
  await escena(page, "tiro");
  await foto(page, "tiro");
  await arrastra(page, ".es-tiro .argolla", -70, 90);
  await seFue(page);
  const j = await juego(page);
  const t = j.trompos.find((t) => t.id === j.activo);
  assert.equal(t.pinta.semilla, SEMILLA);
  assert.equal(t.mano, "zurda", "gira para donde se jaló");
  assert.equal(j.trompos.length, 1, "es el único");

  await page.reload();
  await enFase(page, "arma");
  await page.waitForFunction(() => window.__trompo && !document.hidden);
  await cuadros(page, 2);
  assert.equal(await page.locator("#apertura").count(), 0, "llega una vez");
  // La carta, otra vez.
  await page.click("#a-carta");
  await escena(page, "carta");
  await page.keyboard.press("Escape");
  await seFue(page);
  await page.click("#a-carta");
  await page.click(".hoja-de-carta .principal");
  await seFue(page);
  await cierra();
}

/** Con puras teclas, en cada tamaño: todo cabe y se alcanza. */
async function conTeclado(sitio, [nombre, width, height]) {
  const { page, cierra } = await pagina(sitio, {
    apertura: true,
    width,
    height,
  });
  const pulsa = async (cual) => {
    await quieta(page);
    await foto(page, `${nombre}-${cual.replaceAll(/\W+/g, "")}`);
    await seAlcanza(page, cual);
    await page.locator(cual).press("Enter");
  };
  await escena(page, "paquete");
  await pulsa("button.paquete");
  await escena(page, "mecate");
  await pulsa(".punta");
  await escena(page, "carta");
  await page.locator(".hoja-de-carta .principal").scrollIntoViewIfNeeded();
  await pulsa(".hoja-de-carta .principal");
  await escena(page, "renegado");
  await llega(page);
  for (let i = 0; i < 4; i++) await pulsa(".en-la-mano");
  await pulsa(".es-renegado .principal");
  await escena(page, "falta");
  await pulsa(".la-cajita");
  await escena(page, "camion");
  await page.click(".es-camion");
  await escena(page, "tiro");
  await pulsa(".es-tiro .argolla");
  await seFue(page);
  await cierra();
}
/** Saltarla es de una vez, y El Renegado llega igual. */
async function saltada(sitio) {
  const { page, cierra } = await pagina(sitio, { apertura: true });
  await escena(page, "paquete");
  await page.keyboard.press("Escape");
  await escena(page, "paquete");
  await page.click("#apertura .salta");
  await seFue(page);
  assert.equal((await juego(page)).trompos[0].pinta.semilla, SEMILLA);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("trompo.apertura")),
    "1",
  );
  await cierra();
}

export default async function apertura(sitio) {
  fs.mkdirSync(FOTOS, { recursive: true });
  await saltada(sitio);
  await conDedo(sitio);
  for (const t of TAMANOS) await conTeclado(sitio, t);
}
