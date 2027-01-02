// La cuadra de principio a fin (ADR 0041 y 0048): la primera vez, el trompo que
// te dan para apostar, perderlo y ganar el de Don Clavo, el daño, las juntas, seguir una
// a medias y volver por lo que falta. Las reglas, en test/campana.test.js; aquí, lo que se ve.
import assert from "node:assert/strict";
import {
  alVecino,
  atras,
  cabe,
  conFotos,
  decide,
  enFase,
  enPantalla,
  enfocado,
  foto,
  juego,
  pagina,
  ponle,
  raspa,
} from "./comunes.js";

const texto = (page, id) => page.textContent(`#${id}`);
/** Lo que está en juego o lo que llegó, como se lee. */
const cosas = (page, id) =>
  page.locator(`#${id} li`).evaluateAll((l) => l.map((e) => e.textContent));
const como = (page) =>
  page
    .locator("#camino button")
    .evaluateAll((b) => b.map((e) => e.className.replace(/^paso /, "")));
const alCamino = async (page) => {
  await page.click("#otra-vez");
  await enPantalla(page, "cuadra");
};
const entrale = async (page) => {
  await raspa(page, "va");
  await enFase(page, "lanza");
};
const siguiente = async (page) => {
  await raspa(page, "vamos");
  await enPantalla(page, "vecino");
};

/** Si quien gane se queda con los dos. */
const seApuesta = (page) =>
  page.locator("#vecino").evaluate((e) => e.classList.contains("apuesta"));
const enSuRuedo = (page, modelo) =>
  page.waitForFunction((m) => window.__trompo.pinta.modelo === m, modelo);
/** Solo el trompo y la cajita; al ganar, lo demás. */
async function primeraVez(page) {
  for (const id of ["a-tesoros", "a-rapida", "a-cuadra"])
    assert.ok(!(await page.isVisible(`#${id}`)), `${id} todavía no`);
  await conFotos(page);
  await cabe(page, "la primera vez");
  await foto(page, "cuadra-primera");
  await alVecino(page);
  assert.match(await texto(page, "globo"), /sangre del Zurdo/);
  assert.ok(!(await page.isVisible("#regla")), "nada que explicar");
  const mio = (await juego(page)).trompos[0].pinta.nombre;
  assert.deepEqual(await cosas(page, "en-juego"), [mio, "El Grillo"]);
  assert.ok(!(await seApuesta(page)), "con El Renegado no se apuesta");
  await conFotos(page);
  await foto(page, "cuadra-chicharo");
  await entrale(page);
  // Perder no quita nada, y se reintenta de un toque.
  await decide(page, false);
  assert.equal(await texto(page, "fin-titulo"), "Ganó Chícharo");
  await cabe(page, "pierdes sin apuesta");
  await page.click("#otra-vez");
  await enFase(page, "lanza");
  await decide(page, true);
  await enfocado(page, "fin-titulo");
  assert.equal(await texto(page, "fin-titulo"), "¡Le ganaste a Chícharo!");
  assert.deepEqual(await cosas(page, "cosas"), ["Su cuerpo ancho"]);
  await conFotos(page);
  await cabe(page, "ganas");
  await foto(page, "cuadra-ganas");
  // Te da su trompo, y con ése te vas.
  assert.ok(!(await page.isVisible("#ponselo")), "primero, el trompo");
  await page.click("#otra-vez");
  await estrena(page, "El Grillo", "cuadra-grillo");
  await page.click("#estreno-juega");
  await enPantalla(page, "inicio");
  for (const id of ["a-tesoros", "a-rapida", "a-cuadra"])
    assert.ok(await page.isVisible(`#${id}`), `${id} ya está`);
  await enSuRuedo(page, "grillo");
}

/** El que te llevas de un vecino, girando en grande. */
async function estrena(page, nombre, como) {
  await enPantalla(page, "estreno");
  assert.equal(await texto(page, "estreno-titulo"), nombre);
  assert.equal(await texto(page, "estreno-nombre"), "¡Es tuyo!");
  await conFotos(page);
  await cabe(page, nombre);
  await foto(page, como);
}

/** Repite ése, por gusto: entra, se acaba y de regreso al camino todo sigue igual. */
async function repite(page, n, quien) {
  const antes = await juego(page);
  await page.click(`#camino [data-n='${n}']`);
  assert.match(await texto(page, "cuadra-dice"), quien);
  assert.equal(await page.getAttribute("#vamos", "aria-disabled"), "false");
  await siguiente(page);
  assert.deepEqual(await cosas(page, "en-juego"), []);
  assert.match(await texto(page, "regla"), /va por gusto/);
  await conFotos(page);
  await cabe(page, "por gusto");
  await foto(page, `cuadra-repite-${n}`);
  await entrale(page);
  await decide(page, n !== 1, { cuerpo: 2 });
  await page.click("#otra-vez");
  await enFase(page, "lanza");
  await decide(page, true);
  await page.click("#a-inicio");
  await enPantalla(page, "cuadra");
  assert.deepEqual(await juego(page), antes, "no se guarda nada");
}

/** La apuesta: se ve antes, se pierde y no regresa. */
async function apuesta(page) {
  await page.click("#a-cuadra");
  await enPantalla(page, "cuadra");
  assert.deepEqual(await como(page), [
    "ya",
    "va trae",
    ...Array.from({ length: 7 }, () => "falta"),
  ]);
  // Tocar otro dice quién es, y no deja ir.
  await page.click("#camino [data-n='9']");
  assert.match(await texto(page, "cuadra-dice"), /Más adelante: La Seño/);
  await raspa(page, "vamos");
  assert.equal(
    await page.getAttribute("#vamos", "aria-disabled"),
    "true",
    "todavía no se juega",
  );
  await repite(page, 1, /Ya le ganaste a Chícharo/);
  assert.equal(
    await page.getAttribute("#camino [aria-pressed=true]", "data-n"),
    "2",
    "de regreso, en el que toca",
  );
  await page.click("#camino [data-n='2']");
  await conFotos(page);
  await cabe(page, "el camino");
  await foto(page, "cuadra-camino");
  await siguiente(page);
  assert.deepEqual(await cosas(page, "en-juego"), ["El Grillo", "El Yunque"]);
  assert.ok(await seApuesta(page));
  assert.ok(!(await page.isVisible("#al-taller")), "El Grillo no se desarma");
  await conFotos(page);
  await cabe(page, "el vecino");
  await foto(page, "cuadra-vecino");
  await entrale(page);
  // Salirse a media apuesta dice cuál se pierde.
  await page.click("#salir");
  await page.click("#me-rajo");
  assert.match(await texto(page, "salida-texto"), /se queda con El Grillo/);
  await page.keyboard.press("Escape");
  await decide(page, false, { cuerpo: 2 });
  assert.equal(
    await texto(page, "fin-titulo"),
    "Don Clavo se quedó con El Grillo",
  );
  await conFotos(page);
  await cabe(page, "pierdes la apuesta");
  await foto(page, "cuadra-pierdes");
  const { trompos, caja } = await juego(page);
  assert.deepEqual(
    [trompos.map((t) => t.id), caja.filter(Boolean)],
    [["t1"], ["t1"]],
    "ya no es tuyo",
  );
  // De regreso con él, con el único que te queda y sin nada que apostar.
  await page.click("#otra-vez");
  await enPantalla(page, "vecino");
  assert.deepEqual(await cosas(page, "en-juego"), [
    trompos[0].pinta.nombre,
    "El Yunque",
  ]);
  assert.ok(!(await seApuesta(page)));
  await entrale(page);
  await decide(page, true);
  assert.deepEqual(await cosas(page, "cosas"), ["Su punta chata"]);
  await alCamino(page);
  // Le ganaste, pero su trompo lo sigue trayendo.
  assert.deepEqual((await como(page)).slice(0, 3), ["ya", "ya trae", "va"]);
}

/** Con El Grillo de por medio, ganarle a Don Clavo es llevarse El Yunque. */
async function seLoLleva(sitio, guardado) {
  const { page, cierra } = await pagina(sitio, {
    guardado: { "trompo.juego": guardado },
  });
  await alVecino(page);
  assert.ok(await seApuesta(page));
  await entrale(page);
  await decide(page, true);
  await page.click("#otra-vez");
  await estrena(page, "El Yunque", "cuadra-yunque");
  await page.click("#estreno-caja");
  await enPantalla(page, "tesoros");
  await page.waitForFunction(() => window.__trompo.caja.quieta());
  await foto(page, "cuadra-caja");
  assert.equal((await juego(page)).trompos.length, 3);
  await cierra();
}

/** Cerrar a medias: sigue de donde iba, con su daño. Y salir dice que se guarda. */
async function aMedias(page) {
  // Con la punta puesta.
  const [, chata] = (await juego(page)).ganadas;
  await siguiente(page);
  await page.click("#al-taller");
  await enPantalla(page, "taller");
  await ponle(page, "punta", chata.id);
  await atras(page);
  await enPantalla(page, "vecino");
  await entrale(page);
  await page.evaluate(() => {
    const { p, r } = window.__trompo;
    p.piezas[0].punta = 1;
    r.motivo = "detenido";
    r.gana = 1;
  });
  await page.waitForFunction(
    () =>
      document.getElementById("marcador").textContent === "0 – 1" &&
      document.body.dataset.fase === "lanza",
  );
  await page.click("#salir");
  assert.match(
    await texto(page, "salida-texto"),
    /se queda guardada. Van 0 a 1/,
  );
  await foto(page, "cuadra-salir");
  await page.click("#al-rato");
  await enPantalla(page, "inicio");
  assert.equal(
    await texto(page, "inicio-dice"),
    "El Cuete te espera: van 0 a 1",
  );
  // Mientras, no se cambian piezas; y la rápida sí se puede.
  await page.reload();
  await enPantalla(page, "inicio");
  await page.click("#a-rapida");
  await enPantalla(page, "rapida");
  await atras(page);
  await enPantalla(page, "inicio");
  await raspa(page, "jugar");
  await enFase(page, "lanza");
  const { p } = await page.evaluate(() => window.__trompo);
  assert.deepEqual([p.marcador, p.piezas[0].punta], [[0, 1], 1]);
  await decide(page, true);
  // Recargar ahí mismo no la cobra otra vez.
  const antes = await juego(page);
  await page.reload();
  await enPantalla(page, "inicio");
  assert.deepEqual(await juego(page), antes);
  assert.equal(antes.campanas.cuadra.paso, 3);
}

/** De la hoja, directo a la mesa de pintura con la nueva a la mano. */
async function estrenaPintura(page, cual) {
  assert.deepEqual(await cosas(page, "cosas"), [`Pintura ${cual}`]);
  if (cual === "rosa") return;
  await page.click("#ponselo");
  await enPantalla(page, "pintura");
  assert.match(
    await page.textContent("#pintura .nota"),
    /Ya es tuya la turquesa/,
  );
  await page.click(`.opcion-pinta[data-id=${cual}]`);
  await page.getByRole("button", { name: "Así se queda" }).click();
  await enPantalla(page, "taller");
  assert.equal((await juego(page)).trompos[0].pinta.colores.base, cual);
  await foto(page, "cuadra-estrena-pintura");
  await page.keyboard.press("Escape");
  await enPantalla(page, "inicio");
  await page.click("#a-cuadra");
  await enPantalla(page, "cuadra");
}
/** Lo demás del camino. */
async function hastaElFinal(page) {
  await page.click("#a-cuadra");
  await enPantalla(page, "cuadra");
  for (let n = 4; n <= 9; n++) {
    await siguiente(page);
    const junta = n === 5 || n === 8;
    assert.equal(await page.isVisible("#regla"), junta);
    if (junta) {
      await conFotos(page);
      await cabe(page, "la junta");
      assert.ok(await page.isVisible("#estampa-1"));
      assert.ok(await page.isVisible("#estampa-2"));
      await foto(page, `cuadra-junta-${n}`);
    }
    await entrale(page);
    await decide(page, true);
    if (junta) await estrenaPintura(page, n === 5 ? "turquesa" : "rosa");
    if (n < 9 && n !== 5) await alCamino(page);
  }
  // Su trompo, en grande y aparte.
  await page.click("#otra-vez");
  await enPantalla(page, "estreno");
  assert.equal(await texto(page, "estreno-titulo"), "¡La cuadra es tuya!");
  assert.equal(await texto(page, "estreno-nombre"), "Ya tienes La Báscula");
  await page.waitForFunction(() => window.__trompo.pinta.modelo === "bascula");
  await conFotos(page);
  await cabe(page, "el estreno");
  await foto(page, "cuadra-estreno");
  await page.click("#estreno-caja");
  await enPantalla(page, "tesoros");
  await page.waitForFunction(() => window.__trompo.caja.quieta());
  await atras(page);
  await enPantalla(page, "inicio");
  assert.equal(
    await page.evaluate(() => window.__trompo.pinta.modelo),
    undefined,
  );
}

/** Don Clavo todavía trae el suyo: se va por él con La Báscula de por medio. */
async function faltaUno(page) {
  assert.equal(await texto(page, "inicio-dice"), "Falta 1 trompo por ganar");
  await raspa(page, "jugar");
  await enPantalla(page, "cuadra");
  assert.match(await texto(page, "cuadra-dice"), /todavía trae El Yunque/);
  await siguiente(page);
  assert.match(await texto(page, "regla"), /va por gusto/);
  await page.click("#cambia-aqui");
  await page.waitForSelector("#vecino.apuesta");
  assert.deepEqual(await cosas(page, "en-juego"), ["La Báscula", "El Yunque"]);
  await conFotos(page);
  await foto(page, "cuadra-regresas");
  await entrale(page);
  await decide(page, true);
  await page.click("#otra-vez");
  await estrena(page, "El Yunque", "cuadra-yunque-al-final");
  await page.click("#estreno-juega");
  await enPantalla(page, "inicio");
  await enSuRuedo(page, "yunque");
  // Ya no queda nada: la cajita manda a la rápida.
  assert.equal(await texto(page, "inicio-dice"), "Ya es toda tuya");
  await raspa(page, "jugar");
  await enPantalla(page, "rapida");
  // Y en el camino se repite a quien sea, hasta una junta.
  await atras(page);
  await enPantalla(page, "inicio");
  await page.click("#a-cuadra");
  await enPantalla(page, "cuadra");
  await repite(page, 5, /Ya le ganaste/);
}

export default async function cuadra(sitio) {
  const { page, cierra } = await pagina(sitio);
  await primeraVez(page);
  const conGrillo = JSON.stringify(await juego(page));
  await apuesta(page);
  await aMedias(page);
  await hastaElFinal(page);
  await faltaUno(page);
  await cierra();
  await seLoLleva(sitio, conGrillo);
}
