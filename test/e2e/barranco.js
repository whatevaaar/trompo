// La azotea sin bordo (ADR 0026): la marca no se queda en el vacío sin avisar,
// una caída se ve completa y pierde la ronda, y sigue la que sigue.
import assert from "node:assert/strict";

const W = 360;
const H = 640;
// El CI dibuja sin GPU: todo tarda más (ms).
const LENTO = 180000;
const fase = (page, ...f) =>
  page.waitForFunction((f) => f.includes(document.body.dataset.fase), f);
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/barranco-${que}.png` });

/** Con el dedo fuera de la losa, la marca se queda en la orilla. */
async function apunta(page) {
  await page.waitForFunction(() =>
    document.getElementById("consejo").textContent.includes("no hay bordo"),
  );
  await foto(page, "mesa");
  await page.mouse.move(W / 2, H * 0.5);
  await page.mouse.down();
  await page.mouse.move(W * 0.04, H * 0.85, { steps: 3 });
  await page.waitForFunction(() => {
    const { x, z } = window.__trompo.meta;
    return Math.hypot(x, z) > 21.9;
  });
  await foto(page, "marca");
  await page.mouse.move(W / 2, H * 0.59, { steps: 3 });
  await page.waitForFunction(() => {
    const { x, z } = window.__trompo.meta;
    return Math.hypot(x, z) < 12;
  });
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
/** Lo avienta al vacío, y anota hasta dónde llegó antes de desaparecer. */
async function avienta(page) {
  await page.evaluate(() => {
    const { r } = window.__trompo;
    const [{ trompo: t }] = r.lados;
    t.pos = { x: 16, y: t.forma.cm + 5, z: 17.6 };
    t.vel = { x: 95, y: 0, z: 105 };
    t.dentro = true;
    window.__fondo = 0;
    const mira = () => {
      window.__fondo = Math.min(window.__fondo, t.pos.y);
      if (t.dentro) requestAnimationFrame(mira);
    };
    mira();
  });
  await fase(page, "acabo");
  const { motivo, gana } = await page.evaluate(() => window.__trompo.r);
  assert.deepEqual([motivo, gana], ["caida", 1]);
  await page.waitForFunction(
    () => window.__trompo.r.lados[0].trompo.pos.y < -9,
  );
  await foto(page, "caida");
  await page.waitForFunction(() => !window.__trompo.r.lados[0].trompo.dentro);
  assert.ok((await page.evaluate(() => window.__fondo)) < -80);
}

export default async function barranco({ browser, url }) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.setDefaultTimeout(LENTO);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  await page.goto(`${url}?escenario=azotea`);
  await page.getByRole("button", { name: "A la azotea" }).click();
  await page.getByText("novato", { exact: true }).click();
  await page.getByRole("button", { name: "Éntrale" }).click();
  await fase(page, "lanza");
  await apunta(page);
  await jala(page);
  await avienta(page);
  await page.waitForFunction(() =>
    document.getElementById("aviso").textContent.includes("Se fue pa’ abajo"),
  );
  await foto(page, "remate");
  assert.equal(await page.textContent("#marcador"), "0 – 1");
  // Y sigue la otra, con los dos arriba.
  await fase(page, "lanza");
  await jala(page);
  await page.waitForFunction(() =>
    window.__trompo.r.lados.every((l) => l.lanzado && l.trompo.dentro),
  );
  const otra = await page.evaluate(() => window.__trompo.r);
  assert.ok(otra.mundo.relieve.filo);
  assert.deepEqual(errores, []);
  await page.close();
}
