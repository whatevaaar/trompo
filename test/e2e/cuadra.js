// La cuadra de principio a fin (ADR 0038 y 0041): la primera vez, la apuesta, perder y
// recuperarla, el daño, las juntas, seguir una a medias, las doradas, las revanchas y
// los dos trompos. Las reglas, en test/campana.test.js; aquí, lo que se ve.
import assert from "node:assert/strict";
import {
  alVecino,
  atras,
  cabe,
  completo,
  conFotos,
  decide,
  enFase,
  enPantalla,
  enfocado,
  foto,
  juego,
  juega,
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

/** Solo el trompo y la cajita; al ganar, lo demás. */
async function primeraVez(page) {
  for (const id of ["a-tesoros", "a-rapida", "a-cuadra"])
    assert.ok(!(await page.isVisible(`#${id}`)), `${id} todavía no`);
  await conFotos(page);
  await cabe(page, "la primera vez");
  await foto(page, "cuadra-primera");
  await alVecino(page);
  assert.match(await texto(page, "globo"), /no te pido nada/);
  assert.deepEqual(await cosas(page, "en-juego"), [
    "Ganas su cuerpo ancho",
    "y su estampa",
  ]);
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
  assert.deepEqual(await cosas(page, "cosas"), [
    "Su cuerpo ancho",
    "Su estampa",
  ]);
  await conFotos(page);
  await cabe(page, "ganas");
  await foto(page, "cuadra-ganas");
  // Se lo pone ahí mismo, y de regreso ya está todo.
  await page.click("#ponselo");
  await enPantalla(page, "taller");
  const { ganadas, trompos } = await juego(page);
  assert.equal(trompos[0].puestas.cuerpo, ganadas[0].id);
  assert.equal(
    await page.getAttribute(
      `[data-pieza=${ganadas[0].id}].puesta`,
      "aria-pressed",
    ),
    "true",
  );
  await page.keyboard.press("Escape");
  await enPantalla(page, "inicio");
  for (const id of ["a-tesoros", "a-rapida", "a-cuadra"])
    assert.ok(await page.isVisible(`#${id}`), `${id} ya está`);
}

/** Repite ése, por gusto: entra, se acaba y de regreso al camino todo sigue igual. */
async function repite(page, n, quien) {
  const antes = await juego(page);
  await page.click(`#camino [data-n='${n}']`);
  assert.match(await texto(page, "cuadra-dice"), quien);
  assert.equal(await page.getAttribute("#vamos", "aria-disabled"), "false");
  await siguiente(page);
  assert.deepEqual(await cosas(page, "en-juego"), []);
  assert.match(await texto(page, "nota"), /va por gusto/);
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

/** La apuesta: se ve antes, se pierde, se dice cómo regresa y regresa. */
async function apuesta(page) {
  await page.click("#a-cuadra");
  await enPantalla(page, "cuadra");
  assert.deepEqual(await como(page), [
    "ya",
    "va",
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
  assert.equal(
    await texto(page, "globo"),
    "«Si te gano, me quedo con tu cuerpo ancho.»",
  );
  assert.deepEqual(await cosas(page, "en-juego"), [
    "Arriesgas tu cuerpo ancho",
    "Ganas su punta chata",
    "y su estampa dorada",
  ]);
  assert.match(await texto(page, "nota"), /te lo regresa cuando le ganes/);
  await conFotos(page);
  await cabe(page, "el vecino");
  await foto(page, "cuadra-vecino");
  await entrale(page);
  await decide(page, false, { cuerpo: 2 });
  assert.equal(
    await texto(page, "fin-titulo"),
    "Don Clavo se quedó con tu cuerpo",
  );
  await conFotos(page);
  await cabe(page, "pierdes la apuesta");
  await foto(page, "cuadra-pierdes");
  const [{ pieza: ancho }] = (await juego(page)).campanas.cuadra.prendas;
  await page.click("#ponselo");
  await enPantalla(page, "taller");
  await page.click(`[data-pieza=${ancho.id}]`);
  assert.match(
    await page.textContent("#taller .nota"),
    /Don Clavo se lo quedó\. Gánale/,
  );
  await cabe(page, "la tiene otro");
  await atras(page);
  await enPantalla(page, "vecino");
  assert.match(await texto(page, "globo"), /Aquí tengo tu cuerpo ancho/);
  await entrale(page);
  await decide(page, true);
  assert.deepEqual(await cosas(page, "cosas"), [
    "Su punta chata",
    "¡Estampa dorada!",
    "Regresa tu cuerpo ancho",
  ]);
  const { ganadas } = await juego(page);
  assert.ok(ganadas.every((e) => !e.estado));
  await alCamino(page);
  assert.deepEqual((await como(page)).slice(0, 3), ["ya", "dorada", "va"]);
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
/** La Azotea castiga lo ligero: lo dice antes de jugar, y más fuerte si lo traes. */
async function enLaAzotea(page) {
  const aviso = page.locator("#aviso-lugar");
  assert.match(await aviso.textContent(), /ponte algo pesado/);
  assert.ok(await aviso.isVisible());
  await cabe(page, "el aviso");
  const alto = (await juego(page)).ganadas.find((e) => e.modelo === "alto");
  await page.click("#al-taller");
  await enPantalla(page, "taller");
  await ponle(page, "cuerpo", alto.id);
  await atras(page);
  await enPantalla(page, "vecino");
  assert.match(await aviso.textContent(), /Tu cuerpo alto aquí sale volando/);
  assert.match(await aviso.getAttribute("class"), /\bojo\b/);
  await conFotos(page);
  await cabe(page, "el aviso de lo ligero");
  await foto(page, "cuadra-azotea");
  // Con algo pesado ya no se queja.
  const ancho = (await juego(page)).ganadas.find((e) => e.modelo === "ancho");
  await page.click("#al-taller");
  await enPantalla(page, "taller");
  await ponle(page, "cuerpo", ancho.id);
  await atras(page);
  await enPantalla(page, "vecino");
  assert.match(await aviso.textContent(), /tu cuerpo ancho aguanta/);
  assert.doesNotMatch(await aviso.getAttribute("class"), /\bojo\b/);
}
/** Lo demás del camino, siempre arriesgando. */
async function hastaElFinal(page) {
  await page.click("#a-cuadra");
  await enPantalla(page, "cuadra");
  for (let n = 4; n <= 9; n++) {
    await siguiente(page);
    if (n === 4) await enLaAzotea(page);
    else assert.ok(!(await page.isVisible("#aviso-lugar")));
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

/** Falta la de Chícharo: se va con algo que arriesgar, y da el otro trompo. */
async function revancha(page) {
  assert.equal(await texto(page, "inicio-dice"), "Te falta 1 dorada");
  await raspa(page, "jugar");
  await enPantalla(page, "cuadra");
  assert.deepEqual(
    (await como(page)).filter((c) => c.includes("revancha")),
    ["ya revancha"],
  );
  await siguiente(page);
  // Con puras de siempre no se puede, y dice qué falta.
  await page.click("#al-taller");
  await enPantalla(page, "taller");
  for (const lugar of ["punta", "cuerpo", "cabeza"]) {
    await page.click(`.parte-${lugar}`);
    const quita = page.getByRole("button", { name: /^Quitárse/ });
    if (await quita.isVisible()) await quita.click();
  }
  await atras(page);
  await enPantalla(page, "vecino");
  assert.equal(await page.getAttribute("#va", "aria-disabled"), "false");
  assert.match(await texto(page, "nota"), /o juega por gusto/);
  await foto(page, "cuadra-falta-apostar");
  await page.click("#al-taller");
  await enPantalla(page, "taller");
  const [ancho] = (await juego(page)).ganadas;
  await ponle(page, "cuerpo", ancho.id);
  await atras(page);
  await enPantalla(page, "vecino");
  await entrale(page);
  await decide(page, true);
  assert.deepEqual(await cosas(page, "cosas"), ["¡Estampa dorada!"]);
  await page.click("#otra-vez");
  await enPantalla(page, "estreno");
  assert.equal(await texto(page, "estreno-titulo"), "¡Puras doradas!");
  assert.equal(await texto(page, "estreno-nombre"), "Ya tienes Canica 7");
  await conFotos(page);
  await foto(page, "cuadra-doradas");
  await page.click("#estreno-juega");
  await enPantalla(page, "inicio");
  assert.equal(
    await page.evaluate(() => window.__trompo.pinta.modelo),
    "canica-7",
  );
  // Ya no queda nada: la cajita manda a la rápida.
  assert.equal(await texto(page, "inicio-dice"), "Ya es toda tuya");
  await raspa(page, "jugar");
  await enPantalla(page, "rapida");
  // Y en el camino se repite a quien sea, hasta una junta.
  await atras(page);
  await enPantalla(page, "inicio");
  await page.click("#a-cuadra");
  await enPantalla(page, "cuadra");
  await repite(page, 5, /doradas/);
}

/** Los dos trompos en la misma partida: uno por uno, aunque te regreses. */
async function losDos(sitio) {
  const ya = {
    v: 2,
    iniciales: "tres",
    sigue: 3,
    ganadas: [
      {
        id: "g1",
        lugar: "cuerpo",
        modelo: "ancho",
        estado: 0,
        origen: { vecino: "chicharo", semilla: 3 },
        inicial: false,
      },
    ],
    trompos: [
      {
        id: "t1",
        nombre: "",
        mano: "derecha",
        familia: "patio",
        modelo: "",
        pinta: { semilla: 7 },
        puestas: {
          punta: "inicial-punta-bola",
          cuerpo: "g1",
          cabeza: "inicial-cabeza-plana",
        },
      },
    ],
    activo: "t1",
    campanas: {
      cuadra: {
        paso: 8,
        prendas: [],
        estampas: Object.fromEntries(
          ["chicharo", "clavo", "cuete", "paloma", "chispa", "aguja"].map(
            (v) => [v, "dorada"],
          ),
        ),
        completa: false,
      },
    },
  };
  const { page, cierra } = await pagina(sitio, {
    guardado: { "trompo.juego": completo(ya) },
  });
  await juega(page);
  await decide(page, true);
  await page.click("#otra-vez");
  await enPantalla(page, "estreno");
  assert.equal(await texto(page, "estreno-nombre"), "Ya tienes La Báscula");
  await atras(page);
  await page.waitForFunction(
    () =>
      document.getElementById("estreno-nombre").textContent ===
      "Ya tienes Canica 7",
  );
  await page.waitForFunction(() => window.__trompo.pinta.modelo === "canica-7");
  await page.click("#estreno-caja");
  await enPantalla(page, "tesoros");
  assert.equal((await juego(page)).trompos.length, 3);
  await cierra();
}

export default async function cuadra(sitio) {
  const { page, cierra } = await pagina(sitio);
  await primeraVez(page);
  await apuesta(page);
  await aMedias(page);
  await hastaElFinal(page);
  await revancha(page);
  await cierra();
  await losDos(sitio);
}
