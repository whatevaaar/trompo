// La mesa de pintura (ADR 0042): cada cosa por su lado, que siempre se lea, las de las
// juntas, arrepentirse, lo que se queda sin decidir y el trompo que no se repinta. Las
// reglas, en test/taller.test.js y pintado.test.js.
import assert from "node:assert/strict";
import { deSemilla } from "../../src/piezas/pintado.js";
import {
  alToque,
  atras,
  boton,
  cabe,
  completo,
  conFotos,
  cuadros,
  enPantalla,
  enfocado,
  foto,
  juego,
  pagina,
} from "./comunes.js";

const pieza = (lugar, modelo, n) => ({
  id: `g${n}`,
  lugar,
  modelo,
  estado: 0,
  origen: { vecino: "seno", semilla: 5 },
  inicial: false,
});
const puestas = {
  punta: "inicial-punta-bola",
  cuerpo: "inicial-cuerpo-panzon",
  cabeza: "inicial-cabeza-plana",
};
const trompo = (id, familia, modelo, suyas = puestas) => ({
  id,
  nombre: id === "t1" ? "" : "La Seño",
  mano: "derecha",
  familia,
  modelo,
  pinta: { semilla: 7 },
  puestas: suyas,
});
/** Dos: el de siempre y uno de familia. Ya ganó la turquesa. */
const DOS = {
  v: 2,
  iniciales: "tres",
  sigue: 4,
  ganadas: [
    pieza("punta", "bola", 1),
    pieza("cuerpo", "alto", 2),
    pieza("cabeza", "plana", 3),
  ],
  trompos: [
    trompo("t1", "patio", ""),
    trompo("t2", "merced", "bascula", {
      punta: "g1",
      cuerpo: "g2",
      cabeza: "g3",
    }),
  ],
  activo: "t1",
  pinturas: ["turquesa"],
  campanas: {
    cuadra: { paso: 5, prendas: [], estampas: {}, completa: false },
  },
};
const suPinta = async (page) => (await juego(page)).trompos[0].pinta;
const seVe = (page) => page.evaluate(() => window.__trompo.pinta);
const opcion = (id) => `#pintura .opcion-pinta[data-id=${id}]`;
const nota = (page) => page.textContent("#pintura .nota");
const tema = async (page, cual) => {
  await page.getByRole("button", { name: cual, exact: true }).first().click();
};
/** Ya está pintado completo, con lo que escogiste. */
const pintado = (page, campo, id) =>
  page.waitForFunction(
    ([campo, id]) => {
      const { pinta, taller } = window.__trompo;
      return taller.pintado() && { ...pinta, ...pinta.colores }[campo] === id;
    },
    [campo, id],
  );
/** De la caja, al taller, y de ahí a la pintura. */
async function aPintar(page, lugar) {
  await page.click("#a-tesoros");
  await page.waitForFunction(() => window.__trompo.caja.quieta());
  await page.locator("#lugares button").nth(lugar).focus();
  await page.keyboard.press("Enter");
  await enfocado(page, "rotulo");
  await boton(page, "Al taller").click();
  await enPantalla(page, "taller");
  await page.click("#a-pintura");
  await enPantalla(page, "pintura");
}

/** Los letreros caben en su botón, de lo más angosto a lo más ancho. */
async function letreros(page) {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [360, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await cuadros(page, 3);
    await cabe(page, `los botes a ${width}`);
    const mal = await page.evaluate(() => {
      const r = document.createRange();
      const todos = ".opcion-pinta small, .tema b, .donde";
      return [...document.querySelectorAll(`#pintura :is(${todos})`)]
        .filter((e) => {
          r.selectNodeContents(e);
          // Con tantito aire de cada lado.
          const cabe = e.closest("button").clientWidth - 2;
          return r.getBoundingClientRect().width > cabe;
        })
        .map((e) => e.textContent);
    });
    assert.deepEqual(mal, [], `letreros a ${width}`);
    await foto(page, `pintura-${width}`);
  }
}
/** Cada campo cambia solo, y nada se guarda hasta que se diga. */
async function porSeparado(page) {
  const antes = await suPinta(page);
  await cabe(page, "la pintura");
  for (const [rotulo, campo, lista] of [
    ["Letra", "letra", ["bloque", "gorda"]],
    ["Adorno", "adorno", ["ojo", "flor"]],
    ["Cono", "cono", ["espiral", "picos"]],
    ["Madera", "madera", ["clara", "tostada"]],
  ]) {
    await tema(page, rotulo);
    await cuadros(page, 2);
    await cabe(page, rotulo);
    const otro = lista.find((id) => id !== antes[campo]);
    await page.click(opcion(otro));
    await page.waitForSelector(`${opcion(otro)}[aria-pressed=true]`);
  }
  await pintado(page, "letra", "bloque");
  await foto(page, "pintura-madera");
  assert.deepEqual(await suPinta(page), antes, "todavía no se guarda");
  await boton(page, "Como estaba").click();
  await pintado(page, "letra", antes.letra);
  const { colores } = await seVe(page);
  assert.deepEqual(colores, antes.colores);
}

/** El color que no se leería se puede escoger: lo demás se acomoda y lo dice. */
async function siempreSeLee(page) {
  const { cara } = deSemilla(7).colores;
  await tema(page, "Color");
  await page.click(opcion(cara));
  assert.match(await nota(page), /^Cambié .+ para que se lea\.$/);
  await pintado(page, "base", cara);
  const { colores } = await seVe(page);
  assert.notEqual(colores.cara, cara);
  await cabe(page, "acomodó lo demás");
  await foto(page, "pintura-se-lee");
  // La de la otra junta está tapada y dice quién la da; no cambia nada.
  await page.click(opcion("rosa"));
  assert.equal(await nota(page), "La rosa la dan Chispa y La Seño.");
  assert.equal((await seVe(page)).colores.base, cara);
  await page.click(opcion("turquesa"));
  await pintado(page, "base", "turquesa");
}

/** Lo que se queda sin decidir espera, y «Así se queda» lo guarda. */
async function seQueda(page) {
  const antes = await suPinta(page);
  await atras(page);
  await enPantalla(page, "taller");
  await pintado(page, "base", antes.colores.base);
  await page.click("#a-pintura");
  await enPantalla(page, "pintura");
  assert.match(await nota(page), /falta decir si se queda/);
  await pintado(page, "base", "turquesa");
  const ya = await alToque(page, "#pintura .botones .principal");
  assert.equal(ya.trompos[0].pinta.colores.base, "turquesa", "en el toque");
  await enPantalla(page, "taller");
  await page.reload();
  await enPantalla(page, "taller");
  assert.equal((await seVe(page)).colores.base, "turquesa");
}

/** El de familia ya viene pintado: se explica, y se ofrece otro. */
async function deFamilia(page) {
  await page.evaluate(() => history.back());
  await enPantalla(page, "tesoros");
  await atras(page);
  await enPantalla(page, "inicio");
  await aPintar(page, 1);
  assert.equal((await juego(page)).activo, "t2");
  assert.match(await page.textContent("#pintura .frase"), /Los de la Merced/);
  assert.equal(await page.locator("#pintura .tema:visible").count(), 0);
  await cabe(page, "el de familia");
  await foto(page, "pintura-familia");
  // El nombre sí.
  await boton(page, "Nombre").click();
  await page.getByLabel("¿Cómo se llama tu trompo?").fill("Kilo");
  await boton(page, "Rotularlo").click();
  await page.waitForFunction(() => window.__trompo.pinta.nombre === "Kilo");
  await boton(page, "Pintar otro").click();
  await page.waitForSelector("#pintura .tema >> visible=true");
  assert.equal((await juego(page)).activo, "t1");
  // Lo que trae el de La Seño es suyo: ni se desarma ni se le pasa al tuyo.
  await atras(page);
  await enPantalla(page, "taller");
  await page.click(".parte-cabeza");
  assert.equal(await page.locator("#taller [data-pieza=g3]").count(), 0);
  await atras(page);
  await enPantalla(page, "tesoros");
  await atras(page);
  await enPantalla(page, "inicio");
  await aPintar(page, 1);
  await atras(page);
  await enPantalla(page, "taller");
  assert.equal(await page.textContent("#taller .frase"), "Kilo no se desarma.");
  assert.equal(await page.locator("#taller .carta:visible").count(), 0);
  await cabe(page, "el que no se desarma");
  await foto(page, "taller-no-se-desarma");
  const { activo } = await alToque(page, "#taller .botones button");
  assert.equal(activo, "t1");
  await page.waitForSelector("#taller .carta >> visible=true");
}

export default async function pintura(sitio) {
  const { page, cierra } = await pagina(sitio, {
    guardado: { "trompo.juego": completo(DOS) },
  });
  await conFotos(page);
  await aPintar(page, 0);
  await letreros(page);
  await porSeparado(page);
  await siempreSeLee(page);
  await seQueda(page);
  await deFamilia(page);
  await cierra();
}
