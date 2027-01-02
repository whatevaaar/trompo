// Lo guardado (ADR 0039 y 0041): con lo que escribió de verdad cada versión del juego,
// que se mude, se vea y se diga; y qué pasa si no se puede guardar, si es de una
// versión futura, si viene roto o si hay dos pestañas.
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  LENTO,
  alVecino,
  cabe,
  decide,
  enFase,
  enPantalla,
  foto,
  juego,
  pagina,
  raspa,
} from "./comunes.js";

const { casos } = JSON.parse(
  fs.readFileSync(new URL("../guardados.json", import.meta.url), "utf8"),
);
const noticia = (page) => page.locator("#noticia[open]");
const lee = (page) => page.textContent("#noticia-dice");
const cierraNoticia = async (page) => {
  await page.getByRole("button", { name: "Ya vi" }).click();
};
/** Todo lo de este aparato, menos lo del recorrido. */
const todo = (page) =>
  page.evaluate(() =>
    Object.fromEntries(
      Object.entries(localStorage).filter(([k]) => k !== "e2e"),
    ),
  );

/** Cada uno entra con lo suyo, lo de antes no se toca y se dice una sola vez. */
async function seMuda(sitio) {
  // Lo primero que se guardó y lo más raro de la última versión; los cuarenta y tantos,
  // en test/mudanza.test.js.
  const ultima = casos[casos.length - 1].de;
  const RAROS = [
    "con dano y una rota",
    "reta a medias",
    "caja llena con dos esperando",
  ];
  const van = casos.filter(
    (c, i) => i === 1 || (c.de === ultima && RAROS.includes(c.caso)),
  );
  assert.equal(van.length, 1 + RAROS.length);
  for (const { caso, de, guardado, armado } of van) {
    const cual = `${caso}, de ${de}`;
    const { page, cierra } = await pagina(sitio, { guardado, noticia: true });
    await noticia(page).waitFor();
    const coleccion = JSON.parse(guardado["trompo.coleccion"] ?? "null");
    const dice = await lee(page);
    assert.match(dice, /tus piezas siguen contigo/, cual);
    assert.equal(/se canceló: nadie cobró/.test(dice), !!coleccion?.reta, cual);
    await cabe(page, cual);
    if (coleccion?.reta) await foto(page, "guardado-cancelada");
    // Si recarga sin leerlo, se le vuelve a decir.
    await page.reload();
    await noticia(page).waitFor();
    await cierraNoticia(page);
    const ya = await todo(page);
    for (const [k, v] of Object.entries(guardado))
      assert.equal(ya[k], v, `${cual}: ${k} no se toca`);
    const j = await juego(page);
    assert.equal(j.partida, null, cual);
    if (armado)
      assert.deepEqual(
        await page.evaluate(() => window.__trompo.r.lados[0].armado),
        armado,
        cual,
      );
    // Nada quedó cerrado, y se puede jugar.
    assert.ok(await page.isVisible("#a-rapida"), cual);
    await page.reload();
    await enPantalla(page, "inicio");
    assert.ok(
      !(await noticia(page).count()),
      `${cual}: una vez y ya, y salió «${await lee(page)}»`,
    );
    await alVecino(page);
    await cierra();
  }
}

/** Sin dónde guardar se avisa, se juega y al final se vuelve a decir. */
async function sinLugar(sitio) {
  const { page, cierra } = await pagina(sitio, {
    al: [
      () => {
        Storage.prototype.setItem = () => {
          throw new DOMException("no cabe", "QuotaExceededError");
        };
      },
      // El recorrido también escribe: que no truene.
      () => {
        const pone = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, ...o) {
          return ["e2e", "trompo.cuadra", "trompo.apertura"].includes(k)
            ? undefined
            : pone.call(this, k, ...o);
        };
      },
    ],
  });
  // Tampoco se acuerda de que ya llegó la caja (ADR 0044): sale primero.
  await page.click("#apertura .salta");
  await noticia(page).waitFor();
  assert.equal(await page.textContent("#noticia-titulo"), "Aquí no se guarda");
  await cabe(page, "sin lugar");
  await foto(page, "guardado-sin-lugar");
  await cierraNoticia(page);
  await alVecino(page);
  await raspa(page, "va");
  await enFase(page, "lanza");
  await decide(page, true);
  assert.match(await page.textContent("#fin-dice"), /No se pudo guardar/);
  await page.click("#otra-vez");
  await enPantalla(page, "estreno");
  await page.keyboard.press("Escape");
  await enPantalla(page, "cuadra");
  await cierra();
}

/** Lo de una versión futura no se pisa. */
async function futuro(sitio) {
  const suyo = '{"v":9,"algo":"nuevo"}';
  const { page, cierra } = await pagina(sitio, {
    guardado: { "trompo.juego": suyo },
  });
  await noticia(page).waitFor();
  assert.equal(await page.textContent("#noticia-titulo"), "Falta actualizar");
  await cierraNoticia(page);
  await alVecino(page);
  await raspa(page, "va");
  await enFase(page, "lanza");
  assert.equal((await todo(page))["trompo.juego"], suyo);
  await cierra();
}

/** Lo que no se entiende se aparta, se dice, y se sigue. */
async function roto(sitio) {
  const suyo = '{"v":2,"ganadas":[{"id":"g1","lugar":"pun';
  const { page, cierra } = await pagina(sitio, {
    guardado: { "trompo.juego": suyo },
  });
  await noticia(page).waitFor();
  assert.equal(await page.textContent("#noticia-titulo"), "Algo venía roto");
  await cierraNoticia(page);
  assert.equal((await todo(page))["trompo.juego.roto"], suyo);
  await cierra();
}

/** Lo que cambias queda guardado en ese toque, no un cuadro después: si recargas o te
 * vas enseguida, no se pierde. Se lee sin soltar la página. */
async function enElToque(sitio) {
  const { guardado } = casos.findLast((c) => c.caso === "con dano y una rota");
  const { page, cierra } = await pagina(sitio, { guardado });
  await alVecino(page);
  await page.click("#al-taller");
  await enPantalla(page, "taller");
  /** Cómo queda tu trompo justo después de hacer eso. */
  const tras = (que) =>
    page.evaluate((que) => {
      const $ = (id) => document.getElementById(id);
      const suyo = (cual) => document.querySelector(cual);
      const campo = $("nombre");
      const haz = {
        enter: () => campo.form.requestSubmit(),
        escape: () => $("bautizo").requestClose(),
        afuera: () => $("bautizo").click(),
        pinta: () => suyo("#pintura .botones .principal").click(),
        pieza() {
          suyo('[data-pieza="inicial-cuerpo-alto"]').click();
          suyo("#taller .botones .principal").click();
        },
      }[que];
      if (["enter", "escape", "afuera"].includes(que)) {
        $("nombrar").click();
        campo.value = `Con ${que}`;
      }
      haz();
      return JSON.parse(localStorage.getItem("trompo.juego")).trompos[0];
    }, que);
  const antes = (await juego(page)).trompos[0];
  for (const que of ["enter", "escape", "afuera"])
    assert.equal((await tras(que)).nombre, `Con ${que}`);
  assert.equal((await tras("pieza")).puestas.cuerpo, "inicial-cuerpo-alto");
  await page.click("#a-pintura");
  await enPantalla(page, "pintura");
  const base = antes.pinta.colores.base === "rojo" ? "azul" : "rojo";
  await page.click(`.opcion-pinta[data-id=${base}]`);
  assert.equal((await tras("pinta")).pinta.colores.base, base);
  await cierra();
}

/** La que acabó en otra pestaña no se cobra dos veces, y se dice. */
async function dosPestanas(sitio) {
  const { page, cierra } = await pagina(sitio);
  await alVecino(page);
  await raspa(page, "va");
  await enFase(page, "lanza");
  const otra = await page.context().newPage();
  // Como todas las páginas de los recorridos.
  otra.setDefaultTimeout(LENTO);
  await otra.goto(sitio.url);
  await enFase(otra, "arma");
  await raspa(otra, "jugar");
  await enFase(otra, "lanza");
  await decide(otra, true);
  const ya = await juego(otra);
  await otra.close();
  await decide(page, false);
  assert.deepEqual(await juego(page), ya);
  await page.click("#a-inicio");
  await page.waitForFunction(() =>
    document.getElementById("aviso").textContent.includes("otra pestaña"),
  );
  await cierra();
}

export default async function guardado(sitio) {
  await seMuda(sitio);
  await sinLugar(sitio);
  await futuro(sitio);
  await roto(sitio);
  await enElToque(sitio);
  await dosPestanas(sitio);
}
