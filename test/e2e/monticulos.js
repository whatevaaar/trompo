// Los montones de la Carpintería (ADR 0033): se avisan al escogerla, la marca se
// amolda a ellos y la cima suelta a quien se sube.
import assert from "node:assert/strict";

// El CI dibuja sin GPU: todo tarda más (ms).
const LENTO = 180000;
// La marca va así de arriba del dedo (px).
const ALZA = 56;
const fase = (page, f) =>
  page.waitForFunction((f) => document.body.dataset.fase === f, f);
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/monticulos-${que}.png` });

async function escoge(page) {
  await page.click("#a-reta");
  await page.waitForSelector("#reta.lista");
  const suya = page.getByRole("radio", { name: "Carpintería", exact: true });
  await suya.click();
  const dice = await suya.getAttribute("aria-describedby");
  assert.equal(
    await page.textContent(`#${dice}`),
    "Con montones: la subida frena",
  );
  // Quieto, ya abierta la caja: cabe en la pantalla.
  await page.waitForFunction(() => {
    const m = window.__trompo.cerillera.marco("aviso");
    const antes = window.__antes;
    window.__antes = m?.y;
    const cabe =
      m && m.x >= 0 && m.x + m.w <= innerWidth && m.y + m.h <= innerHeight;
    return cabe && Math.abs(m.y - antes) < 0.01;
  });
  await foto(page, "reta");
  await page.getByRole("radio", { name: "novato", exact: true }).click();
  await page.getByRole("button", { name: "Éntrale" }).press("Enter");
  await fase(page, "lanza");
}
/** Se apunta a la cima que se ve, y ahí queda la marca. */
async function apunta(page) {
  const en = await page.evaluate(() => {
    const { r, linea } = window.__trompo;
    const [, m] = r.mundo.relieve.montones;
    const alto = (m.x ** 2 + m.z ** 2) / 200 + m.alto;
    // El pixel cuya línea pasa más cerca de la cima.
    let mejor = { lejos: Infinity };
    for (let x = 0; x < innerWidth; x += 2)
      for (let y = 0; y < innerHeight; y += 2) {
        const { de, hacia } = linea(x, y);
        const k = (alto - de.y) / hacia.y;
        const lejos = Math.hypot(
          de.x + k * hacia.x - m.x,
          de.z + k * hacia.z - m.z,
        );
        if (k > 0 && lejos < mejor.lejos) mejor = { x, y, lejos };
      }
    return { ...mejor, m };
  });
  await page.mouse.move(en.x, en.y + ALZA);
  await page.mouse.down();
  await page.waitForFunction(({ m }) => {
    const { x, z } = window.__trompo.meta;
    return Math.hypot(x - m.x, z - m.z) < m.radio;
  }, en);
  await foto(page, "marca");
  await page.mouse.up();
}
async function jala(page) {
  const { x, y, width, height } = await page.locator("#cuerda").boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2, y + height / 2 + 90, { steps: 3 });
  await page.mouse.up();
  await fase(page, "juega");
}
/** Parado casi en la cima, la pendiente se lo lleva. */
async function resbala(page) {
  await page.evaluate(() => {
    const { r } = window.__trompo;
    const [m] = r.mundo.relieve.montones;
    const [{ trompo: t }] = r.lados;
    const y = (m.x ** 2 + m.z ** 2) / 200 + m.alto + t.forma.cm;
    t.pos = { x: m.x + 0.3, y, z: m.z };
    t.vel = { x: 0, y: 0, z: 0 };
  });
  await foto(page, "cima");
  await page.waitForFunction(() => {
    const { r } = window.__trompo;
    const [m] = r.mundo.relieve.montones;
    const { x, z } = r.lados[0].trompo.pos;
    return Math.hypot(x - m.x, z - m.z) > m.radio;
  });
}

export default async function monticulos({ browser, url }) {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  page.setDefaultTimeout(LENTO);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  await page.goto(url);
  await escoge(page);
  await apunta(page);
  await jala(page);
  await resbala(page);
  assert.deepEqual(errores, []);
  await page.close();
}
