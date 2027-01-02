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

/** El nombre, los tres cerillos y la estampa de cada quien se leen completos y nada se
 * encima, también con los nombres más largos y si la pantalla cambia de tamaño. */
async function seLee(page) {
  for (const width of [320, 349, 350, 360, 375, 389, 390, 430]) {
    await page.setViewportSize({ width, height: 640 });
    await cuadros(page, 2);
    const mal = await page.evaluate(() => {
      const cuentas = [0, 2, 1].map((i) =>
        document.getElementById(`cuenta-${i}`),
      );
      const nombres = cuentas.map((c) => c.querySelector("b"));
      const eran = nombres.map((b) => b.textContent);
      const mal = [];
      const mide = () => {
        const cosas = cuentas.flatMap((c, n) => {
          const texto = document.createRange();
          texto.selectNodeContents(nombres[n]);
          const caja = c.getBoundingClientRect();
          const suyas = [
            ["nombre", texto],
            ...[...c.querySelectorAll("svg")].map((s, k) => [
              `cerillo ${k}`,
              s,
            ]),
            ...[...c.querySelectorAll("canvas")].map((e) => ["estampa", e]),
          ].map(([que, e]) => ({
            que: `${nombres[n].textContent}: ${que}`,
            r: e.getBoundingClientRect(),
          }));
          for (const { que, r } of suyas) {
            // La estampa se sale tantito de su caja: a propósito.
            const aire = que.endsWith("estampa") ? 4 : 0;
            if (r.left < caja.left - aire || r.right > caja.right + aire)
              mal.push(`${que} se sale`);
          }
          return suyas;
        });
        cosas.forEach((a, i) => {
          if (a.r.left < 0 || a.r.right > innerWidth)
            mal.push(`${a.que} no cabe`);
          for (const b of cosas.slice(i + 1))
            if (
              a.r.left < b.r.right - 1 &&
              b.r.left < a.r.right - 1 &&
              a.r.top < b.r.bottom - 1 &&
              b.r.top < a.r.bottom - 1
            )
              mal.push(`${a.que} encima de ${b.que}`);
        });
      };
      mide();
      for (const largos of [
        ["Tepachequete", "La Seño", "Doña Aguja"],
        ["Doña Mari", "Paloma", "Don Clavo"],
      ]) {
        nombres.forEach((b, n) => (b.textContent = largos[n]));
        mide();
      }
      nombres.forEach((b, n) => (b.textContent = eran[n]));
      return mal;
    });
    assert.deepEqual(mal, [], `a ${width}`);
  }
  await page.setViewportSize({ width: 360, height: 640 });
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
  await seLee(page);
  await cabe(page, "la partida");
  const caja = await page.locator("#tablero").boundingBox();
  const aviso = await page.locator("#aviso").boundingBox();
  assert.ok(caja.x >= 0 && caja.x + caja.width <= 360);
  assert.ok(aviso.y >= caja.y + caja.height, "el aviso no tapa el marcador");
}

/** Los que siguen se quedan girando y sin pelear hasta que se diga otra cosa: entre
 * paso y paso de un recorrido lento, los vecinos alcanzaban a sacarse de verdad y la
 * ronda acababa de otra forma. Cada uno en su lugar y en el piso: si se le quita lo que
 * trae cuando va encima de otro, ya no resbala y ahí se queda, sin poder plantarse.
 * `quien`: a ése no se le toca; `pica`: la que traen todos.
 * @param {{ quien?: number, pica?: object | null }} como */
const sostiene = (page, { quien = -1, pica = null } = {}) =>
  page.evaluate(
    (como) => {
      const corre = !window.__sostiene;
      window.__sostiene = { ...como, r: window.__trompo.r };
      const cuadro = () => {
        const { r, quien, pica } = window.__sostiene;
        r.lados.forEach((l, i) => {
          if (!l.lanzado || l.fuera || i === quien || r.gana !== null) return;
          const { trompo: t } = l;
          for (const k in l.piezas) l.piezas[k] = 0;
          l.embiste = l.toque = null;
          l.pica = pica;
          const a = (i * 2 * Math.PI) / r.lados.length;
          // El piso sube hacia la orilla: a 15 cm del centro, 15² / 200.
          const y = 15 ** 2 / 200 + t.forma.cm;
          t.pos = { x: 15 * Math.cos(a), y, z: 15 * Math.sin(a) };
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
/** Lanza, si todavía no, y espera a que los tres estén en la mesa. Se sostienen desde
 * que caen: si no, mientras el recorrido se entera, uno ya pudo salir. */
async function lanza(page) {
  await page.waitForFunction(() => window.__trompo.r.gana === null);
  await sostiene(page);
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

/** Espera a que el tuyo se plante. Si ya no puede, no espera de más; y si no se plantó,
 * dice cómo quedó todo. */
async function seClava(page) {
  const espera = page.waitForFunction(() => {
    const { r } = window.__trompo;
    const [l] = r.lados;
    return l.planta > 0.5 || l.fuera || r.gana !== null || !l.aprieta;
  });
  const falla = await espera.then(
    () => "",
    (e) => e.message,
  );
  const como = await page.evaluate(() => {
    const { gana, mundo, lados } = window.__trompo.r;
    const { planta, fuera, aprieta, embiste, pica } = lados[0];
    const van = lados.map((l) => l.trompo.pos);
    const { fase } = document.body.dataset;
    const t = mundo.t;
    return { planta, fuera, aprieta, embiste, pica, gana, t, fase, van };
  });
  assert.ok(
    como.planta > 0.5,
    `${falla} No se plantó: ${JSON.stringify(como)}`,
  );
}

const gasta = (page) => page.evaluate(() => ({ ...window.__gasta }));
/** Las dianas de las picadas y las estacas ya estaban en la tarjeta de video: la
 * primera vez que salen no suben nada, que es cuando más se notaría el tirón. */
async function sinTirones(page) {
  await lanza(page);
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
  await seClava(page);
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
    return gasta(page);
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
  // Lo que se arma y se sube a ratos, ya acabó.
  await page.waitForFunction(() => window.__trompo.caja.pintada());
  await sePresentan(page);
  await sinTirones(page);
  await unPunto(page);
  await teSacan(page);
  await acaba(page);
  await sale(page);
  await entraYSale(page);
  assert.deepEqual(await juego(page), antes, "lo guardado no se entera");
  await dosOtraVez(page);
  await cierra();
}
