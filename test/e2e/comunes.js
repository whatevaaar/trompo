// Lo que comparten los recorridos: entrar, ir de una pantalla a otra y decidir una
// partida sin pelearla.
import assert from "node:assert/strict";

import { escribe, lee } from "../../src/piezas/lectura.js";

// Lo mínimo que se toca con el dedo (px).
const DEDO = 44;
// El CI dibuja sin GPU: todo tarda más (ms).
export const LENTO = 180000;
// Una ficha como la escribía la versión anterior al menú.
export const VIEJA = {
  v: 1,
  semilla: 7,
  nombre: "La Tía Lolaa",
  elige: {
    punta: "clavo",
    cuerpo: "alto",
    cabeza: "domo",
    mano: "zurda",
    rival: "experto",
  },
};
export const boton = (page, name) =>
  page.getByRole("button", { name, exact: true });
export const enFase = (page, f) => page.waitForSelector(`[data-fase=${f}]`);
/** Lo que arma lo que baja aparte: sin eso, todavía no se alcanza. */
const ADENTRO = {
  taller: " #taller .botones button",
  pintura: " #pintura .tema",
};
/** Esa es la pantalla, y ya se alcanza. */
export const enPantalla = (page, p) =>
  page.waitForSelector(`[data-pantalla=${p}]${ADENTRO[p] ?? ""}`, {
    state: "attached",
  });
export const enfocado = (page, id) =>
  page.waitForFunction((id) => document.activeElement.id === id, id);
export const atras = (page) => page.evaluate(() => history.back());
/** Cuántas entradas lleva el camino. */
export const hondo = (page, n) =>
  page.waitForFunction((n) => history.state.hondo === n, n);
export const cuadros = (page, n) =>
  page.evaluate(async (n) => {
    while (n--) await new Promise(requestAnimationFrame);
  }, n);
export const enLugar = (page, id) =>
  page.waitForFunction((id) => window.__trompo.lugar.cual() === id, id);
/** Las fotos pegadas en la página ya salieron. */
export const conFotos = (page) =>
  page.waitForFunction(() =>
    [...document.querySelectorAll("canvas[data-foto]")].every(
      (c) => !c.clientWidth || "lista" in c.dataset,
    ),
  );
/** Por su botón de Inicio. */
export const abre = async (page, id) => {
  await page.click(`#a-${id}`);
  await enPantalla(page, id);
};
/** Un juego guardado, con lo que le falte ya completo. */
export const completo = (j) => escribe(lee(JSON.stringify(j), 7).juego);
/** Lo guardado (ADR 0039). */
export const juego = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("trompo.juego")));

/** Raspa con el teclado: prende a la primera. */
export const raspa = (page, id) => page.press(`#${id}`, "Enter");
/** Con quien toca, hasta «¡Va!». */
export async function alVecino(page) {
  await raspa(page, "jugar");
  await enPantalla(page, "vecino");
}
/** De Inicio a la partida de la campaña. */
export async function juega(page) {
  await alVecino(page);
  await raspa(page, "va");
  await enFase(page, "lanza");
}
/** Abre la rápida y escoge. Sin decir, como estaba. */
export async function aLaRapida(page, { donde, nivel, dos } = {}) {
  await abre(page, "rapida");
  if (donde) {
    await page.check(`[name=donde][value=${donde}]`);
    await enLugar(page, donde);
  }
  if (nivel) await page.check(`[name=nivel][value=${nivel}]`);
  if (dos !== undefined) {
    const ya = await page.locator("#otro-rival.quita").count();
    if (!!ya !== dos) await page.click("#otro-rival");
  }
}
export async function juegaRapida(page, como) {
  await aLaRapida(page, como);
  await raspa(page, "juega-rapida");
  await enFase(page, "lanza");
}
/** Sale de la rápida, a medias o acabada. */
export async function sale(page) {
  if ((await page.evaluate(() => document.body.dataset.fase)) === "fin")
    await page.click("#a-inicio");
  else {
    await page.click("#salir");
    await page.click("#al-rato");
  }
  await enPantalla(page, "inicio");
  await hondo(page, 0);
}
/** Decide la partida sin pelearla, con ese daño tuyo, y espera a ver cómo quedó. */
export async function decide(page, gano, dano = {}) {
  await page.waitForFunction(() =>
    ["lanza", "juega"].includes(document.body.dataset.fase),
  );
  await page.evaluate(
    ([gano, dano]) => {
      const { p, r } = window.__trompo;
      const gana = gano ? 0 : 1;
      Object.assign(p.piezas[0], dano);
      if (r.lados.length > 2) {
        r.marcador = r.marcador.map((_, i) => (i === gana ? 3 : 1));
        r.campeon = gana;
      } else p.marcador = [1, 1];
      r.motivo = "detenido";
      r.gana = gana;
    },
    [gano, dano],
  );
  await enFase(page, "fin");
  // El último toque de la pelea no escoge por ti.
  await page.waitForFunction(
    () => !document.getElementById("fin").getAnimations().length,
  );
}

/** Toca ese botón y lee lo guardado en el mismo instante, antes de otro cuadro: aunque
 * se recargue ahí mismo, ya quedó. */
export const alToque = (page, boton) =>
  page.evaluate((b) => {
    const suyo = [...document.querySelectorAll(b)].find((e) => e.offsetParent);
    suyo.click();
    return JSON.parse(localStorage.getItem("trompo.juego"));
  }, boton);
/** En el taller: escoge esa pieza y se la pone. */
export async function ponle(page, lugar, id) {
  await page.click(`.parte-${lugar}`);
  await page.click(`[data-pieza="${id}"]`);
  await page.getByRole("button", { name: /^(Ponér|Pasár)se/ }).click();
  await page.waitForSelector(`[data-pieza="${id}"].puesta`);
}

/** Un jalón corto de la cuerda, y a jugar. */
export async function jala(page) {
  const { x, y, width, height } = await page.locator("#cuerda").boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2, y + height / 2 + 90, { steps: 3 });
  await page.mouse.up();
  await enFase(page, "juega");
}

/** Repetir lo mismo no junta nada en la tarjeta de video. Cada cosa sube la primera vez
 * que se ve, y unas se turnan: se repite hasta que dos vueltas salgan iguales. Si algo
 * se junta, nunca pasa. `vuelta` dice lo que lleva. */
export async function noJunta(vuelta) {
  const VUELTAS = 6;
  const van = [];
  for (let i = 0; i < VUELTAS; i++) {
    van.push(await vuelta());
    assert.equal(van[i].contextos, 1);
    if (i && JSON.stringify(van[i]) === JSON.stringify(van[i - 1])) return;
  }
  assert.fail(`cada vuelta junta más: ${JSON.stringify(van)}`);
}

/** Lo que se toca cabe, no se encima y tiene buen tamaño; y nada escrito se corta. */
export async function cabe(page, donde) {
  const mal = await page.evaluate((min) => {
    const abre = document.querySelector("dialog[open]");
    const todo = [...(abre ?? document).querySelectorAll("button, input")]
      // De lo que se escoge, lo que se toca es su etiqueta completa.
      .map((e) => e.closest("label") ?? e)
      .map((e) => [e.id || e.textContent.trim(), e.getBoundingClientRect(), e])
      .filter(
        ([, r, e]) =>
          r.width && e.checkVisibility({ visibilityProperty: true }),
      );
    /** De la tira de piezas y de la calle, lo que sobra se recorre. */
    const sobra = (e) => {
      const calle = e.closest("#camino")?.getBoundingClientRect();
      const casa = e.closest("#camino li")?.getBoundingClientRect();
      if (casa && (casa.top < calle.top || casa.bottom > calle.bottom))
        return true;
      const tira = e.closest(".tira")?.getBoundingClientRect();
      const c = e.closest(".tira li")?.getBoundingClientRect();
      return !!c && (c.left < tira.left || c.right > tira.right + 1);
    };
    const mal = [];
    for (const s of document.querySelectorAll(".pantalla"))
      if (s.scrollTop || s.scrollLeft) mal.push(`${s.id}: se recorrió`);
    for (const [quien, r, e] of todo) {
      if (sobra(e)) continue;
      if (r.width < min || r.height < min) mal.push(`${quien}: chico`);
      if (
        r.left < 0 ||
        r.top < 0 ||
        r.right > innerWidth ||
        r.bottom > innerHeight
      )
        mal.push(`${quien}: se sale`);
      // A un cuadro del camino se le salen el número y el premio: a propósito.
      const corta = e.scrollWidth > e.clientWidth + 1;
      if (corta && !e.matches(".paso")) mal.push(`${quien}: se corta`);
      const en = document.elementFromPoint(
        (r.left + r.right) / 2,
        (r.top + r.bottom) / 2,
      );
      if (!e.contains(en) && !en?.contains(e) && !e.parentElement.contains(en))
        mal.push(`${quien}: tapado`);
    }
    for (const e of (abre ?? document).querySelectorAll(
      ".pantalla :is(p, h2, h3, b, ul li), dialog :is(p, h2), #fin :is(p, h2, li)",
    )) {
      const r = e.getBoundingClientRect();
      const se = e.checkVisibility({ visibilityProperty: true });
      if (sobra(e)) continue;
      if (!se || !r.width || e.closest(".oculto")) continue;
      const dice = e.textContent.trim().slice(0, 20);
      if (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
        mal.push(`«${dice}» se sale`);
      if (e.scrollWidth > e.clientWidth + 2) mal.push(`«${dice}» se corta`);
    }
    return mal;
  }, DEDO);
  assert.deepEqual(mal, [], donde);
}
export const foto = (page, que) =>
  page.screenshot({ path: `artifacts/${que}.png` });

/** Una página con eso guardado la primera vez que se abre. `noticia`: que salga lo
 * que se le dice a quien ya jugaba. `cierra` revisa que nada haya tronado. */
export async function pagina(
  { browser, url },
  {
    width = 360,
    height = 640,
    guardado = {},
    noticia = false,
    apertura = false,
    al = [],
    ...mas
  } = {},
) {
  const contexto = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width, height },
    ...mas,
  });
  for (const f of al) await contexto.addInitScript(f);
  await contexto.addInitScript(
    ([hay, noticia, apertura]) => {
      if (localStorage.getItem("e2e")) return;
      localStorage.setItem("e2e", "1");
      if (!noticia) localStorage.setItem("trompo.cuadra", "1");
      if (!apertura) localStorage.setItem("trompo.apertura", "1");
      for (const [llave, v] of Object.entries(hay))
        localStorage.setItem(
          llave,
          typeof v === "string" ? v : JSON.stringify(v),
        );
    },
    [guardado, noticia, apertura],
  );
  const page = await contexto.newPage();
  page.setDefaultTimeout(LENTO);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.stack));
  page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  await page.goto(url);
  await enFase(page, "arma");
  return {
    page,
    async cierra() {
      await contexto.close();
      assert.deepEqual(errores, []);
    },
  };
}
/** Quien ya jugaba antes de la campaña: trae las nueve y todo abierto. */
export const entra = (sitio, width, height, mas = {}) =>
  pagina(sitio, {
    width,
    height,
    ...mas,
    guardado: { "trompo.mio": VIEJA, ...mas.guardado },
  });
