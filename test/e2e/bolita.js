// Contra dos (ADR 0035, 0036 y 0041): se pone otro rival en la rápida, se presentan
// juntos, los cerillos, que te saquen, apurar, el final y otra vez. Nunca toca lo
// guardado. Las reglas, en test/bolita.test.js.
import assert from "node:assert/strict";
import { cuenta } from "./caja.js";
import {
  aLaRapida,
  boton,
  cabe,
  cuadros,
  enFase,
  entra,
  juego,
  juegaRapida,
  noJunta,
  raspa,
  sale,
} from "./comunes.js";

const texto = (page, id) => page.textContent(`#${id}`);
const dice = (page, id, que) =>
  page.waitForFunction(
    ([id, que]) => document.getElementById(id).textContent.includes(que),
    [id, que],
  );
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/bolita-${que}.png` });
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
/** Con «+ Otro» llega el segundo y con la × se va; se ven en el ruedo y se recuerda. */
async function escoge(page) {
  await aLaRapida(page, { donde: "cancha", dos: false });
  const van = () => page.evaluate(() => window.__trompo.r.lados.length);
  assert.equal(await van(), 2);
  await boton(page, "Poner otro rival").click();
  assert.equal(await van(), 3);
  assert.equal(await texto(page, "contra"), "Contra Chispa y La Seño");
  await cuadros(page, 3);
  await cabe(page, "los tres en el ruedo");
  await foto(page, "ruedo");
  await boton(page, "Quitar a uno").click();
  assert.equal(await van(), 2);
  await boton(page, "Poner otro rival").click();
  await page.keyboard.press("Escape");
  await enFase(page, "arma");
  assert.ok(!(await page.isVisible("#tablero")));
  await page.reload();
  await enFase(page, "arma");
  await aLaRapida(page);
  assert.equal(await van(), 3, "se recuerda");
}

/** Los dos juntos, y un toque los adelanta. */
async function sePresentan(page) {
  await raspa(page, "juega-rapida");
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
/** A ese se le acaba el giro, por obra de `de`, y a los demás no. */
const saca = (page, quien, de) =>
  page.evaluate(
    ([quien, de]) => {
      const { r } = window.__trompo;
      r.lados.forEach((l, i) => {
        if (l.fuera) return;
        const { trompo: t } = l;
        for (const k in l.piezas) l.piezas[k] = 0;
        l.embiste = l.pica = null;
        t.eje = { x: 0, y: 1, z: 0 };
        t.L = { x: 0, y: i === quien ? 0 : 420 * t.forma.giro, z: 0 };
      });
      r.lados[quien].toque = de === null ? null : { de, t: r.mundo.t };
    },
    [quien, de],
  );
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
/** Entrar y salir no junta nada en la tarjeta de video, ni deja rastro de tres. */
async function entraYSale(page) {
  const vuelta = async () => {
    // Las tres parejas de la Cancha.
    for (let i = 0; i < 3; i++) {
      await juegaRapida(page);
      await page.evaluate(() => dispatchEvent(new PointerEvent("pointerdown")));
      await lanza(page);
      await cuadros(page, 3);
      await sale(page);
      await enFase(page, "arma");
    }
    await cuadros(page, 12);
    return page.evaluate(() => ({ ...window.__gasta }));
  };
  await noJunta(vuelta);
}
/** De regreso a dos, todo como siempre. */
async function dosOtraVez(page) {
  await juegaRapida(page, { dos: false });
  assert.equal(await page.evaluate(() => window.__trompo.r.lados.length), 2);
  assert.ok(!(await page.isVisible("#tablero")));
  assert.equal(await texto(page, "marcador"), "0 – 0");
}

export default async function bolita(sitio) {
  const { page, cierra } = await entra(sitio, 360, 640, { al: [cuenta] });
  await escoge(page);
  const antes = await juego(page);
  await sePresentan(page);
  await unPunto(page);
  await teSacan(page);
  await acaba(page);
  await sale(page);
  await entraYSale(page);
  assert.deepEqual(await juego(page), antes, "lo guardado no se entera");
  await dosOtraVez(page);
  await cierra();
}
