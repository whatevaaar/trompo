// El menú en cada tamaño de pantalla (ADR 0025): en todas sus pantallas, en la
// partida y al salir, lo que se toca cabe, no se encima y tiene buen tamaño.
import assert from "node:assert/strict";
import { abre, boton, cabe, cuadros, enFase, entra, foto } from "./comunes.js";

const TAMANOS = [
  // Lo que deja ver el navegador de un teléfono, con su barra.
  ["360x560", 360, 560],
  ["393x600", 393, 600],
  ["390x664", 390, 664],
  ["412x740", 412, 740],
  ["360x640", 360, 640],
  ["390x844", 390, 844],
  ["430x932", 430, 932],
  ["acostado", 844, 390],
  ["acostado-chico", 640, 360],
];
// Lo menos que mide de alto donde se raspa (px).
const LIJA = 88;

async function recorre(page, nombre) {
  await cuadros(page, 3);
  await cabe(page, `inicio ${nombre}`);
  const lija = await page.locator("#jugar").boundingBox();
  assert.ok(lija.height >= LIJA, `${nombre}: la lija mide ${lija.height}`);
  await foto(page, `inicio-${nombre}`);
  await abre(page, "taller");
  await cuadros(page, 2);
  await cabe(page, `taller ${nombre}`);
  await foto(page, `taller-${nombre}`);
  await page.click("#nombrar");
  await cabe(page, `nombre ${nombre}`);
  await foto(page, `nombre-${nombre}`);
  await page.keyboard.press("Escape");
  await boton(page, "Cerrar la caja").click();
  await abre(page, "reta");
  await cuadros(page, 2);
  await cabe(page, `reta ${nombre}`);
  await foto(page, `reta-${nombre}`);
  await page.press("#entrale", "Enter");
  await enFase(page, "lanza");
  await cabe(page, `partida ${nombre}`);
  await foto(page, `partida-${nombre}`);
  await boton(page, "Salir de la partida").click();
  await cabe(page, `salida ${nombre}`);
  await foto(page, `salida-${nombre}`);
  await boton(page, "Salir").click();
  await enFase(page, "arma");
}

export default async function tamanos(sitio) {
  const { page, cierra } = await entra(sitio, 360, 640);
  for (const [nombre, width, height] of TAMANOS) {
    await page.setViewportSize({ width, height });
    await recorre(page, nombre);
  }
  await cierra();
}
