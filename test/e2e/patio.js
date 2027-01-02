// Del taller a una partida completa, en un teléfono.
import assert from "node:assert/strict";
import { alVecino, enPantalla, pagina, raspa } from "./comunes.js";

const W = 390;
const H = 844;
const INTENTOS = 8;
const fase = (page, ...f) =>
  page.waitForFunction((f) => f.includes(document.body.dataset.fase), f);
// Apunta (hacia arriba y luego hacia abajo) y jala la cuerda, aparte.
async function lanza(page, dx = 0) {
  const meta = () => page.evaluate(() => window.__trompo.meta);
  await page.mouse.move(W / 2, H * 0.55);
  await page.mouse.down();
  await page.mouse.move(W / 2 + dx, H * 0.45, { steps: 3 });
  await page.waitForFunction(() => window.__trompo.meta.z < 0);
  await page.mouse.move(W / 2 + dx, H * 0.66, { steps: 3 });
  await page.mouse.up();
  await page.waitForFunction(() => window.__trompo.meta.z > 5);
  assert.equal(
    await page.evaluate(() => document.body.dataset.fase),
    "lanza",
    "apuntar hacia abajo no lanza",
  );
  const antes = await meta();
  const { x, y, width, height } = await page.locator("#cuerda").boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  const jala = (dx) =>
    page.mouse.move(x + width / 2 + dx, y + height / 2 + 90, { steps: 3 });
  const dice = (que) => page.getByText(que).first().waitFor();
  const contra = await page.evaluate(() => window.__trompo.r.lados[1].lanzado);
  // Primero a la derecha, y se arrepiente: cuenta el lado en que suelta.
  await jala(60);
  await dice(contra ? "Mismo giro" : "Gira a la derecha");
  await jala(-60);
  await dice(contra ? "Giro contrario" : "Gira a la izquierda");
  assert.deepEqual(await meta(), antes, "jalar no mueve la puntería");
  await page.mouse.up();
  assert.ok(
    await page.evaluate(() => window.__trompo.r.lados[0].trompo.L.y < 0),
    "jalar a la izquierda gira a la izquierda",
  );
}

/** Los pone de pie, girando y sanos: aquí se prueba el dedo, no el aguante, y
 * si uno se rompe se acaba la ronda. */
const firme = (page) =>
  page.evaluate(() => {
    for (const { trompo: t, piezas } of window.__trompo.r.lados) {
      for (const k in piezas) piezas[k] = 0;
      t.eje = { x: 0, y: 1, z: 0 };
      t.L = { x: 0, y: 380 * t.forma.giro, z: 0 };
    }
  });
const mio = (page) =>
  page.evaluate(() => {
    const { embiste, pico, pica, aprieta, planta } = window.__trompo.r.lados[0];
    return { embiste: embiste?.rumbo ?? null, pico, pica, aprieta, planta };
  });
/** Agarra el botón de la picada y lo lleva a la mesa, sin soltarlo. */
async function saca(page) {
  const { x, y } = await page.locator("#picada").boundingBox();
  await page.mouse.move(x + 40, y + 40);
  await page.mouse.down();
  await page.mouse.move(W / 2, H * 0.55, { steps: 3 });
  await page.waitForSelector("#picada.sacando");
}
/** Un latigazo desde el centro. Cada evento lleva su hora (ms), así que dura lo
 * mismo en un CI lento. `antes` es lo que pasa mientras el dedo
 * está abajo; `tras`, cuánto llevaba puesto (ms).
 * → cómo quedó el tuyo justo al soltar: preguntarlo después llega tarde. */
async function latiga(page, dx, dy, { antes, tras = 0 } = {}) {
  const cdp = await page.context().newCDPSession(page);
  const empieza = Date.now();
  const manda = (type, k, ms) =>
    cdp.send("Input.dispatchMouseEvent", {
      type,
      x: W / 2 + dx * k,
      y: H * 0.6 + dy * k,
      button: "left",
      buttons: type === "mouseReleased" ? 0 : 1,
      clickCount: 1,
      timestamp: (empieza + ms) / 1000,
    });
  await manda("mousePressed", 0, 0);
  await antes?.();
  await manda("mouseMoved", 0.5, tras + 30);
  await manda("mouseMoved", 1, tras + 60);
  await page.evaluate(() => {
    const mira = () => {
      const { embiste, aprieta } = window.__trompo.r.lados[0];
      window.__solto = { embiste: embiste?.rumbo ?? null, aprieta };
    };
    addEventListener("pointerup", mira, { once: true });
  });
  await manda("mouseReleased", 1, tras + 65);
  await cdp.detach();
  await page.waitForFunction(() => window.__solto);
  return page.evaluate(() => {
    const como = window.__solto;
    delete window.__solto;
    return como;
  });
}
/** Abre «¿Te vas?» como el botón del teléfono, y espera a que se pinte. */
async function atras(page) {
  await page.evaluate(() => history.back());
  await page.waitForFunction(() => document.getElementById("salida").open);
  await page.evaluate(
    () =>
      new Promise((ok) =>
        requestAnimationFrame(() => requestAnimationFrame(ok)),
      ),
  );
}
const sigue = async (page) => {
  await page.getByRole("button", { name: "Seguir" }).click();
  await page.waitForFunction(() => !document.getElementById("salida").open);
};

/** Lo que se quedó a medias al preguntar si sales no pasa al regresar. */
async function seOlvida(page) {
  // Con el dedo puesto: el latigazo que siga ya no cuenta. A medio latigazo lo
  // prueba test/dedo.test.js: aquí, al frenar, ya habría salido.
  await latiga(page, 150, 0, { antes: () => atras(page) });
  await sigue(page);
  const { embiste, aprieta } = await mio(page);
  assert.equal(embiste, null, "el latigazo se olvida");
  assert.ok(!aprieta, "y no se queda plantado");
  await saca(page);
  await atras(page);
  assert.equal(await page.locator("#picada.sacando").count(), 0);
  await page.mouse.up();
  await sigue(page);
  assert.ok(!(await mio(page)).pico, "la picada sigue sin gastarse");
}
async function embiste(page) {
  // Desde que baja el dedo ya se está plantando.
  const antes = () =>
    page.waitForFunction(() => window.__trompo.r.lados[0].aprieta);
  const { embiste, aprieta } = await latiga(page, 150, 0, { antes });
  assert.ok(embiste?.x > 0.9, "va hacia donde fue el dedo");
  assert.ok(!aprieta, "y ya no se planta");
  await page.screenshot({ path: "artifacts/embestida.png" });
}
/** Mantener: se clava mientras el dedo está abajo. */
async function planta(page) {
  await page.mouse.move(W / 2, H * 0.6);
  await page.mouse.down();
  await page.waitForFunction(() => window.__trompo.r.lados[0].planta === 1);
  await page.mouse.up();
  await page.waitForFunction(() => window.__trompo.r.lados[0].planta === 0);
}
/** Los deja quietos, el tuyo en el centro y el otro a `lejos` cm. */
const acerca = (page, lejos = 9) =>
  page.evaluate((lejos) => {
    const [a, b] = window.__trompo.r.lados;
    const y = a.trompo.forma.cm;
    a.trompo.pos = { x: 0, y, z: 0 };
    // El piso es una hondonada de 100 cm de radio.
    b.trompo.pos = { x: lejos, y: b.trompo.forma.cm + lejos ** 2 / 200, z: 0 };
    a.trompo.vel = { x: 0, y: 0, z: 0 };
    b.trompo.vel = { x: 0, y: 0, z: 0 };
  }, lejos);
/** Del botón a la mesa: salta, cae donde se soltó y el botón queda gastado. */
async function picada(page) {
  // Lejos: si topa al saltar, ahí se acaba la picada.
  await acerca(page, 20);
  await saca(page);
  await page.mouse.up();
  await page.waitForSelector("#picada.gastada");
  await page.waitForFunction(() => {
    const { trompo, pica } = window.__trompo.r.lados[0];
    return pica && trompo.pos.y > 10;
  });
  await page.waitForFunction(() => !window.__trompo.r.lados[0].pica);
}
/** Te va a caer una: el botón avisa, y con un toque la contestas. */
async function chocala(page) {
  await acerca(page, 20);
  await page.evaluate(() => {
    const { r } = window.__trompo;
    const { t } = r.mundo;
    const [yo, el] = r.lados;
    yo.pico = false;
    Object.assign(el, { aprieta: false, embiste: null, pico: true });
    // Con la hora corrida: en un CI lento, alcanza a tocarse antes de que salte.
    el.pica = { x: 0, z: 0, empieza: t, sale: t + 1, cae: t + 1.42, ang: 0 };
  });
  await page.waitForSelector("#picada.urge");
  assert.match(await page.locator("#picada").innerText(), /Chócala/);
  await page.screenshot({ path: "artifacts/chocala.png" });
  const { x, y } = await page.locator("#picada").boundingBox();
  await page.mouse.move(x + 40, y + 40);
  await page.mouse.down();
  await page.waitForFunction(() => window.__trompo.r.lados[0].pico);
  await page.mouse.up();
  // Le atinó: se la regresan, y al otro lo ladea.
  await page.waitForFunction(() => !window.__trompo.r.lados[0].pico);
  await page.screenshot({ path: "artifacts/choca.png" });
}
/** Con la marca en el cuerpo del rival, cae en su eje y no en el piso de atrás. */
async function atina(page) {
  await acerca(page, 20);
  await page.evaluate(() => (window.__trompo.r.lados[0].pico = false));
  await saca(page);
  await page.mouse.move(W * 0.8, H * 0.5, { steps: 3 });
  // Al soltar, el rival queda justo bajo la marca, 56 px arriba del dedo: así
  // da igual cuánto se movió mientras tanto.
  await page.evaluate(() => {
    const alSoltar = (e) => {
      const { r, linea } = window.__trompo;
      const { de, hacia } = linea(e.clientX, e.clientY - 56);
      const { pos, forma } = r.lados[1].trompo;
      for (let i = 0; i < 8; i++) {
        const k = (pos.y - forma.cm + forma.esferas[1].z - de.y) / hacia.y;
        pos.x = de.x + hacia.x * k;
        pos.z = de.z + hacia.z * k;
        pos.y = forma.cm + (pos.x ** 2 + pos.z ** 2) / 200;
      }
      window.__eje = { x: pos.x, z: pos.z };
    };
    addEventListener("pointerup", alSoltar, { once: true, capture: true });
  });
  await page.mouse.up();
  await page.waitForFunction(() => window.__trompo.r.lados[0].pica);
  const { eje, pica } = await page.evaluate(() => ({
    eje: window.__eje,
    pica: window.__trompo.r.lados[0].pica,
  }));
  assert.ok(Math.hypot(pica.x - eje.x, pica.z - eje.z) < 0.01, "a su eje");
  // Y hasta allá llega, aunque el rival ya se haya movido.
  await page.waitForFunction(() => {
    const { pos } = window.__trompo.r.lados[0].trompo;
    const { x, z } = window.__eje;
    return Math.hypot(pos.x - x, pos.z - z) < 2.5;
  });
  await page.waitForFunction(() => !window.__trompo.r.lados[0].pica);
}
/** Plantado, el otro rebota y se le contesta con el mismo dedo. */
async function contraataca(page) {
  await acerca(page);
  const antes = async () => {
    await page.waitForFunction(() => window.__trompo.r.lados[0].planta === 1);
    await page.evaluate(() => {
      const { lados, mundo } = window.__trompo.r;
      lados[1].embiste = {
        rumbo: { x: -1, z: 0 },
        potencia: 1,
        aviso: 0.18,
        quite: false,
        sale: mundo.t + 0.18,
        hasta: mundo.t + 0.58,
        desde: null,
        otro: null,
        ang: 0.33,
        devuelve: 0.26,
      };
    });
    // Rebotó: el que se ladea es él.
    await page.waitForFunction(() => {
      const [a, b] = window.__trompo.r.lados;
      return !b.embiste && a.trompo.eje.y > 0.98 && b.trompo.eje.y < 0.95;
    });
    assert.ok((await mio(page)).aprieta, "el dedo sigue abajo");
  };
  const { embiste, aprieta } = await latiga(page, 150, 0, { antes, tras: 600 });
  assert.ok(embiste?.x > 0.9 && !aprieta, "contesta sin volver a tocar");
  await page.waitForFunction(() => !window.__trompo.r.lados[0].embiste);
}
/** Las pistas: salen cuando sirven y se quitan cuando ya te sale. */
async function pistas(page) {
  // Sale si el rival anda cerca, y a ratos: en cada vuelta se le acerca.
  await page.waitForFunction(() => {
    const [a, b] = window.__trompo.r.lados.map((l) => l.trompo);
    b.pos = { x: a.pos.x + (a.pos.x > 0 ? -9 : 9), y: b.pos.y, z: a.pos.z };
    return document.getElementById("consejo").textContent.includes("latigazo");
  });
  const van = () =>
    page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("trompo.pistas") ?? "{}").latigazo ?? 0,
    );
  // Dos que atinan y se la da por sabida. En una máquina lenta alguna se va.
  for (let i = 0; i < INTENTOS && (await van()) < 2; i++) {
    await firme(page);
    await acerca(page);
    await latiga(page, 150, 0);
    await page.waitForFunction(() => !window.__trompo.r.lados[0].embiste);
  }
  assert.equal(await van(), 2);
  // El vecino también ataca: la de mantener puede estar puesta.
  assert.doesNotMatch(await page.textContent("#consejo"), /latigazo con/);
}

export default async function patio(sitio) {
  // Con movimiento, como en un teléfono, y sin haber jugado nunca.
  const { page, cierra } = await pagina(sitio, {
    width: W,
    height: H,
    reducedMotion: "no-preference",
  });
  await alVecino(page);
  await page.click("#al-taller");
  await enPantalla(page, "taller");
  await page.click("#nombrar");
  // El trompo se queda: con su nombre.
  await page.getByLabel("¿Cómo se llama tu trompo?").fill("La Ñera 🌀");
  await page.keyboard.press("Enter");
  const semilla = () => page.evaluate(() => window.__trompo.pinta.semilla);
  const antes = await semilla();
  await page.reload();
  // Recargar te deja en la misma pantalla.
  await enPantalla(page, "taller");
  assert.equal(await page.textContent("#nombre-0"), "La Ñera");
  assert.equal(await semilla(), antes);
  await page.click("#taller .atras");
  await enPantalla(page, "vecino");
  await raspa(page, "va");

  for (let ronda = 0; ronda < 3; ronda++) {
    await fase(page, "lanza", "fin");
    if ((await page.evaluate(() => document.body.dataset.fase)) === "fin")
      break;
    await lanza(page, 10);
    await fase(page, "juega");
    if (!ronda) {
      await page.waitForFunction(
        () => document.getElementById("aviso").textContent === "",
      );
      await page.waitForFunction(() =>
        window.__trompo.r.lados.every(
          // Ya cayó: la punta anda cerca del piso, que en la orilla sube 4 cm.
          (l) => l.lanzado && l.trompo.pos.y - l.trompo.forma.cm < 4.5,
        ),
      );
      await page.screenshot({ path: "artifacts/ronda.png" });
      await firme(page);
      await pistas(page);
      await firme(page);
      await seOlvida(page);
      await firme(page);
      await planta(page);
      await firme(page);
      await contraataca(page);
      await firme(page);
      await chocala(page);
      await picada(page);
      await firme(page);
      await atina(page);
      await firme(page);
      // Al final: puede acabar la ronda.
      await embiste(page);
    }
    await fase(page, "acabo", "fin");
  }
  await fase(page, "fin");
  await page.screenshot({ path: "artifacts/fin.png" });
  assert.match(await page.textContent("#marcador"), /^(2 – [01]|[01] – 2)$/);
  await cierra();
}
