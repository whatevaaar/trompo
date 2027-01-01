// El taller con lo ganado (ADR 0032 y 0041): solo está lo que tienes, se recorre, se
// pone, se pinta y se nombra, con dedo y con teclado. Las reglas, en
// test/pantallas.test.js y campana.test.js.
import assert from "node:assert/strict";
import {
  alVecino,
  boton,
  cabe,
  cuadros,
  enFase,
  enPantalla,
  enfocado,
  entra,
  foto,
  juego,
  pagina,
  raspa,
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
// Veinte cuerpos, una punta rota y una cabeza rajada.
const MUCHAS = [
  ...Array.from({ length: 20 }, (_, i) => g(i + 1, "cuerpo", i === 1 ? 3 : 0)),
  g(30, "punta", 3),
  g(31, "punta"),
  g(40, "cabeza", 2),
];
const COLECCION = {
  v: 1,
  sigue: 90,
  ganadas: MUCHAS,
  puestas: {
    punta: "inicial-punta-clavo",
    cuerpo: "inicial-cuerpo-alto",
    cabeza: "inicial-cabeza-domo",
  },
  reta: null,
  espera: [],
  regalaron: [],
};
const puestas = async (page) => (await juego(page)).trompos[0].puestas;
const dice = (page) => page.textContent("#taller-dice");
const marco = (page, clave) =>
  page.evaluate((c) => window.__trompo.cerillera.marco(c), clave);
const ganadas = (page) =>
  page.evaluate(() => window.__trompo.cerillera.hilera.ganadas());
/** Ya está a la vista, con su botón encima. */
const seVe = (page, id) => page.waitForSelector(`#${id}:not(.oculto)`);
const alTaller = async (page) => {
  await alVecino(page);
  await page.click("#al-taller");
  await enPantalla(page, "taller");
};

/** Quien empieza ve tres piezas y lo demás vacío. */
async function soloLoTuyo(sitio) {
  const { page, cierra } = await pagina(sitio);
  await alTaller(page);
  assert.deepEqual(
    await page.locator("#taller input").evaluateAll((l) => l.map((e) => e.id)),
    ["cabeza-plana", "cuerpo-panzon", "punta-bola"],
  );
  await cuadros(page, 3);
  await cabe(page, "con tres");
  await foto(page, "taller-tres");
  await cierra();
}

/** Veinte en la hilera: se recorre con el dedo y solo existe lo que se ve. */
async function recorre(page) {
  await alTaller(page);
  await page.waitForFunction(
    () => window.__trompo.cerillera.hilera.ganadas().pintadas,
  );
  for (const [width, height] of [
    [360, 560],
    [640, 360],
    [360, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await cuadros(page, 3);
    await cabe(page, `con veinte ${width}x${height}`);
  }
  const armadas = (await ganadas(page)).vivas;
  assert.ok(
    armadas.every((n) => n < 6),
    `${armadas} armadas`,
  );
  await seVe(page, "cuerpo-g1");
  const antes = await puestas(page);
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
  await foto(page, "taller-al-final");
  assert.ok((await ganadas(page)).vivas.every((n) => n < 6));
  // Arrastrar no escoge ninguna, ni cierra la caja.
  assert.deepEqual(await puestas(page), antes);
  assert.ok(await page.isVisible("#taller"));
}

/** Se pone: se guarda, es lo que gira, y el trompo se sigue viendo como el tuyo. */
async function pone(page) {
  await page.click("#cuerpo-g20");
  assert.equal((await puestas(page)).cuerpo, "g20");
  const { pinta, armado } = await page.evaluate(() => ({
    pinta: window.__trompo.pinta,
    armado: window.__trompo.r.lados[0].armado,
  }));
  assert.equal(armado.cuerpo, MODELOS.cuerpo[20 % 3]);
  assert.deepEqual(
    [pinta.semilla, pinta.nombre, pinta.de],
    [VIEJA.semilla, VIEJA.nombre, undefined],
  );
  // Con las flechas se pasa a la de junto, y la hilera corre con el foco.
  await page.locator("#cuerpo-g20").focus();
  await page.keyboard.press("ArrowRight");
  await enfocado(page, "cuerpo-panzon");
  await seVe(page, "cuerpo-panzon");
  await page.keyboard.press("ArrowLeft");
  await enfocado(page, "cuerpo-g20");
  await seVe(page, "cuerpo-g20");
  // Al volver a entrar, lo puesto está a la vista.
  await page.reload();
  await enFase(page, "arma");
  await enPantalla(page, "taller");
  await seVe(page, "cuerpo-g20");
  assert.ok(await page.isChecked("#cuerpo-g20"));
  // La rota no se pone, y dice cuándo se compone; la rajada sí.
  await page.locator("#punta-g30").focus();
  await page.keyboard.press("Enter");
  assert.equal(await dice(page), "Está rota: se compone cuando ganes");
  await cuadros(page, 3);
  await foto(page, "taller-rota");
  await page.locator("#cabeza-g40").focus();
  await page.keyboard.press("Space");
  assert.equal((await puestas(page)).cabeza, "g40");
  assert.equal(await dice(page), "Se compone cuando ganes");
}

/** Su nombre, su mano y su pintura. */
async function esTuyo(page) {
  await page.click("#nombrar");
  await page.getByLabel("¿Cómo se llama tu trompo?").fill("El Ñandú");
  await boton(page, "Rotularlo").click();
  await boton(page, "El Ñandú: cámbiale el nombre").waitFor();
  const [antes] = (await juego(page)).trompos;
  assert.equal(antes.nombre, "El Ñandú");
  await page.click("#mano");
  await boton(page, "Otra pinta").click();
  const [ya] = (await juego(page)).trompos;
  assert.notEqual(ya.mano, antes.mano);
  assert.notDeepEqual(ya.pinta, antes.pinta);
  // Dejar el nombre vacío es quedarse con el de su pinta.
  await page.click("#nombrar");
  await page.getByLabel("¿Cómo se llama tu trompo?").fill("");
  await boton(page, "Rotularlo").click();
  await boton(page, `${ya.pinta.nombre}: cámbiale el nombre`).waitFor();
}

/** La caja se cierra jalando la funda de regreso, bajando el dedo o tocando afuera; un
 * jaloncito no. */
async function dedo(page) {
  const jala = async (x0, y0, x1, y1) => {
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    await page.mouse.move(x1, y1, { steps: 6 });
    await cuadros(page, 6);
    await page.mouse.up();
  };
  const abre = async () => {
    await page.click("#al-taller");
    await enPantalla(page, "taller");
    await cuadros(page, 3);
  };
  const m = await marco(page, "nombrar");
  const [x, y] = [m.x + m.w / 2, m.y + m.h / 2];
  await jala(x, y, x - 12, y);
  assert.ok(await page.isVisible("#taller"), "un jaloncito no la cierra");
  await jala(x, y, x - 200, y);
  await enPantalla(page, "vecino");
  await abre();
  await jala(x, y, x, y + 70);
  await enPantalla(page, "vecino");
  await abre();
  await page.mouse.click(180, 24);
  await enPantalla(page, "vecino");
}

/** Con una a medias nada se mueve, y dice por qué. */
async function aMedias(page) {
  await raspa(page, "va");
  await enFase(page, "lanza");
  const antes = await juego(page);
  await page.click("#salir");
  await page.click("#al-rato");
  await enPantalla(page, "inicio");
  assert.match(await page.textContent("#inicio-dice"), /te espera/);
  assert.deepEqual(await juego(page), antes);
}

export default async function coleccionEnElTaller(sitio) {
  await soloLoTuyo(sitio);
  const { page, cierra } = await entra(sitio, 360, 640, {
    guardado: { "trompo.coleccion": COLECCION },
  });
  await recorre(page);
  await pone(page);
  await esTuyo(page);
  await dedo(page);
  await aMedias(page);
  await cierra();
}
