// Los vecinos (ADR 0027): se presentan, un toque los adelanta, ponen cara según
// la pelea y no dejan nada en la tarjeta de video.
import assert from "node:assert/strict";
import { cuenta } from "./caja.js";

// El CI dibuja sin GPU: todo tarda más (ms).
const LENTO = 180000;
const VECINOS = {
  patio: ["Chícharo", "Doña Aguja"],
  carpinteria: ["Don Clavo"],
  cancha: ["Chispa", "El Cuete", "La Seño"],
  azotea: ["Paloma"],
};
const fase = (page, f) =>
  page.waitForFunction((f) => document.body.dataset.fase === f, f);
const paso = (page, p) =>
  page.waitForFunction((p) => window.__trompo.careo.como().paso === p, p);
const cara = (page, c) =>
  page.waitForFunction((c) => window.__trompo.careo.como().cara === c, c);
const nombre = (page) => page.textContent("#nombre-1");
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/vecinos-${que}.png` });
const tapado = (page) =>
  page.waitForFunction(() => document.getElementById("telon").hidden);

async function juega(page, lugar) {
  await page.evaluate((id) => window.__trompo.lugar.cambia(id), lugar);
  await page.press("#jugar", "Enter");
  await fase(page, "lanza");
}
async function sale(page) {
  await page.locator("#salir").click();
  await page.getByRole("button", { name: "Salir", exact: true }).click();
  await fase(page, "arma");
  await page.locator("#jugar").waitFor();
  assert.ok(await page.locator("#retrato").isHidden(), "en el menú no está");
}
/** Se queda en grande sin que la partida corra, y se va solo a su lugar. */
async function sePresenta(page) {
  await juega(page, "patio");
  await tapado(page);
  assert.equal(await nombre(page), "Chícharo");
  assert.deepEqual(
    await page.evaluate(() => {
      const { careo, r } = window.__trompo;
      return [careo.como().paso, r.mundo.t];
    }),
    ["llega", 0],
    "mientras se presenta, nadie lanza",
  );
  const grande = await page.locator("#retrato").boundingBox();
  await foto(page, "llega");
  await paso(page, "puesto");
  const chico = await page.locator("#retrato").boundingBox();
  assert.ok(grande.width > 2.5 * chico.width);
  const suNombre = await page.locator(".lado").nth(1).boundingBox();
  assert.ok(chico.y > suNombre.y, "cuelga de su nombre");
  // Cabe, y el aviso no le pasa por encima.
  const { width } = page.viewportSize();
  assert.ok(chico.x + chico.width <= width);
  const aviso = await page.locator("#aviso").boundingBox();
  assert.ok(aviso.x + aviso.width <= chico.x, "el aviso va en su carril");
  await foto(page, "puesto");
}
/** El toque que lo adelanta ya jala la cuerda: no se pierde. */
async function seAdelanta(page) {
  await juega(page, "cancha");
  await tapado(page);
  await paso(page, "llega");
  const { x, y, width, height } = await page.locator("#cuerda").boundingBox();
  const [a, b] = [x + width / 2, y + height / 2];
  await page.mouse.move(a, b);
  await page.mouse.down();
  assert.notEqual(
    await page.evaluate(() => window.__trompo.careo.como().paso),
    "llega",
  );
  await page.mouse.move(a, b + 90, { steps: 3 });
  await page.mouse.up();
  await fase(page, "juega");
}
/** Con la ronda detenida se le hace pasar de todo. */
async function reacciona(page) {
  const siente = (s) =>
    page.evaluate((s) => window.__trompo.careo.siente(s), s);
  await siente({ que: "picada", lado: 1, como: "avisa" });
  await cara(page, "trama");
  await siente({ que: "marca", lado: 1, lugar: "cuerpo" });
  await cara(page, "golpe");
  await foto(page, "golpe");
  await page.waitForFunction(() => window.__trompo.r.lados[1].lanzado);
  for (const [gana, como] of [
    [0, "pierde"],
    [1, "gana"],
  ]) {
    // Al que pierde se le acaba el giro.
    await page.waitForFunction((pierde) => {
      const { r } = window.__trompo;
      if (r.gana !== null) return true;
      if (!r.lados.every((l) => l.lanzado)) return false;
      const { L } = r.lados[pierde].trompo;
      L.x = L.y = L.z = 0;
      return false;
    }, 1 - gana);
    await cara(page, como);
    await page.waitForFunction(() =>
      ["acabo", "fin"].includes(document.body.dataset.fase),
    );
    await foto(page, como);
    if (gana) break;
    // La ronda que sigue empieza sin otra presentación.
    await page.waitForFunction(() => window.__trompo.r.gana === null);
    assert.equal(
      await page.evaluate(() => window.__trompo.careo.como().paso),
      "puesto",
    );
    await cara(page, "reposo");
    await page.waitForFunction(() => {
      const { lados } = window.__trompo.r;
      return lados[1].lanzado || document.body.dataset.fase === "lanza";
    });
    const { x, y } = await page.locator("#cuerda").boundingBox();
    await page.mouse.move(x + 46, y + 46);
    await page.mouse.down();
    await page.mouse.move(x + 46, y + 136, { steps: 3 });
    await page.mouse.up();
  }
}
/** Lo que queda en la tarjeta de video, ya que deja de cambiar: las líneas de aire
 * de tu trompo se turnan para descansar, y cada una sube la primera vez que se ve. */
const gasto = (page) =>
  page.evaluate(async () => {
    const IGUALES = 12;
    let [antes, iguales] = ["", 0];
    while (iguales < IGUALES) {
      await new Promise(requestAnimationFrame);
      const va = JSON.stringify(window.__gasta);
      iguales = va === antes ? iguales + 1 : 0;
      antes = va;
    }
    return JSON.parse(antes);
  });
/** Por turnos, y cambiar de rival no junta nada en la tarjeta de video. */
async function noJunta(page) {
  const vuelta = async () => {
    for (const [lugar, suyos] of Object.entries(VECINOS))
      for (const quien of suyos) {
        await juega(page, lugar);
        assert.ok(suyos.includes(await nombre(page)), quien);
        await tapado(page);
        await paso(page, "llega");
        await page.mouse.click(180, 330);
        await paso(page, "puesto");
        await sale(page);
      }
    return gasto(page);
  };
  await vuelta();
  const antes = await vuelta();
  assert.equal(antes.contextos, 1);
  assert.deepEqual(await vuelta(), antes);
}
export default async function vecinos({ browser, url }) {
  const errores = [];
  const abre = async (o) => {
    const page = await browser.newPage(o);
    page.setDefaultTimeout(LENTO);
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
    await page.addInitScript(cuenta);
    await page.goto(url);
    await fase(page, "arma");
    return page;
  };
  const viewport = { width: 360, height: 640 };
  const page = await abre({ viewport, deviceScaleFactor: 2 });
  await sePresenta(page);
  await sale(page);
  await seAdelanta(page);
  await reacciona(page);
  await page.close();

  // Con menos movimiento: en grande, y luego en su lugar, sin viaje.
  const calma = await abre({ viewport, reducedMotion: "reduce" });
  await juega(calma, "azotea");
  await paso(calma, "llega");
  assert.equal(await nombre(calma), "Paloma");
  await calma.mouse.click(180, 330);
  assert.deepEqual(
    await calma.evaluate(() => {
      const e = document.getElementById("retrato");
      return [window.__trompo.careo.como().paso, e.getAnimations().length];
    }),
    ["puesto", 0],
  );
  await sale(calma);
  await noJunta(calma);
  await calma.close();
  assert.deepEqual(errores, []);
}
