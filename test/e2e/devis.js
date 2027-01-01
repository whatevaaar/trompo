// De a devis (ADR 0034): la primera pieza, el trato, ganar, perder, cerrar a medias,
// rajarse y la caja llena. Las reglas, en test/coleccion.test.js; aquí, que se cobre
// una sola vez aunque se recargue donde sea.
import assert from "node:assert/strict";
import { abre, boton, cabe, cuadros, enFase, entra, lista } from "./comunes.js";

const g = (n, lugar, modelo, estado = 0) => ({
  id: `g${n}`,
  lugar,
  modelo,
  estado,
  origen: { vecino: "paloma", semilla: n * 7919 + 13 },
  inicial: false,
});
const INICIALES = {
  punta: "inicial-punta-bola",
  cuerpo: "inicial-cuerpo-alto",
  cabeza: "inicial-cabeza-domo",
};
const coleccion = (ganadas, otros = {}) => ({
  v: 1,
  sigue: 90,
  ganadas,
  puestas: INICIALES,
  reta: null,
  espera: [],
  regalaron: ["chicharo", "aguja", "clavo"],
  ...otros,
});
const TRES = [
  g(1, "punta", "clavo", 1),
  g(2, "cuerpo", "alto", 2),
  g(3, "cabeza", "domo"),
];
const PUESTAS = { punta: "g1", cuerpo: "g2", cabeza: "g3" };

const guardada = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("trompo.coleccion")));
const ids = ({ ganadas }) => ganadas.map((e) => e.id);
const texto = (page, id) => page.textContent(`#${id}`);
const dice = (page, id, que) =>
  page.waitForFunction(
    ([id, que]) => document.getElementById(id).textContent.includes(que),
    [id, que],
  );
const etiqueta = (page, id) =>
  page.evaluate((id) => document.getElementById(id).ariaLabel, id);
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/devis-${que}.png` });
/** Recarga, con eso guardado si se dice, en ese lugar. */
async function recarga(page, c, elige) {
  await page.evaluate(
    ([c, elige]) => {
      if (c) localStorage.setItem("trompo.coleccion", JSON.stringify(c));
      if (!elige) return;
      const ficha = JSON.parse(localStorage.getItem("trompo.mio"));
      Object.assign(ficha.elige, elige);
      localStorage.setItem("trompo.mio", JSON.stringify(ficha));
    },
    [c, elige],
  );
  await page.reload();
  await enFase(page, "arma");
}
/** Raspa y se salta la presentación. */
async function juega(page) {
  await page.press("#jugar", "Enter");
  await page.waitForFunction(() =>
    ["lanza", "apuesta"].includes(document.body.dataset.fase),
  );
  await page.waitForFunction(() => document.getElementById("telon").hidden);
  await page.evaluate(() => dispatchEvent(new PointerEvent("pointerdown")));
}
/** Contra quién, con qué y cómo está cada pieza. */
const mesa = (page) =>
  page.evaluate(() => {
    const { r, p, suya } = window.__trompo;
    return {
      quien: document.getElementById("nombre-1").textContent,
      donde: window.__trompo.lugar.cual(),
      semilla: suya.semilla,
      armados: r.lados.map((l) => l.armado),
      piezas: p.piezas,
      marcador: p.marcador,
    };
  });
/** Se decide la partida sin pelearla, con ese daño. → ya cobrada, antes del remate. */
async function acaba(page, gana, dano = {}) {
  await page.evaluate(
    ([gana, dano]) => {
      const { r, p } = window.__trompo;
      Object.assign(p.piezas[0], dano.mias);
      Object.assign(p.piezas[1], dano.suyas);
      p.marcador = [1, 1];
      r.motivo = "detenido";
      r.gana = gana;
    },
    [gana, dano],
  );
  await enFase(page, "acabo");
}
const trato = (page) => page.waitForSelector("#trato[open]");
const pide = (page) => texto(page, "trato-pide");
async function entrale(page, lugar) {
  await trato(page);
  await page.check(`#suyas input[value=${lugar}]`);
  await page.click("#le-entro");
  await enFase(page, "lanza");
}
async function enCadaTamano(page, que) {
  for (const [width, height] of [
    [360, 560],
    [640, 360],
    [360, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await cuadros(page, 3);
    await cabe(page, `${que} ${width}x${height}`);
    await foto(page, `${que}-${width}x${height}`);
  }
}

/** Quien llega nuevo: nada de apuestas, le gana a Chícharo y sabe dónde quedó. */
async function primera(page) {
  await abre(page, "reta");
  assert.ok(!(await page.isVisible("#grupo-va")), "todavía no se ofrece");
  await page.keyboard.press("Escape");
  await juega(page);
  await enFase(page, "lanza");
  const { quien, semilla, armados } = await mesa(page);
  assert.equal(quien, "Chícharo");
  await acaba(page, 0);
  const c = await guardada(page);
  assert.equal(c.ganadas.length, 1, "se guarda antes de enseñarla");
  const [e] = c.ganadas;
  assert.deepEqual(e.origen, { vecino: "chicharo", semilla });
  assert.equal(e.modelo, armados[1][e.lugar]);
  await dice(page, "premio-dice", `Chícharo te regala su ${e.lugar}`);
  await foto(page, "regalo");
  await enFase(page, "fin");
  assert.equal(await texto(page, "premio-pie"), "Ya está en Tu trompo");
  await page.press("#a-inicio", "Enter");
  await enFase(page, "arma");
  await dice(page, "taller-dice", "Tu pieza ganada está en Tu trompo");
  await cuadros(page, 3);
  await foto(page, "senala");
  assert.deepEqual(await guardada(page), c);
  // Una sola vez.
  await recarga(page);
  assert.equal(await texto(page, "taller-dice"), "");
  // Recargar justo después de ganar no da otra, ni la quita.
  await juega(page);
  await acaba(page, 0);
  await recarga(page);
  assert.deepEqual(await guardada(page), c);
}

/** Sin una ganada puesta se ve, pero no se puede, y dice por qué. */
async function escoge(page) {
  await recarga(page, coleccion(TRES));
  await abre(page, "reta");
  const devis = page.getByRole("radio", { name: "De a devis" });
  assert.equal(await devis.getAttribute("aria-disabled"), "true");
  assert.equal(await texto(page, "reta-dice"), "Ponte una pieza ganada");
  await enCadaTamano(page, "no-se-puede");
  await devis.click({ force: true });
  assert.ok(await page.isChecked("#va-mentis"));
  await recarga(page, coleccion(TRES, { puestas: PUESTAS }));
  await lista(page, "reta");
  assert.equal(await texto(page, "reta-dice"), "");
  await devis.click();
  assert.ok(await devis.isChecked());
  await cabe(page, "de a devis");
  await page.keyboard.press("Escape");
}

/** Echarse para atrás no cuesta, y a la otra pide la misma. */
async function seArrepiente(page) {
  await recarga(page, null, { lugar: "carpinteria", va: "devis" });
  const antes = await guardada(page);
  const pedidas = new Set();
  for (const cierra of [
    () => page.click("#trato button[value='']"),
    () => page.keyboard.press("Escape"),
    () => page.evaluate(() => history.back()),
  ]) {
    await juega(page);
    await trato(page);
    pedidas.add(await pide(page));
    await cierra();
    await enFase(page, "arma");
    await page.waitForSelector("#trato", { state: "hidden" });
    assert.deepEqual(await guardada(page), antes);
  }
  assert.equal(pedidas.size, 1, [...pedidas].join());
  assert.match([...pedidas][0], /^Don Clavo quiere tu /);
}

/** El trato se guarda antes del primer tiro. → la reta. */
async function entraDeVeras(page) {
  await juega(page);
  await trato(page);
  await page.waitForFunction(
    () => document.querySelectorAll("#trato canvas[data-lista]").length === 4,
  );
  await enCadaTamano(page, "trato");
  await page.press("#le-entro", "Enter");
  assert.ok(await page.isVisible("#trato"), "primero se escoge");
  assert.equal((await guardada(page)).reta, null);
  await entrale(page, "cabeza");
  const { reta } = await guardada(page);
  assert.equal(reta.quiero, "cabeza");
  assert.deepEqual([reta.donde, reta.nivel], ["carpinteria", "experto"]);
  const suya = await mesa(page);
  assert.equal(suya.semilla, reta.rival.semilla);
  assert.deepEqual(suya.piezas[0], { punta: 1, cuerpo: 2, cabeza: 0 });
  return { reta, suya };
}

/** Cerrar a medias: el menú lo dice, nada se mueve y se sigue de donde iba. */
async function aMedias(page, suya) {
  // Recién hecho el trato, 0 a 0.
  await recarga(page);
  await juega(page);
  await enFase(page, "lanza");
  assert.deepEqual(await mesa(page), suya);
  // Pierde la primera, con una rota. Se recarga sin esperar la que sigue.
  await page.evaluate(() => {
    const { r, p } = window.__trompo;
    Object.assign(p.piezas[0], { punta: 2, cabeza: 3 });
    r.motivo = "detenido";
    r.gana = 1;
  });
  await enFase(page, "acabo");
  const { avance } = (await guardada(page)).reta;
  assert.deepEqual(avance.cuenta[0], { punta: 2, cuerpo: 2, cabeza: 3 });
  await recarga(page);
  const antes = await guardada(page);
  assert.equal(await texto(page, "reta-dice"), "Te espera Don Clavo");
  assert.match(await etiqueta(page, "jugar"), /te espera Don Clavo/);
  await cuadros(page, 3);
  await foto(page, "pendiente");
  await abre(page, "taller");
  await page.click("#punta-chata");
  assert.equal(
    await texto(page, "taller-dice"),
    "Primero tu reta con Don Clavo",
  );
  assert.ok(await page.isChecked("#punta-g1"));
  await page.keyboard.press("Escape");
  await abre(page, "reta");
  for (const id of ["lugar-patio", "rival-novato", "va-mentis"]) {
    await page.click(`#${id}`, { force: true });
    assert.ok(!(await page.isChecked(`#${id}`)), id);
  }
  await page.keyboard.press("Escape");
  assert.deepEqual(await guardada(page), antes);
  await juega(page);
  await enFase(page, "lanza");
  // La rota entra con su repuesto; lo demás, como quedó.
  assert.deepEqual(await mesa(page), {
    ...suya,
    marcador: [0, 1],
    piezas: [{ punta: 2, cuerpo: 2, cabeza: 0 }, suya.piezas[1]],
  });
  assert.equal(await texto(page, "marcador"), "0 – 1");
  assert.match(await texto(page, "piezas-0"), /punta rajada, cuerpo rajado/);
  await foto(page, "sigue");
  assert.ok(!(await page.isVisible("#trato")), "el trato ya se hizo");
}

/** Salir la deja para al rato; rajarse se confirma y cuesta la pieza. */
async function alRato(page) {
  const antes = await guardada(page);
  await page.click("#salir");
  assert.match(await texto(page, "salida-texto"), /van 0 a 1/);
  await enCadaTamano(page, "salida");
  await boton(page, "Me rajo").click();
  await enCadaTamano(page, "me-rajo");
  await boton(page, "Mejor no").click();
  await boton(page, "Al rato").click();
  await enFase(page, "arma");
  assert.deepEqual(await guardada(page), antes);
}
async function seRaja(page) {
  const antes = await guardada(page);
  await page.click("#salir");
  await boton(page, "Me rajo").click();
  assert.deepEqual(await guardada(page), antes, "falta confirmar");
  await boton(page, "Sí, me rajo").click();
  await enFase(page, "arma");
  const ya = await guardada(page);
  assert.equal(ya.reta, null);
  assert.deepEqual(
    ids(ya),
    ids(antes).filter((id) => id !== antes.reta.mia),
  );
}

/** Ganar: lo apostado llega como quedó, y recargar no cobra otra vez. */
async function gana(page, reta) {
  await juega(page);
  await enFase(page, "lanza");
  await acaba(page, 0, { suyas: { cabeza: 1 } });
  const ya = await guardada(page);
  assert.equal(ya.reta, null);
  assert.deepEqual(ids(ya), ["g1", "g2", "g3", "g90"]);
  assert.deepEqual(
    ya.ganadas.slice(0, 3).map((e) => e.estado),
    [2, 2, 3],
    "se queda el daño, también el de antes de cerrar",
  );
  const suya = ya.ganadas[3];
  assert.deepEqual(
    [suya.lugar, suya.modelo, suya.estado],
    ["cabeza", reta.rival.piezas.cabeza.modelo, 1],
  );
  assert.equal(suya.origen.semilla, reta.rival.semilla);
  await recarga(page);
  assert.deepEqual(await guardada(page), ya);
  assert.equal(await texto(page, "reta-dice"), "");
}
/** Perder: se va la que pidió, y «Otra vez» es otro trato. */
async function pierde(page) {
  await juega(page);
  await entrale(page, "punta");
  const antes = await guardada(page);
  await acaba(page, 1);
  const ya = await guardada(page);
  const { mia } = antes.reta;
  assert.deepEqual(
    ids(ya),
    ids(antes).filter((id) => id !== mia),
  );
  const { lugar } = antes.ganadas.find((e) => e.id === mia);
  await dice(page, "premio-dice", `Se llevó tu ${lugar}`);
  await foto(page, "perdida");
  await enFase(page, "fin");
  await page.press("#otra-vez", "Enter");
  await entrale(page, "punta");
  assert.notEqual((await guardada(page)).reta.mia, mia);
}

/** La caja llena: se pregunta al ganar y, si se recarga, en el menú. */
async function llena(page) {
  const sesenta = Array.from({ length: 60 }, (_, i) =>
    g(i + 1, "punta", "bola", i % 4),
  );
  const c = coleccion(sesenta, { regalaron: [] });
  await recarga(page, c, { lugar: "patio", va: "mentis" });
  await juega(page);
  await enFase(page, "lanza");
  await acaba(page, 0);
  await page.waitForSelector("#llena[open]");
  assert.equal((await guardada(page)).espera[0].id, "g90");
  await page.keyboard.press("Escape");
  await recarga(page);
  await page.waitForSelector("#llena[open]");
  const pieza = page.locator("#sobran input");
  assert.equal(await pieza.count(), 61);
  assert.equal(await pieza.first().getAttribute("value"), "g90");
  // Solo se retratan las que se ven.
  await page.waitForFunction(
    () => document.querySelectorAll("#sobran canvas[data-lista]").length > 5,
  );
  await foto(page, "llena");
  await page.press("#se-va", "Enter");
  assert.equal((await guardada(page)).espera.length, 1, "falta escoger");
  await pieza.nth(3).check();
  await page.click("#se-va");
  await page.waitForSelector("#llena", { state: "hidden" });
  const ya = await guardada(page);
  assert.deepEqual([ya.ganadas.length, ya.espera.length], [60, 0]);
  assert.ok(!ids(ya).includes("g3") && ids(ya).includes("g90"));
}

/** Lo de una versión futura no se pisa: se juega de a mentís y sin regalo. */
async function futura(page) {
  const otra = { v: 2, algo: "nuevo" };
  await recarga(page, otra, { va: "devis" });
  await abre(page, "reta");
  assert.ok(!(await page.isVisible("#grupo-va")));
  await page.keyboard.press("Escape");
  await juega(page);
  await enFase(page, "lanza");
  await acaba(page, 0);
  await enFase(page, "fin");
  assert.deepEqual(await guardada(page), otra);
}

export default async function devis(sitio) {
  const { page, cierra } = await entra(sitio, 360, 640);
  await primera(page);
  await escoge(page);
  await seArrepiente(page);
  const { reta, suya } = await entraDeVeras(page);
  await aMedias(page, suya);
  await alRato(page);
  await gana(page, reta);
  await pierde(page);
  await seRaja(page);
  await llena(page);
  await futura(page);
  await cierra();
}
