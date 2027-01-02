// El sonido (ADR 0023): despierta con un toque, se silencia y se recuerda, y
// se calla con la pestaña oculta y en la pausa. Y el final: la caja, el toque
// que lo adelanta y las fotos de cada caso.
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  boton,
  enFase,
  enPantalla,
  entra as abreCon,
  juegaRapida,
  sale,
} from "./comunes.js";

const TAMANOS = [
  ["390x844", 390, 844],
  ["360x640", 360, 640],
  ["acostado", 844, 390],
];
const estado = (page, e) =>
  page.waitForFunction((e) => window.__trompo.oido.estado() === e, e);
/** Lo que sale de la consola llega a cero, o sube de ahí. */
const volumen = (page, si) =>
  page.waitForFunction((si) => {
    const v = window.__trompo.oido.volumen();
    return si ? v > 0.9 : v < 0.05;
  }, si);
/** Como si cambiaran de pestaña. */
const oculta = (page, si) =>
  page.evaluate((si) => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => si,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, si);
const entra = (page) => juegaRapida(page, { donde: "patio", dos: false });
/** Los dos ya giran y la ronda sigue. */
async function lanza(page) {
  const { x, y, width } = await page.locator("#cuerda").boundingBox();
  await page.mouse.move(x + width / 2, y + 40);
  await page.mouse.down();
  await page.mouse.move(x + width / 2, y + 130, { steps: 3 });
  await page.mouse.up();
  await enFase(page, "juega");
  await page.waitForFunction(() =>
    window.__trompo.r.lados.every((l) => l.lanzado && l.trompo.pos.y < 7),
  );
}
/** La da por acabada, si todavía se pelea. */
const acaba = (page, gana, marcador) =>
  page.waitForFunction(
    ([gana, marcador]) => {
      const { p, r } = window.__trompo;
      if (document.body.dataset.fase !== "juega" || r.gana !== null)
        return false;
      p.marcador.splice(0, 2, ...marcador);
      r.gana = gana;
      r.motivo = "detenido";
      return true;
    },
    [gana, marcador],
  );

async function abreYCierra(page) {
  await page.click("#a-cuadra");
  await enPantalla(page, "cuadra");
  await page.evaluate(() => history.back());
  await enPantalla(page, "inicio");
}
async function suena(page) {
  assert.equal(
    await page.evaluate(() => window.__trompo.oido.estado()),
    "sin abrir",
    "sin tocar nada no se pide audio",
  );
  await abreYCierra(page);
  await estado(page, "running");
  // Silenciar se queda, aunque se recargue.
  await boton(page, "Sonido").click();
  await estado(page, "mudo");
  await volumen(page, false);
  await page.reload();
  await enFase(page, "arma");
  assert.equal(
    await boton(page, "Sonido").getAttribute("aria-pressed"),
    "false",
  );
  await abreYCierra(page);
  await estado(page, "mudo");
  // Se vuelve a poner con el mismo toque, sin buscar otro.
  await boton(page, "Sonido").click();
  await estado(page, "running");
  await volumen(page, true);
}
async function calla(page) {
  await entra(page);
  await lanza(page);
  await volumen(page, true);
  await oculta(page, true);
  await estado(page, "suspended");
  await oculta(page, false);
  await estado(page, "running");
  await volumen(page, true);
  // La pausa también calla, y ahí se puede silenciar sin salir.
  await boton(page, "Salir de la partida").click();
  await volumen(page, false);
  const dialogo = page.getByRole("dialog");
  await dialogo.getByRole("button", { name: "Sonido" }).click();
  await estado(page, "mudo");
  await dialogo.getByRole("button", { name: "Sonido" }).click();
  await boton(page, "Seguir").click();
  await volumen(page, true);
  // Una llamada lo quita sin ocultar nada: el siguiente toque lo regresa.
  await page.evaluate(() => window.__trompo.oido.interrumpe());
  await estado(page, "suspended");
  await page.mouse.click(195, 300);
  await estado(page, "running");
}
async function remata(page) {
  const letrero = (t) =>
    page.waitForFunction(
      (t) => document.getElementById("aviso").textContent.includes(t),
      t,
    );
  // Una ronda nueva: la otra pudo acabar sola.
  await sale(page);
  await entra(page);
  await lanza(page);
  await acaba(page, 1, [0, 0]);
  await enFase(page, "acabo");
  await letrero("Se te apagó");
  assert.equal(await page.textContent("#marcador"), "0 – 1");
  // Tocar es seguir.
  await page.mouse.click(195, 300);
  await enFase(page, "lanza");
}
/** Las fotos: van sin movimiento, así salen iguales en cualquier máquina. */
async function retrata(sitio) {
  fs.mkdirSync("artifacts/final", { recursive: true });
  const { page, cierra } = await abreCon(sitio, 390, 844);
  for (const [tam, width, height] of TAMANOS) {
    await page.setViewportSize({ width, height });
    for (const [caso, gana, marcador] of [
      ["gana-ronda", 0, [0, 0]],
      ["pierde-ronda", 1, [0, 0]],
      ["gana-partida", 0, [1, 1]],
    ]) {
      await entra(page);
      await lanza(page);
      await acaba(page, gana, marcador);
      // El marcador cambia cuando cae la caja.
      await page.waitForFunction(
        (n) => document.getElementById("marcador").textContent.includes(n),
        String(marcador[0] + 1),
      );
      await page.evaluate(
        () =>
          new Promise((ok) =>
            requestAnimationFrame(() => requestAnimationFrame(ok)),
          ),
      );
      await page.screenshot({ path: `artifacts/final/${caso}-${tam}.png` });
      if (marcador[0]) await enFase(page, "fin");
      await sale(page);
    }
  }
  await cierra();
}

export default async function sonido(sitio) {
  const { page, cierra } = await abreCon(sitio, 390, 844, {
    reducedMotion: "no-preference",
    // Como en un iPhone: sin vibración.
    al: [
      () => {
        delete Navigator.prototype.vibrate;
      },
    ],
  });
  await suena(page);
  await calla(page);
  await remata(page);
  await cierra();
  await retrata(sitio);
}
