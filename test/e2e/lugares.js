// Dónde se juega la rápida (ADR 0022 y 0041): se escoge por su estampa, con dedo y con
// teclado, se ve de una vez en su ruedo, se queda guardado, el enlace manda y cambiar
// no junta memoria.
import assert from "node:assert/strict";
import { cuenta } from "./caja.js";
import {
  abre,
  aLaRapida,
  enFase,
  enLugar,
  enPantalla,
  entra,
  foto,
  juego,
  noJunta,
  raspa,
} from "./comunes.js";

const LUGARES = [
  ["carpinteria", "Carpintería"],
  ["cancha", "Cancha"],
  ["azotea", "Azotea"],
  ["patio", "Patio"],
];
const opcion = (page, name) => page.getByRole("radio", { name });
const guardada = async (page) => (await juego(page)).rapida;

/** Tocar la estampa cambia el lugar ahí mismo, con quien vive en él. */
async function escoge(page) {
  await abre(page, "rapida");
  const grupo = page.getByRole("group", { name: "Dónde" });
  assert.equal(await grupo.getByRole("radio").count(), LUGARES.length);
  for (const [id, nombre] of LUGARES) {
    await opcion(page, nombre).check();
    await enLugar(page, id);
    assert.equal((await guardada(page)).donde, id);
    const quien = await page.evaluate(() => window.__trompo.suya.nombre);
    assert.match(
      await page.textContent("#contra"),
      new RegExp(`^Contra ${quien}`),
    );
    // Solo la Azotea castiga lo ligero.
    assert.equal(await page.isVisible("#aviso-rapida"), id === "azotea");
    await foto(page, `lugar-${id}`);
  }
}
/** Dar otra vuelta por todos deja lo mismo en la tarjeta de video. */
async function daVueltas(page) {
  const vuelta = async () => {
    for (const [id, nombre] of LUGARES) {
      await opcion(page, nombre).check();
      await enLugar(page, id);
    }
    await page.evaluate(async () => {
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    });
    return page.evaluate(() => ({ ...window.__gasta }));
  };
  // La caja de Tesoros se pinta al último: que no se cuente entre vuelta y vuelta.
  await vuelta();
  await page.waitForFunction(() => window.__trompo.caja.pintada());
  await noJunta(vuelta);
}
/** Con flechas, y sin esperar a que esté puesto: se juega en el que quedó. */
async function teclado(page) {
  await opcion(page, "Patio").focus();
  await page.keyboard.press("ArrowRight");
  assert.ok(await opcion(page, "Carpintería").isChecked());
  await page.keyboard.press("ArrowRight");
  await raspa(page, "juega-rapida");
  await enFase(page, "lanza");
  assert.equal(
    await page.evaluate(() => window.__trompo.lugar.cual()),
    "cancha",
  );
  await foto(page, "lugar-cancha-mesa");
}
/** Recargar lo recuerda; el enlace escoge por ti y uno inventado se ignora. */
async function recuerda(page, url) {
  const abreEn = async (busca, donde) => {
    await page.goto(`${url}${busca}`);
    await enPantalla(page, "inicio");
    await abre(page, "rapida");
    await enLugar(page, donde);
    assert.ok(await page.isChecked(`[value=${donde}]`));
  };
  await abreEn("", "cancha");
  await abreEn("?escenario=luna", "cancha");
  await abreEn("?escenario=azotea", "azotea");
  await raspa(page, "juega-rapida");
  await enFase(page, "lanza");
  await foto(page, "lugar-azotea-mesa");
}
/** La campaña pone el suyo, y la rápida recuerda el que escogiste. */
async function cadaQuien(page) {
  await page.reload();
  await enPantalla(page, "inicio");
  await raspa(page, "jugar");
  await enPantalla(page, "vecino");
  await enLugar(page, "patio");
  await page.evaluate(() => history.back());
  await enPantalla(page, "inicio");
  await aLaRapida(page);
  await enLugar(page, "azotea");
}

export default async function lugares(sitio) {
  const { page, cierra } = await entra(sitio, 390, 844, { al: [cuenta] });
  await escoge(page);
  await daVueltas(page);
  await teclado(page);
  await recuerda(page, sitio.url);
  await cadaQuien(page);
  await cierra();
}
