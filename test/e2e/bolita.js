// La bolita (ADR 0036): se ofrece con la primera pieza, se escoge, se presentan los
// dos, los cerillos, que te saquen, apurar, el final y otra vez. Nunca toca la
// colección. Las reglas, en test/bolita.test.js.
import assert from "node:assert/strict";
import { cuenta } from "./caja.js";
import { abre, boton, cabe, cuadros, enFase, lista } from "./comunes.js";

// El CI dibuja sin GPU: todo tarda más (ms).
const LENTO = 180000;
const g = (n, lugar, modelo) => ({
  id: `g${n}`,
  lugar,
  modelo,
  estado: 0,
  origen: { vecino: "paloma", semilla: n * 7919 + 13 },
  inicial: false,
});
const PUESTAS = {
  punta: "g1",
  cuerpo: "inicial-cuerpo-alto",
  cabeza: "inicial-cabeza-domo",
};
const coleccion = (otros) => ({
  v: 1,
  sigue: 90,
  ganadas: [g(1, "punta", "clavo")],
  puestas: PUESTAS,
  reta: null,
  espera: [],
  regalaron: ["chicharo"],
  ...otros,
});
const RETA = {
  mia: "g1",
  quiero: "cabeza",
  rival: {
    vecino: "clavo",
    semilla: 5,
    piezas: {
      punta: { modelo: "chata", estado: 0 },
      cuerpo: { modelo: "ancho", estado: 0 },
      cabeza: { modelo: "plana", estado: 0 },
    },
  },
  donde: "carpinteria",
  nivel: "aprendiz",
  avance: null,
};
const guardada = (page) =>
  page.evaluate(() => localStorage.getItem("trompo.coleccion"));
const texto = (page, id) => page.textContent(`#${id}`);
const dice = (page, id, que) =>
  page.waitForFunction(
    ([id, que]) => document.getElementById(id).textContent.includes(que),
    [id, que],
  );
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/bolita-${que}.png` });
const enLugar = (page, id) =>
  page.waitForFunction((id) => window.__trompo.lugar.cual() === id, id);
/** Los cerillos prendidos de cada quien. */
const prendidos = (page) =>
  page.evaluate(() =>
    [0, 1, 2].map(
      (i) => document.querySelectorAll(`#cuenta-${i} .arde`).length,
    ),
  );
const llevan = (page, quiere) =>
  page.waitForFunction(
    (quiere) =>
      [0, 1, 2].every(
        (i) =>
          document.querySelectorAll(`#cuenta-${i} .arde`).length === quiere[i],
      ),
    quiere,
  );
/** Recarga con esa colección guardada. */
async function recarga(page, c) {
  await page.evaluate(
    (c) => localStorage.setItem("trompo.coleccion", JSON.stringify(c)),
    c,
  );
  await page.reload();
  await enFase(page, "arma");
}

/** Antes de la primera pieza no existe; luego sí, y en la Azotea se ve apagada. */
async function escoge(page) {
  await abre(page, "reta");
  assert.ok(!(await page.isVisible("#grupo-va")), "todavía no se ofrece");
  await recarga(page, coleccion());
  await lista(page, "reta");
  const suya = page.getByRole("radio", { name: "La bolita" });
  for (const [width, height] of [
    [360, 560],
    [640, 360],
    [360, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await cuadros(page, 3);
    await cabe(page, `tres cartones ${width}x${height}`);
  }
  await suya.click();
  assert.ok(await suya.isChecked());
  // Donde no se puede, regresa a de a mentís y dice por qué.
  await page.click("#lugar-azotea");
  await enLugar(page, "azotea");
  assert.ok(await page.isChecked("#va-mentis"));
  assert.equal(await suya.getAttribute("aria-disabled"), "true");
  assert.equal(await texto(page, "reta-dice"), "Aquí solo de a dos");
  await suya.click({ force: true });
  assert.ok(await page.isChecked("#va-mentis"), "apagada no se escoge");
  await cuadros(page, 3);
  await cabe(page, "la Azotea");
  await foto(page, "azotea");
  await page.click("#lugar-cancha");
  await enLugar(page, "cancha");
  assert.equal(await texto(page, "reta-dice"), "");
  await suya.click();
  // Se recuerda.
  await page.reload();
  await enFase(page, "arma");
  await lista(page, "reta");
  assert.ok(await suya.isChecked());
  await foto(page, "reta");
}

/** Con una reta pendiente, apagada como lo demás. */
async function pendiente(page) {
  const antes = coleccion({ reta: RETA });
  await recarga(page, antes);
  await lista(page, "reta");
  assert.equal(await texto(page, "reta-dice"), "Te espera Don Clavo");
  const suya = page.locator("#va-bolita");
  assert.equal(await suya.getAttribute("aria-disabled"), "true");
  await suya.click({ force: true });
  assert.ok(await page.isChecked("#va-devis"));
  await recarga(page, coleccion());
  await lista(page, "reta");
  await page.click("#lugar-cancha");
  await page.click("#va-bolita");
  await page.keyboard.press("Escape");
}

/** Los dos juntos, y un toque los adelanta. */
async function sePresentan(page) {
  await page.press("#jugar", "Enter");
  await enFase(page, "lanza");
  await page.waitForFunction(() => document.getElementById("telon").hidden);
  const { dos, t, bases } = await page.evaluate(() => {
    const { careo, r, pinta, suyas } = window.__trompo;
    return {
      dos: careo.como().dos.map((d) => d.paso),
      t: r.mundo.t,
      bases: [pinta, ...suyas].map((p) => p.colores.base),
    };
  });
  assert.deepEqual([dos, t], [["llega", "llega"], 0], "la partida espera");
  assert.equal(new Set(bases).size, 3, bases.join());
  await foto(page, "llegan");
  await page.evaluate(() => dispatchEvent(new PointerEvent("pointerdown")));
  await page.waitForFunction(() =>
    window.__trompo.careo.como().dos.every((d) => d.paso === "puesto"),
  );
  assert.equal(await page.textContent("#cuenta-1 b"), "Chispa");
  assert.equal(await page.textContent("#cuenta-2 b"), "La Seño");
  // Todo cabe y el aviso va debajo.
  await cabe(page, "la partida");
  const caja = await page.locator("#tablero").boundingBox();
  const aviso = await page.locator("#aviso").boundingBox();
  assert.ok(caja.x >= 0 && caja.x + caja.width <= 360);
  assert.ok(aviso.y >= caja.y + caja.height, "el aviso no tapa el marcador");
}

/** Lanza, si todavía no, y espera a que los tres estén en la mesa. */
async function lanza(page) {
  await page.waitForFunction(() => window.__trompo.r.gana === null);
  await page.evaluate(() => document.getElementById("salir").focus());
  if ((await page.evaluate(() => document.body.dataset.fase)) === "lanza") {
    const { x, y } = await page.locator("#cuerda").boundingBox();
    await page.mouse.move(x + 46, y + 46);
    await page.mouse.down();
    await page.mouse.move(x + 46, y + 136, { steps: 3 });
    await page.mouse.up();
  }
  await page.waitForFunction(() =>
    window.__trompo.r.lados.every((l) => l.lanzado),
  );
}
/** Los que siguen se quedan girando y sin pelear hasta que se diga otra cosa: entre
 * paso y paso de un recorrido lento, los vecinos alcanzaban a sacarse de verdad y la
 * ronda acababa de otra forma. `quien`: a ése no se le toca; `pica`: la que traen todos.
 * @param {{ quien?: number, pica?: object | null }} como */
const sostiene = (page, { quien = -1, pica = null } = {}) =>
  page.evaluate(
    (como) => {
      const corre = !window.__sostiene;
      window.__sostiene = { ...como, r: window.__trompo.r };
      const cuadro = () => {
        const { r, quien, pica } = window.__sostiene;
        r.lados.forEach((l, i) => {
          if (l.fuera || i === quien || r.gana !== null) return;
          const { trompo: t } = l;
          for (const k in l.piezas) l.piezas[k] = 0;
          l.embiste = l.toque = null;
          l.pica = pica;
          t.vel = { x: 0, y: 0, z: 0 };
          t.eje = { x: 0, y: 1, z: 0 };
          t.L = { x: 0, y: 420 * t.forma.giro, z: 0 };
        });
      };
      cuadro();
      const sigue = () => {
        cuadro();
        requestAnimationFrame(sigue);
      };
      if (corre) requestAnimationFrame(sigue);
    },
    { quien, pica },
  );
/** A ese se le acaba el giro, por obra de `de`, y a los demás no. */
async function saca(page, quien, de) {
  await sostiene(page, { quien });
  await page.evaluate(
    ([quien, de]) => {
      const { r } = window.__trompo;
      const l = r.lados[quien];
      if (l.fuera) throw new Error(`El ${quien} ya había salido`);
      for (const k in l.piezas) l.piezas[k] = 0;
      l.embiste = l.pica = null;
      l.trompo.eje = { x: 0, y: 1, z: 0 };
      l.trompo.L = { x: 0, y: 0, z: 0 };
      l.toque = de === null ? null : { de, t: r.mundo.t };
    },
    [quien, de],
  );
}
const fuera = (page, quien) =>
  page.waitForFunction((quien) => window.__trompo.r.lados[quien].fuera, quien);
/** Lo que se ha anunciado, cada vez que cambió. */
const anuncios = (page) =>
  page.evaluate(() => {
    window.__dichos = [];
    new MutationObserver(() => {
      const dice = document.getElementById("aviso").textContent;
      if (dice) window.__dichos.push(dice);
    }).observe(document.getElementById("aviso"), { childList: true });
  });

const gasta = (page) => page.evaluate(() => ({ ...window.__gasta }));
/** Las dianas de las picadas y las estacas ya estaban en la tarjeta de video: la
 * primera vez que salen no suben nada, que es cuando más se notaría el tirón. */
async function sinTirones(page) {
  await lanza(page);
  await sostiene(page);
  await cuadros(page, 3);
  const antes = await gasta(page);
  const t = await page.evaluate(() => window.__trompo.r.mundo.t);
  const pica = { x: 0, z: 0, ang: 0, empieza: t, sale: t + 99, cae: t + 100 };
  await sostiene(page, { pica });
  await cuadros(page, 3);
  await sostiene(page);
  const planta = (si) =>
    page.evaluate((si) => (window.__trompo.r.lados[0].aprieta = si), si);
  await planta(true);
  await page.waitForFunction(() => window.__trompo.r.lados[0].planta > 0.5);
  await cuadros(page, 3);
  await planta(false);
  assert.deepEqual(await gasta(page), antes);
}

/** Sacar a uno prende un cerillo en ese momento, y la pelea sigue. */
async function unPunto(page) {
  await lanza(page);
  await anuncios(page);
  await saca(page, 1, 0);
  await fuera(page, 1);
  await dice(page, "aviso", "¡Sacaste a Chispa!");
  await llevan(page, [1, 0, 0]);
  assert.equal(await page.evaluate(() => window.__trompo.r.gana), null);
  await foto(page, "sacaste");
  const caras = () =>
    page.evaluate(() => window.__trompo.careo.como().dos.map((d) => d.cara));
  await page.waitForFunction(
    () => window.__trompo.careo.como().dos[0].cara === "pierde",
  );
  assert.notEqual((await caras())[1], "pierde");
  // El otro se para solo: quedas girando y cobras el segundo.
  await saca(page, 2, null);
  await enFase(page, "acabo");
  await llevan(page, [2, 0, 0]);
  const dichos = await page.evaluate(() => window.__dichos);
  const veces = dichos.filter((d) => d.includes("Llevas 1 de 3.")).length;
  assert.equal(veces, 1, dichos.join(" | "));
  await dice(page, "aviso", "¡Quedaste girando! Tú +2");
  await foto(page, "cobras");
}

/** Te sacan: miras, sin controles, y lo que falta se puede apurar. */
async function teSacan(page) {
  await lanza(page);
  await saca(page, 0, 1);
  await fuera(page, 0);
  await dice(page, "aviso", "Te sacó Chispa");
  await page.waitForSelector("#adelanta:visible");
  assert.ok(!(await page.isVisible("#picada")), "ya no hay nada que hacer");
  await cabe(page, "mirando");
  await foto(page, "te-sacaron");
  const va = () =>
    page.evaluate(async () => {
      const { r } = window.__trompo;
      const de = [performance.now(), r.mundo.t];
      for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
      return r.gana === null ? r.mundo.t - de[1] : null;
    });
  const lento = await va();
  await boton(page, "Toca para adelantar").click();
  await page.waitForSelector("#adelanta", { state: "hidden" });
  // Las mismas cosas, en menos tiempo: nadie gana por apurar.
  const aprisa = await va();
  if (lento && aprisa) assert.ok(aprisa > 2 * lento, `${lento} → ${aprisa}`);
  await saca(page, 1, null);
  await enFase(page, "acabo");
  await dice(
    page,
    "aviso",
    "La Seño quedó girando pero no sacó a nadie Chispa +1",
  );
  assert.deepEqual(await prendidos(page), [2, 1, 0]);
  await foto(page, "sin-cobrar");
}

/** Con tres se acaba, aunque sea a media ronda; y otra vez, los mismos. */
async function acaba(page) {
  await lanza(page);
  await saca(page, 2, 0);
  await enFase(page, "fin");
  assert.deepEqual(await prendidos(page), [3, 1, 0]);
  await dice(page, "aviso", "¡Te la llevaste! Tú 3 Chispa 1 · La Seño 0");
  await foto(page, "ganas");
  const quienes = () =>
    page.evaluate(() => window.__trompo.suyas.map((p) => p.semilla));
  const antes = await quienes();
  await page.press("#otra-vez", "Enter");
  await enFase(page, "lanza");
  assert.deepEqual(await quienes(), antes);
  assert.deepEqual(await prendidos(page), [0, 0, 0]);
  await lanza(page);
  await saca(page, 2, 1);
  await fuera(page, 2);
  await dice(page, "aviso", "Chispa sacó a La Seño");
  await saca(page, 0, 1);
  await enFase(page, "fin");
  await dice(page, "aviso", "Será a la otra Chispa barrió Tú 0 · La Seño 0");
  await foto(page, "pierdes");
}
async function sale(page) {
  if ((await page.evaluate(() => document.body.dataset.fase)) === "fin")
    return boton(page, "Salir").click();
  await page.click("#salir");
  assert.equal(
    await texto(page, "salida-texto"),
    "Si sales, esta partida se pierde.",
  );
  await boton(page, "Salir").click();
}

/** Entrar y salir no junta nada en la tarjeta de video, ni deja rastro de tres. */
async function noJunta(page) {
  const vuelta = async () => {
    // Las tres parejas de la Cancha.
    for (let i = 0; i < 3; i++) {
      await page.press("#jugar", "Enter");
      await enFase(page, "lanza");
      await page.evaluate(() => dispatchEvent(new PointerEvent("pointerdown")));
      await lanza(page);
      await cuadros(page, 3);
      await sale(page);
      await enFase(page, "arma");
    }
    await cuadros(page, 12);
    return gasta(page);
  };
  await vuelta();
  const antes = await vuelta();
  assert.equal(antes.contextos, 1);
  assert.deepEqual(await vuelta(), antes);
}
/** De regreso a dos, todo como siempre. */
async function dosOtraVez(page) {
  await abre(page, "reta");
  await page.click("#va-mentis");
  await page.keyboard.press("Escape");
  await page.press("#jugar", "Enter");
  await enFase(page, "lanza");
  assert.equal(await page.evaluate(() => window.__trompo.r.lados.length), 2);
  assert.ok(!(await page.isVisible("#tablero")));
  assert.equal(await texto(page, "marcador"), "0 – 0");
}

export default async function bolita({ browser, url }) {
  const contexto = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 360, height: 640 },
  });
  await contexto.addInitScript(cuenta);
  const page = await contexto.newPage();
  page.setDefaultTimeout(LENTO);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  await page.goto(url);
  await enFase(page, "arma");
  await escoge(page);
  await pendiente(page);
  const antes = await guardada(page);
  // Lo que se arma y se sube a ratos, ya acabó.
  await page.waitForFunction(() => window.__trompo.caja.pintada());
  await sePresentan(page);
  await sinTirones(page);
  await unPunto(page);
  await teSacan(page);
  await acaba(page);
  await sale(page);
  await enFase(page, "arma");
  await noJunta(page);
  assert.equal(await guardada(page), antes, "la colección no se entera");
  await dosOtraVez(page);
  await contexto.close();
  assert.deepEqual(errores, []);
}
