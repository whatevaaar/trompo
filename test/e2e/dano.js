// El daño que se ve (ADR 0030) en todo el juego: lo que ya venía dañado de la versión
// anterior, en Inicio, en la caja y en las fotos; los de familia, dentro de una partida;
// y que recargar a media ronda lo deje como iba. Cómo se talla, en test/dano.test.js.
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  abre,
  cabe,
  completo,
  conFotos,
  cuadros,
  decide,
  enFase,
  enPantalla,
  foto,
  jala,
  juego,
  pagina,
  raspa,
} from "./comunes.js";

const { casos } = JSON.parse(
  fs.readFileSync(new URL("../guardados.json", import.meta.url), "utf8"),
);
/** Cuántas piezas se ven dañadas: en tu trompo o en la caja. */
function cuentaDanadas() {
  window.__danadas = (donde) => {
    const { mio, caja } = window.__trompo;
    const vistas = new Set();
    (donde === "caja" ? caja.grupo : mio()).traverse(({ geometry: g }) => {
      // Cada pieza y su contorno llevan la misma.
      if (g?.attributes.herida && g.drawRange.count) vistas.add(g.uuid);
    });
    return vistas.size;
  };
}
const danadas = (page, donde) =>
  page.evaluate((donde) => window.__danadas(donde), donde);
const seVen = (page, n, donde) =>
  page.waitForFunction(
    ([n, donde]) => window.__danadas(donde) === n,
    [n, donde],
  );
/** Lo que salió en la foto de ese lienzo. */
const sale = (page, lienzo) =>
  page.evaluate((l) => document.querySelector(l).toDataURL(), lienzo);

/** Lo de la versión anterior: la punta rajada y la cabeza marcada que traía. */
async function seMuda(sitio) {
  const { guardado } = casos.findLast((c) => c.caso === "con dano y una rota");
  const { page, cierra } = await pagina(sitio, {
    guardado,
    al: [cuentaDanadas],
  });
  await seVen(page, 2);
  await conFotos(page);
  await foto(page, "dano-inicio");
  const mal = await sale(page, "#a-tesoros canvas");
  await abre(page, "tesoros");
  await page.waitForFunction(() => window.__trompo.caja.quieta());
  await seVen(page, 2, "caja");
  await foto(page, "dano-caja");
  await page.keyboard.press("Escape");
  await enPantalla(page, "inicio");
  // Una hoja que se quita antes de sus fotos las trae cuando regresa.
  for (let i = 0; i < 3; i++) {
    await raspa(page, "jugar");
    await enPantalla(page, "vecino");
    await cuadros(page, i);
    await page.keyboard.press("Escape");
    await enPantalla(page, "inicio");
  }
  // Al ganar se compone: también en la caja y en la foto.
  await raspa(page, "jugar");
  await enPantalla(page, "vecino");
  // Desde que se presenta se talla lo que le puede pasar.
  await seVen(page, 2);
  await conFotos(page);
  await foto(page, "dano-vecino");
  await raspa(page, "va");
  await enFase(page, "lanza");
  assert.equal(await danadas(page), 2, "al entrar no se empieza de nuevo");
  await decide(page, true);
  // Chícharo te da el suyo, y de ahí se regresa al camino.
  await page.click("#otra-vez");
  await enPantalla(page, "estreno");
  await page.keyboard.press("Escape");
  await enPantalla(page, "cuadra");
  await page.keyboard.press("Escape");
  await enPantalla(page, "inicio");
  await seVen(page, 0);
  await conFotos(page);
  assert.notEqual(await sale(page, "#a-tesoros canvas"), mal);
  await abre(page, "tesoros");
  await page.waitForFunction(() => window.__trompo.caja.quieta());
  assert.equal(await danadas(page, "caja"), 0);
  await cierra();
}

/** Los de familia, con las tres dañadas, contra La Seño, que es la última. */
const conFamilia = (familia, modelo) => {
  const [punta, cuerpo, cabeza] = [
    ["punta", "bola"],
    ["cuerpo", "ancho"],
    ["cabeza", "corona"],
  ].map(([lugar, modelo], i) => ({
    id: `g${i + 1}`,
    lugar,
    modelo,
    estado: i ? 2 : 1,
    origen: { vecino: "seno", semilla: 1 },
    inicial: false,
  }));
  return completo({
    v: 2,
    iniciales: "nueve",
    sigue: 4,
    ganadas: [punta, cuerpo, cabeza],
    trompos: [
      {
        id: "t1",
        nombre: "",
        mano: "derecha",
        familia,
        modelo,
        pinta: { semilla: 7 },
        puestas: { punta: "g1", cuerpo: "g2", cabeza: "g3" },
      },
    ],
    activo: "t1",
    campanas: { cuadra: { paso: 8, prendas: [], estampas: {} } },
  });
};
const danoMio = (page) =>
  page.evaluate(() => ({ ...window.__trompo.p.piezas[0] }));
async function familia(sitio, familia, modelo) {
  const { page, cierra } = await pagina(sitio, {
    guardado: { "trompo.juego": conFamilia(familia, modelo) },
    al: [cuentaDanadas],
  });
  assert.equal(await page.evaluate(() => window.__trompo.pinta.modelo), modelo);
  await seVen(page, 3);
  await abre(page, "cuadra");
  await raspa(page, "vamos");
  await enPantalla(page, "vecino");
  await raspa(page, "va");
  await enFase(page, "lanza");
  const entro = { punta: 1, cuerpo: 2, cabeza: 2 };
  assert.deepEqual(await danoMio(page), entro);
  // Una ronda perdida con la punta peor: es lo que se guarda.
  await page.evaluate(() => {
    const { p, r } = window.__trompo;
    p.piezas[0].punta = 2;
    r.motivo = "detenido";
    r.gana = 1;
  });
  await page.waitForFunction(
    () =>
      document.getElementById("marcador").textContent === "0 – 1" &&
      document.body.dataset.fase === "lanza",
  );
  const va = { ...entro, punta: 2 };
  await jala(page);
  await page.waitForFunction(() => window.__trompo.r.mundo.t > 1);
  await seVen(page, 3);
  await foto(page, `dano-${modelo}`);
  // Recarga a media ronda: se sigue de la última acabada, con lo que traía.
  const antes = await juego(page);
  await page.reload();
  await enPantalla(page, "cuadra");
  assert.deepEqual(await juego(page), antes);
  assert.match(await page.textContent("#vamos"), /Seguir/);
  await raspa(page, "vamos");
  await enFase(page, "lanza");
  assert.deepEqual(await danoMio(page), va);
  await seVen(page, 3);
  await cuadros(page, 2);
  // Se queda con una y se rompen las otras: se dice todo, y cabe en lo más angosto.
  await decide(page, false, { cuerpo: 3, cabeza: 3 });
  await conFotos(page);
  assert.equal(
    await page.textContent("#fin-dice"),
    "«Otra vez quedó pendiente.» Se te rompieron el cuerpo y la cabeza.",
  );
  await cabe(page, `${modelo}: pierde y se le rompen`);
  await foto(page, `dano-${modelo}-pierde`);
  await page.setViewportSize({ width: 320, height: 568 });
  await cuadros(page, 3);
  await cabe(page, `${modelo}: pierde y se le rompen, a 320`);
  await foto(page, `dano-${modelo}-pierde-320`);
  await cierra();
}

export default async function dano(sitio) {
  await seMuda(sitio);
  await familia(sitio, "merced", "bascula");
  await familia(sitio, "atomicos", "canica-7");
}
