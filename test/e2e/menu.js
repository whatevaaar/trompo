// Las pantallas y cómo se pasa de una a otra (ADR 0041): raspar con el dedo, los
// toques, el teclado, «atrás», la salida a media partida y «Otra vez». La campaña de
// principio a fin, en cuadra.js; que quepa, en tamanos.js.
import assert from "node:assert/strict";
import {
  abre,
  alVecino,
  aLaRapida,
  atras,
  boton,
  cabe,
  cuadros,
  decide,
  enFase,
  enPantalla,
  enfocado,
  entra,
  foto,
  hondo,
  juego,
  juega,
  juegaRapida,
  raspa,
  sale,
  VIEJA,
} from "./comunes.js";

const fase = (page) => page.evaluate(() => document.body.dataset.fase);
const pantalla = (page) => page.evaluate(() => document.body.dataset.pantalla);
const pregunta = (page) => page.getByRole("dialog", { name: "¿Te vas?" });
/** Quién juega y con qué. */
const mesa = (page) =>
  page.evaluate(() => ({
    nombres: [0, 1].map(
      (i) => document.getElementById(`nombre-${i}`).textContent,
    ),
    armados: window.__trompo.r.lados.map((l) => l.armado),
  }));

/** Lo de antes sigue siendo tu trompo, y cada pantalla se cierra por donde vino. */
async function regresa(page) {
  const [t] = (await juego(page)).trompos;
  assert.deepEqual(
    [t.nombre, t.mano, t.pinta.semilla],
    [VIEJA.nombre, "zurda", VIEJA.semilla],
  );
  for (const id of ["cuadra", "rapida", "tesoros"]) {
    await abre(page, id);
    await hondo(page, 1);
    await atras(page);
    await enfocado(page, `a-${id}`);
    assert.equal(await pantalla(page), "inicio");
  }
  // De a uno: del taller al vecino, de ahí al camino y de ahí a Inicio.
  await abre(page, "cuadra");
  await raspa(page, "vamos");
  await enPantalla(page, "vecino");
  await page.click("#al-taller");
  await enPantalla(page, "taller");
  await hondo(page, 3);
  for (const [cierra, p, n] of [
    [() => atras(page), "vecino", 2],
    [() => page.click("#vecino .atras"), "cuadra", 1],
    [() => page.keyboard.press("Escape"), "inicio", 0],
  ]) {
    await cierra();
    await enPantalla(page, p);
    await hondo(page, n);
  }
  // Recargar deja la misma.
  await abre(page, "cuadra");
  await page.reload();
  await enPantalla(page, "cuadra");
  await hondo(page, 1);
  await atras(page);
  await enPantalla(page, "inicio");
}

/** De un lado al otro de la lija en 90 ms, y suelta. El ratón de verdad, con la
 * hora de cada paso y sin esperar a la página: por software, un cuadro puede durar
 * más que el gesto. */
async function flick(page, medio, lado, y) {
  const cdp = await page.context().newCDPSession(page);
  const t0 = Date.now() / 1000;
  const manda = (type, k) =>
    cdp.send("Input.dispatchMouseEvent", {
      type,
      x: medio + lado * (2 * k - 1),
      y,
      button: "left",
      buttons: type === "mouseReleased" ? 0 : 1,
      clickCount: 1,
      timestamp: t0 + 0.09 * k,
    });
  await Promise.all([
    manda("mousePressed", 0),
    ...[0.2, 0.4, 0.6, 0.8, 1].map((k) => manda("mouseMoved", k)),
    manda("mouseReleased", 1),
  ]);
  await cdp.detach();
}

/** El cerillo: se raspa para los dos lados, un toque enseña y dos seguidos lo
 * prenden. Es el mismo en todas las lijas. */
async function conDedo(page) {
  const suya = await page.locator("#jugar").boundingBox();
  const [medio, y] = [suya.x + suya.width / 2, suya.y + suya.height * 0.7];
  const cierra = async () => {
    await enPantalla(page, "vecino");
    await atras(page);
    await enPantalla(page, "inicio");
    await enfocado(page, "jugar");
    await cuadros(page, 3);
  };
  // Un jaloncito calienta, no prende.
  await page.mouse.move(medio + 90, y);
  await page.mouse.down();
  await page.mouse.move(medio + 60, y, { steps: 3 });
  await page.waitForFunction(() => window.__trompo.cerillo.roce().calor > 0);
  await page.mouse.up();
  await cuadros(page, 10);
  assert.equal(await pantalla(page), "inicio");
  // De ida y vuelta, sin soltar, prende: para cualquier lado cuenta.
  for (const hacia of [-1, 1]) {
    await page.mouse.move(medio - hacia * 120, y);
    await page.mouse.down();
    for (let i = 1; (await pantalla(page)) === "inicio"; i++) {
      assert.ok(i < 40, "nunca prendió");
      await page.mouse.move(medio + (i % 2 ? hacia : -hacia) * 120, y);
      await cuadros(page, 2);
    }
    await page.mouse.up();
    await cierra();
  }
  // Uno cortito y decidido, a la primera: la cabeza acaba sola al soltar.
  for (const hacia of [-1, 1]) {
    await flick(page, medio, hacia * suya.width * 0.35, y);
    await cierra();
  }
  // Un toque no juega.
  await page.mouse.click(medio, y);
  await cuadros(page, 20);
  assert.equal(await pantalla(page), "inicio", "un toque solo enseña");
  // Dos seguidos, sí. Se mandan juntos: entre dos vueltas a la página, sin GPU,
  // se iban más de 3 s y el segundo volvía a ser el primero.
  await page.mouse.click(medio, y, { clickCount: 2 });
  await enPantalla(page, "vecino");
  // Y en la que sigue, lo mismo.
  const va = await page.locator("#va").boundingBox();
  const centro = va.x + va.width / 2;
  await flick(page, centro, -va.width * 0.35, va.y + va.height * 0.7);
  await enFase(page, "lanza");
  await page.click("#salir");
  await page.click("#me-rajo");
  await page.getByRole("button", { name: "Sí, me rajo" }).click();
  await enPantalla(page, "inicio");
  assert.equal((await juego(page)).partida, null);
}

/** Sin ver y sin dedo: todo tiene nombre y se alcanza. */
async function teclado(page) {
  await page.focus("#jugar");
  assert.match(
    await page.evaluate(() => document.activeElement.ariaLabel),
    /^Jugar: Chícharo\. Te toca Chícharo$/,
  );
  await alVecino(page);
  await enfocado(page, "vecino-titulo");
  await page.keyboard.press("Escape");
  await enPantalla(page, "inicio");
  await page.focus("#a-rapida");
  await page.keyboard.press("Enter");
  await enfocado(page, "rapida-titulo");
  const donde = page.getByRole("group", { name: "Dónde" });
  await donde.getByRole("radio", { checked: true }).focus();
  await page.keyboard.press("ArrowRight");
  assert.ok(
    await donde.getByRole("radio", { name: "Carpintería" }).isChecked(),
  );
  await page.keyboard.press("ArrowLeft");
  await foto(page, "menu-foco");
  await page.keyboard.press("Escape");
  await enfocado(page, "a-rapida");
}

/** Lo que no existe no se anuncia, y lo que se apaga así se queda. */
async function vibra(page) {
  const suyo = boton(page, "Vibración");
  if (!(await page.evaluate(() => "vibrate" in navigator)))
    return assert.equal(await suyo.count(), 0);
  const antes = await suyo.getAttribute("aria-pressed");
  assert.equal(antes, "true");
  await suyo.click();
  await page.reload();
  await enFase(page, "arma");
  assert.equal(await suyo.getAttribute("aria-pressed"), "false");
  await suyo.click();
}

/** A media partida, salir se confirma y, mientras, todo espera. */
async function seVa(page) {
  await juegaRapida(page, { donde: "patio" });
  for (const cierra of [
    () => atras(page),
    () => boton(page, "Seguir").click(),
  ]) {
    await atras(page);
    await pregunta(page).waitFor();
    assert.ok(!(await page.isVisible("#me-rajo")), "en la rápida no hay qué");
    const t = await page.evaluate(() => window.__trompo.r.mundo.t);
    await cuadros(page, 5);
    assert.equal(await page.evaluate(() => window.__trompo.r.mundo.t), t);
    await cierra();
    await pregunta(page).waitFor({ state: "hidden" });
    assert.notEqual(await fase(page), "arma");
  }
  await atras(page);
  await pregunta(page).waitFor();
  await boton(page, "Salir").click();
  await enPantalla(page, "inicio");
  await hondo(page, 0);
  // «Adelante» no revive la partida que dejaste.
  await page.evaluate(() => history.forward());
  await hondo(page, 0);
  assert.equal(await pantalla(page), "inicio");
}

async function otraVez(page) {
  await juegaRapida(page);
  const antes = await mesa(page);
  await decide(page, true);
  await enfocado(page, "otra-vez");
  await cabe(page, "fin");
  await foto(page, "menu-fin");
  // Tocar la mesa ya no saca: hay que escoger.
  await page.mouse.click(195, 300);
  assert.equal(await fase(page), "fin");
  await boton(page, "Otra vez").click();
  await enFase(page, "lanza");
  assert.deepEqual(await mesa(page), antes, "los mismos trompos");
  assert.equal(await page.textContent("#marcador"), "0 – 0");
  // Acabada, no hay nada que confirmar: ni con «Salir» ni con atrás.
  await decide(page, true);
  await sale(page);
  await juegaRapida(page);
  await decide(page, true);
  await atras(page);
  await enPantalla(page, "inicio");
  await hondo(page, 0);
}

/** Recargar a media partida: la de la campaña espera; la rápida, no. */
async function recarga(page) {
  await aLaRapida(page, { nivel: "novato" });
  await raspa(page, "juega-rapida");
  await enFase(page, "lanza");
  await page.reload();
  await enPantalla(page, "inicio");
  await hondo(page, 0);
  const { rapida, partida } = await juego(page);
  assert.deepEqual([rapida.nivel, partida], ["novato", null]);
  await juega(page);
  await page.reload();
  await enPantalla(page, "inicio");
  await page.waitForFunction(() =>
    document
      .getElementById("inicio-dice")
      .textContent.includes("Chícharo te espera"),
  );
  // De un raspón se sigue, sin pasar por el vecino.
  await raspa(page, "jugar");
  await enFase(page, "lanza");
}

export default async function menu(sitio) {
  const { page, cierra } = await entra(sitio, 390, 844);
  await regresa(page);
  await conDedo(page);
  await teclado(page);
  await vibra(page);
  await seVa(page);
  await otraVez(page);
  await recarga(page);
  await cierra();
}
