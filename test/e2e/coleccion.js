// Lo ganado en «Tu trompo» (ADR 0032): se ve, se recorre, se pone y se repara, con
// dedo y con teclado. Las reglas, en test/coleccion.test.js y armario.test.js.
import assert from "node:assert/strict";
import {
  abre,
  boton,
  cabe,
  cuadros,
  enFase,
  entra,
  lista,
  VIEJA,
} from "./comunes.js";

const VECINOS = ["clavo", "chicharo", "paloma", "cuete"];
const MODELOS = {
  punta: ["clavo", "bola", "chata"],
  cuerpo: ["panzon", "alto", "ancho"],
  cabeza: ["domo", "plana", "corona"],
};
const g = (n, lugar, estado = 0) => ({
  id: `g${n}`,
  lugar,
  modelo: MODELOS[lugar][n % 3],
  estado,
  origen: { vecino: VECINOS[n % 4], semilla: n * 7919 + 13 },
  inicial: false,
});
const INICIALES = {
  punta: "inicial-punta-clavo",
  cuerpo: "inicial-cuerpo-alto",
  cabeza: "inicial-cabeza-domo",
};
const coleccion = (ganadas) => ({
  v: 1,
  sigue: 90,
  ganadas,
  puestas: INICIALES,
  reta: null,
  espera: [],
  regalaron: [],
});
// Veinte cuerpos, una punta rota sin con qué pagarla y una cabeza rajada.
const MUCHAS = [
  ...Array.from({ length: 20 }, (_, i) => g(i + 1, "cuerpo", i === 1 ? 3 : 0)),
  g(30, "punta", 3),
  g(31, "punta"),
  g(40, "cabeza", 2),
  g(41, "cabeza"),
  g(42, "cabeza", 1),
  g(43, "cabeza"),
];

const guardada = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("trompo.coleccion")));
const ids = ({ ganadas }) => ganadas.map((e) => e.id);
const dice = (page) => page.textContent("#taller-dice");
const marco = (page, clave) =>
  page.evaluate((c) => window.__trompo.cerillera.marco(c), clave);
const vivas = (page) =>
  page.evaluate(() => window.__trompo.cerillera.hilera.ganadas().vivas);
const enfocado = (page, id) =>
  page.waitForFunction((id) => document.activeElement.id === id, id);
/** Ya está a la vista, con su botón encima. */
const seVe = (page, id) => page.waitForSelector(`#${id}:not(.oculto)`);
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/coleccion-${que}.png` });
/** Cabe también con la barra del navegador y acostado. Acaba en el de siempre. */
async function enCadaTamano(page, que) {
  for (const [width, height] of [
    [360, 560],
    [640, 360],
    [360, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await cuadros(page, 3);
    await cabe(page, `${que} ${width}x${height}`);
    await foto(page, `${que.replace(" ", "-")}-${width}x${height}`);
  }
}
/** Abre el juego otra vez con eso guardado. */
async function con(page, c) {
  await page.evaluate(
    (c) => localStorage.setItem("trompo.coleccion", JSON.stringify(c)),
    c,
  );
  await page.reload();
  await enFase(page, "arma");
}

/** Sin ganadas, lo de siempre: y lo que traía en la ficha ya es de la colección. */
async function estrena(page) {
  const { ganadas, puestas } = await guardada(page);
  assert.deepEqual([ganadas, puestas], [[], INICIALES]);
  const ficha = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("trompo.mio")),
  );
  const { mano, rival } = VIEJA.elige;
  assert.deepEqual(ficha, {
    ...VIEJA,
    elige: { mano, rival, lugar: "patio", va: "mentis" },
  });
  await abre(page, "taller");
  assert.equal(await page.locator("#taller input").count(), 9);
  assert.equal(await page.locator("#taller [data-corre=ganada]").count(), 0);
  assert.ok(!(await page.isVisible("#reparar")));
  for (const l of Object.keys(INICIALES))
    assert.equal(await marco(page, `hilera:${l}`), null, "no se recorre");
  await page.keyboard.press("Escape");
}

/** Veinte en la hilera: se recorre con el dedo y solo existe lo que se ve. */
async function recorre(page) {
  await abre(page, "taller");
  await cuadros(page, 3);
  await cabe(page, "con veinte");
  const armadas = await vivas(page);
  assert.ok(
    armadas.every((n) => n < 6),
    `${armadas} armadas`,
  );
  await seVe(page, "cuerpo-g1");
  const ultima = page.locator("#cuerpo-g20");
  assert.match(await ultima.getAttribute("class"), /oculto/);
  const m = await marco(page, "hilera:cuerpo");
  const y = m.y + m.h / 2;
  for (let i = 0; /oculto/.test(await ultima.getAttribute("class")); i++) {
    assert.ok(i < 30, "nunca llegó a la última");
    await page.mouse.move(m.x + m.w * 0.85, y);
    await page.mouse.down();
    await page.mouse.move(m.x + m.w * 0.1, y, { steps: 3 });
    await page.mouse.up();
    await cuadros(page, 2);
  }
  await cabe(page, "al final de la hilera");
  await foto(page, "al-final");
  assert.ok((await vivas(page)).every((n) => n < 6));
  // Arrastrar no escoge ninguna, ni cierra la caja.
  assert.deepEqual((await guardada(page)).puestas, INICIALES);
  assert.ok(await page.isVisible("#taller"));
}

/** Se pone: se guarda, es lo que gira y el nombre sigue siendo el tuyo. */
async function pone(page) {
  await page.click("#cuerpo-g20");
  assert.equal((await guardada(page)).puestas.cuerpo, "g20");
  const { pinta, armado } = await page.evaluate(() => ({
    pinta: window.__trompo.pinta,
    armado: window.__trompo.r.lados[0].armado,
  }));
  assert.equal(armado.cuerpo, MODELOS.cuerpo[20 % 3]);
  assert.equal(pinta.semilla, VIEJA.semilla);
  assert.equal(pinta.nombre, VIEJA.nombre);
  assert.equal(pinta.de.cuerpo.semilla, 20 * 7919 + 13);
  assert.equal(pinta.colores.base, pinta.de.cuerpo.colores.base);
  // Con las flechas se pasa a la de junto, y la hilera corre con el foco.
  await page.locator("#cuerpo-g20").focus();
  await page.keyboard.press("ArrowRight");
  await enfocado(page, "cuerpo-panzon");
  await seVe(page, "cuerpo-panzon");
  await page.keyboard.press("ArrowLeft");
  await enfocado(page, "cuerpo-g20");
  await seVe(page, "cuerpo-g20");
  assert.equal((await guardada(page)).puestas.cuerpo, "g20");
  // Al volver a entrar, lo puesto está a la vista.
  await page.reload();
  await enFase(page, "arma");
  await lista(page, "taller");
  await seVe(page, "cuerpo-g20");
  assert.ok(await page.isChecked("#cuerpo-g20"));
}

/** La rota no se pone, y si no alcanza, lo dice y no pasa nada. */
async function noAlcanza(page) {
  const antes = await guardada(page);
  await page.locator("#punta-g30").focus();
  await page.keyboard.press("Enter");
  await seVe(page, "punta-g30");
  assert.equal(await dice(page), "Te faltan 2 puntas repetidas");
  const suyo = page.getByRole("button", { name: /^Reparar: punta rota/ });
  assert.equal(await suyo.getAttribute("aria-disabled"), "true");
  await enCadaTamano(page, "sin alcanzar");
  await foto(page, "no-alcanza");
  await page.press("#reparar", "Enter");
  assert.ok(!(await page.isVisible("#paga")));
  assert.deepEqual(await guardada(page), antes);
}

/** Se escoge con cuáles, se confirma una vez y queda sana. */
async function repara(page) {
  const antes = await guardada(page);
  await page.locator("#cabeza-g40").focus();
  await page.keyboard.press("Space");
  await seVe(page, "cabeza-g40");
  assert.equal((await guardada(page)).puestas.cabeza, "g40", "rajada se pone");
  await page.click("#reparar");
  await lista(page, "paga");
  assert.equal(await page.locator("#pagos input").count(), 3);
  await enCadaTamano(page, "al pagar");
  // Sin escoger, pagar no hace nada. Atrás regresa al cajón, sin gastar.
  await page.press("#pagar", "Enter");
  await page.click("#paga-g41");
  await page.evaluate(() => history.back());
  await lista(page, "taller");
  await enfocado(page, "cabeza-g40");
  assert.deepEqual(ids(await guardada(page)), ids(antes));
  await page.click("#reparar");
  await lista(page, "paga");
  for (const id of ["g41", "g42"]) {
    assert.ok(!(await page.isChecked(`#paga-${id}`)));
    await page.click(`#paga-${id}`);
  }
  await foto(page, "pagar");
  await boton(page, "Pagar: llevas 2 de 2").click();
  await lista(page, "taller");
  await enfocado(page, "cabeza-g40");
  assert.equal(await dice(page), "¡Quedó como nueva!");
  assert.ok(!(await page.isVisible("#reparar")));
  const ya = await guardada(page);
  const quedan = ids(antes).filter((id) => id !== "g41" && id !== "g42");
  assert.deepEqual(ids(ya), quedan);
  assert.equal(ya.ganadas.find((e) => e.id === "g40").estado, 0);
}

/** Lo que otra pestaña cambió no se pisa; lo de una versión futura, tampoco. */
async function otraPestana(page) {
  const c = await guardada(page);
  await page.evaluate(
    (c) => localStorage.setItem("trompo.coleccion", JSON.stringify(c)),
    { ...c, sigue: 99, ganadas: [...c.ganadas, g(98, "punta")] },
  );
  await page.locator("#punta-g31").focus();
  await page.keyboard.press("Space");
  const ya = await guardada(page);
  assert.equal(ya.puestas.punta, "g31");
  assert.ok(ids(ya).includes("g98"));
  await page.waitForSelector("#punta-g98", { state: "attached" });
  const futura = { v: 2, algo: "nuevo" };
  await con(page, futura);
  await lista(page, "taller");
  await page.click("#punta-chata");
  await page.click("#cabeza-corona");
  assert.ok(await page.isChecked("#punta-chata"));
  assert.deepEqual(await guardada(page), futura);
}

export default async function coleccionEnElCajon(sitio) {
  const { page, cierra } = await entra(sitio, 360, 640);
  await estrena(page);
  await con(page, coleccion(MUCHAS));
  await recorre(page);
  await pone(page);
  await noAlcanza(page);
  await repara(page);
  await otraPestana(page);
  await cierra();
}
