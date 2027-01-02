// El taller (ADR 0042): las piezas que tienes y las que faltan, probarse una sin
// ponérsela, compararlas, ponerla, quitarla, el nombre, la mano y «Échalo», con dedo y
// con teclado. Las reglas, en test/taller.test.js; la pintura, en pintura.js.
import assert from "node:assert/strict";
import {
  alVecino,
  atras,
  boton,
  cabe,
  conFotos,
  cuadros,
  enFase,
  enPantalla,
  enfocado,
  entra,
  foto,
  juego,
  pagina,
  ponle,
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
const dice = (page, que) => page.textContent(`#taller .${que}`);
const armado = (page) => page.evaluate(() => window.__trompo.r.lados[0].armado);
const carta = (id) => `#taller [data-pieza="${id}"]`;
const mirada = (page) =>
  page.getAttribute("#taller .carta[aria-pressed=true]", "data-pieza");
const cartas = (page) =>
  page.locator("#taller .carta").evaluateAll((l) => l.map((e) => e.ariaLabel));
const alTaller = async (page) => {
  await alVecino(page);
  await page.click("#al-taller");
  await enPantalla(page, "taller");
};
/** Cómo está volteado el trompo: inclinado y girado (rad). */
const volteado = (page) =>
  page.evaluate(() => window.__trompo.cerillera.volteado());

/** Quien empieza ve la suya y de quién son las demás, sin candados. */
async function soloLoTuyo(sitio) {
  const { page, cierra } = await pagina(sitio);
  await alTaller(page);
  assert.deepEqual(await cartas(page), [
    "panzón, de siempre, puesto",
    "alto, la da El Cuete",
    "ancho, la da Chícharo",
  ]);
  await conFotos(page);
  await cuadros(page, 3);
  await cabe(page, "con tres");
  await foto(page, "taller-tres");
  // La que falta se prueba y se compara, pero no se pone.
  await page.click(carta("falta-alto"));
  assert.match(await dice(page, "nota"), /Lo da El Cuete en La cuadra/);
  assert.match(await dice(page, "frase"), /golpes lo avientan menos/);
  assert.equal((await armado(page)).cuerpo, "alto");
  assert.ok(!(await page.isVisible("#taller .botones .principal")));
  await cabe(page, "la que falta");
  // Al salir regresa la suya.
  await atras(page);
  await enPantalla(page, "vecino");
  assert.equal((await armado(page)).cuerpo, "panzon");
  assert.equal((await puestas(page)).cuerpo, "inicial-cuerpo-panzon");
  await cierra();
}

/** Con veinte, la tira se recorre con el dedo y con el foco. */
async function recorre(page) {
  await alTaller(page);
  await conFotos(page);
  const [primera, ultima] = ["inicial-cuerpo-panzon", "g20"];
  const dentro = (id) =>
    page.locator(carta(id)).evaluate((e) => {
      const r = e.getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth;
    });
  // Abre con la puesta a la vista.
  await page.waitForFunction(() => {
    const r = document
      .querySelector("#taller .carta.puesta")
      .getBoundingClientRect();
    return r.left >= 0 && r.right <= innerWidth;
  });
  assert.ok(!(await dentro(ultima)));
  const tira = await page.locator("#taller .tira").boundingBox();
  await page.mouse.move(tira.x + 100, tira.y + 50);
  await page.mouse.wheel(4000, 0);
  await page.waitForFunction(() => {
    const t = document.querySelector("#taller .tira");
    return (
      t.scrollLeft > 0 && t.scrollLeft + t.clientWidth >= t.scrollWidth - 2
    );
  });
  await cuadros(page, 2);
  await foto(page, "taller-al-final");
  await page.locator(carta(primera)).focus();
  assert.ok(await dentro(primera), "el foco la asoma");
  assert.equal(await mirada(page), "inicial-cuerpo-alto", "recorrer no escoge");
}

/** Probarse una, arrepentirse y ponérsela. */
async function pone(page) {
  const antes = await puestas(page);
  await page.click(carta("g20"));
  assert.equal((await armado(page)).cuerpo, MODELOS.cuerpo[20 % 3]);
  assert.deepEqual(await puestas(page), antes, "probarse no es ponerse");
  assert.equal(await page.locator("#taller .cuerda .nueva").count(), 2);
  await cabe(page, "comparando");
  await foto(page, "taller-compara");
  await boton(page, "Como estaba").click();
  assert.equal((await armado(page)).cuerpo, "alto");
  // Con el teclado, igual.
  await page.locator(carta("g20")).focus();
  await page.keyboard.press("Enter");
  await boton(page, "Ponérselo").focus();
  await page.keyboard.press("Enter");
  await page.waitForSelector(`${carta("g20")}.puesta`);
  assert.equal((await puestas(page)).cuerpo, "g20");
  const pinta = await page.evaluate(() => window.__trompo.pinta);
  assert.deepEqual(
    [pinta.semilla, pinta.nombre],
    [VIEJA.semilla, VIEJA.nombre],
  );
  await page.reload();
  await enFase(page, "arma");
  await enPantalla(page, "taller");
  assert.equal(await mirada(page), "g20");
  await boton(page, "Quitárselo").click();
  assert.equal((await puestas(page)).cuerpo, "inicial-cuerpo-panzon");
  await ponle(page, "cuerpo", "g20");
  // La rota no se pone y dice cuándo se compone; la rajada, sí.
  await page.click(".parte-punta");
  await page.click(carta("g30"));
  assert.equal(await dice(page, "nota"), "Está rota: se compone cuando ganes.");
  assert.ok(!(await page.isVisible("#taller .botones .principal")));
  await conFotos(page);
  await foto(page, "taller-rota");
  await ponle(page, "cabeza", "g40");
  assert.equal(await dice(page, "nota"), "Se compone cuando ganes.");
  assert.match(await dice(page, "frase"), /puro adorno/);
}

/** El trompo se voltea a enseñar cada parte, con el dedo, y se echa. */
async function trompo(page) {
  await page.click(".parte-cabeza");
  await cuadros(page, 3);
  assert.ok((await volteado(page))[0] > 0.3, "la cabeza, de cara");
  await page.click(".parte-punta");
  await cuadros(page, 3);
  const [inclina, gira] = await volteado(page);
  assert.ok(inclina < -0.3, "la punta, por abajo");
  const { x, y, width, height } = await page
    .locator("#taller .estrado")
    .boundingBox();
  const [cx, cy] = [x + width / 2, y + height / 2];
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 60, cy, { steps: 4 });
  await page.mouse.up();
  assert.ok((await volteado(page))[1] > gira + 0.3, "el dedo lo voltea");
}

/** Su nombre y su mano. */
async function esTuyo(page) {
  // Queda guardado en el instante en que se confirma: recargar enseguida no lo pierde.
  await page.click("#nombrar");
  const guardado = await page.evaluate(() => {
    document.getElementById("nombre").value = "Canica";
    document.querySelector("#bautizo button").click();
    return JSON.parse(localStorage.getItem("trompo.juego")).trompos[0].nombre;
  });
  assert.equal(guardado, "Canica");
  await page.click("#nombrar");
  await page.getByLabel("¿Cómo se llama tu trompo?").fill("El Ñandú");
  await boton(page, "Rotularlo").click();
  await page.waitForFunction(
    () => document.getElementById("taller-titulo").textContent === "El Ñandú",
  );
  const [antes] = (await juego(page)).trompos;
  assert.equal(antes.nombre, "El Ñandú");
  await page.click("#mano");
  const [ya] = (await juego(page)).trompos;
  assert.notEqual(ya.mano, antes.mano);
  await boton(page, `Cuerda ${ya.mano}: cámbiala de mano`).waitFor();
  // Dejar el nombre vacío es quedarse con el de su pinta.
  await page.click("#nombrar");
  await page.getByLabel("¿Cómo se llama tu trompo?").fill("");
  await boton(page, "Rotularlo").click();
  await page.waitForFunction(
    (n) => document.getElementById("taller-titulo").textContent === n,
    ya.pinta.nombre,
  );
  await atras(page);
  await enPantalla(page, "vecino");
  await enfocado(page, "al-taller");
}

/** Con una a medias nada se mueve, y dice por qué. */
async function aMedias(page) {
  await raspa(page, "va");
  await enFase(page, "lanza");
  const antes = await juego(page);
  await page.click("#salir");
  await page.click("#al-rato");
  await enPantalla(page, "inicio");
  await page.click("#a-tesoros");
  await page.waitForFunction(() => window.__trompo.caja.quieta());
  await page.locator("#lugares button").first().focus();
  await page.keyboard.press("Enter");
  await enfocado(page, "rotulo");
  await boton(page, "Al taller").click();
  await enPantalla(page, "tesoros");
  assert.match(await page.textContent("#pista"), /Primero acaba con/);
  assert.deepEqual(await juego(page), antes);
}

/** «Échalo»: con movimiento, anda con su física y luego se para solo. */
async function echalo(sitio) {
  const { page, cierra } = await pagina(sitio, {
    reducedMotion: "no-preference",
  });
  await alTaller(page);
  const va = () => page.evaluate(() => window.__trompo.taller.prueba());
  assert.ok(!(await va()));
  await page.click("#echalo");
  assert.ok(await va());
  await page.waitForFunction(() => !window.__trompo.taller.prueba());
  await cierra();
}

export default async function coleccionEnElTaller(sitio) {
  await soloLoTuyo(sitio);
  const { page, cierra } = await entra(sitio, 360, 640, {
    guardado: { "trompo.coleccion": COLECCION },
  });
  await recorre(page);
  await pone(page);
  await trompo(page);
  await esTuyo(page);
  await aMedias(page);
  await cierra();
  await echalo(sitio);
}
