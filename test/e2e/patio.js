// Del taller a una partida completa, en un teléfono.
import assert from "node:assert/strict";

const W = 390;
const H = 844;
// El CI dibuja sin GPU: todo tarda más (ms).
const LENTO = 180000;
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
  await page.mouse.move(x + width / 2, y + height / 2 + 90, { steps: 3 });
  assert.deepEqual(await meta(), antes, "jalar no mueve la puntería");
  await page.mouse.up();
}

/** Los pone de pie y girando: aquí se prueba el dedo, no el aguante. */
const firme = (page) =>
  page.evaluate(() => {
    for (const { trompo: t } of window.__trompo.r.lados) {
      t.eje = { x: 0, y: 1, z: 0 };
      t.L = { x: 0, y: 380 * t.forma.giro, z: 0 };
    }
  });
const mio = (page) =>
  page.evaluate(() => {
    const { embiste, puede, enMano, aprieta } = window.__trompo.r.lados[0];
    return {
      embiste: embiste?.rumbo ?? null,
      mano: puede.mano,
      enMano,
      aprieta,
    };
  });
/** Un latigazo desde el centro. Cada evento lleva su hora (ms), así que dura lo
 * mismo en un CI lento. `antes` y
 * `enMedio` son lo que pasa mientras el dedo está abajo. */
async function latiga(page, dx, dy, { antes, enMedio } = {}) {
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
  await manda("mouseMoved", 0.5, 30);
  await manda("mouseMoved", 1, 60);
  await enMedio?.();
  await manda("mouseReleased", 1, 65);
  await cdp.detach();
}
/** Abre «¿Te rajas?» como el botón del teléfono, y espera a que se pinte. */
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
  await latiga(page, 150, 0, { enMedio: () => atras(page) });
  await sigue(page);
  assert.equal((await mio(page)).embiste, null, "el latigazo se olvida");
  const { x, y } = await page.locator("#h-mano").boundingBox();
  await page.mouse.move(x + 20, y + 20);
  await page.mouse.down();
  await page.mouse.move(W / 2, H * 0.55, { steps: 3 });
  await page.waitForSelector("#h-mano.sacando");
  await atras(page);
  assert.equal(await page.locator("#h-mano.sacando").count(), 0);
  await page.mouse.up();
  await sigue(page);
  assert.ok((await mio(page)).mano, "a la mano sigue sin gastarse");
}
async function embiste(page) {
  // Atorado: el reloj de «mantener» suena antes de que llegue el movimiento.
  const antes = () =>
    page.waitForFunction(() => window.__trompo.r.lados[0].aprieta);
  await latiga(page, 150, 0, { antes });
  const { embiste, aprieta } = await mio(page);
  assert.ok(embiste?.x > 0.9, "va hacia donde fue el dedo");
  assert.ok(!aprieta, "y ya no endereza");
  await page.screenshot({ path: "artifacts/embestida.png" });
}
/** De su recuadro a la mesa. */
async function aLaMano(page) {
  const { x, y } = await page.locator("#h-mano").boundingBox();
  await page.mouse.move(x + 20, y + 20);
  await page.mouse.down();
  await page.mouse.move(W / 2, H * 0.55, { steps: 3 });
  await page.mouse.up();
  await page.waitForSelector("#h-mano.gastada");
  await page.waitForFunction(() => window.__trompo.r.lados[0].trompo.dentro);
}

export default async function patio({ browser, url }) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.setDefaultTimeout(LENTO);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  await page.goto(url);
  await page.getByRole("button", { name: "Tu trompo" }).click();
  // El trompo se queda: con su nombre y sus piezas.
  await page.getByLabel("Tu trompo").fill("La Ñera 🌀");
  await page.keyboard.press("Enter");
  await page.getByText("clavo", { exact: true }).click();
  const semilla = () => page.evaluate(() => window.__trompo.pinta.semilla);
  const antes = await semilla();
  await page.reload();
  await page.waitForSelector("[data-fase=arma]");
  assert.equal(await page.inputValue("#nombre"), "La Ñera");
  assert.ok(await page.isChecked("input[value=clavo]"));
  assert.equal(await semilla(), antes);
  // Recargar te deja en la misma pantalla.
  await page.getByRole("button", { name: "Listo" }).click();
  await page.getByRole("button", { name: "Al patio" }).click();
  await page.getByText("novato", { exact: true }).click();
  await page.getByRole("button", { name: "Éntrale" }).click();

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
      await seOlvida(page);
      await firme(page);
      await aLaMano(page);
      await firme(page);
      // Al final: puede acabar la ronda.
      await embiste(page);
    }
    await fase(page, "acabo", "fin");
  }
  await fase(page, "fin");
  await page.screenshot({ path: "artifacts/fin.png" });
  assert.match(await page.textContent("#marcador"), /^(2 – [01]|[01] – 2)$/);
  await page.getByRole("button", { name: "Salir", exact: true }).click();
  await fase(page, "arma");
  assert.deepEqual(errores, []);
  await page.close();
}
