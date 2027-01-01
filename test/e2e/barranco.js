// La azotea sin bordo (ADR 0026): se avisa al escogerla, la marca no se queda en el vacío sin avisar,
// una caída se ve completa y pierde la ronda, y sigue la que sigue.
import assert from "node:assert/strict";

const W = 360;
const H = 640;
const CON_BARRA = 560;
// El CI dibuja sin GPU: todo tarda más (ms).
const LENTO = 180000;
const fase = (page, ...f) =>
  page.waitForFunction((f) => f.includes(document.body.dataset.fase), f);
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/barranco-${que}.png` });

/** Al escogerla se lee que no hay bordo, y también se oye. */
async function escoge(page) {
  await page.click("#a-reta");
  await page.waitForSelector("#reta.lista");
  const marco = () =>
    page.evaluate(() => window.__trompo.cerillera.marco("aviso"));
  assert.equal(await marco(), null);
  const azotea = page.getByRole("radio", { name: "Azotea", exact: true });
  await azotea.click();
  const dice = await azotea.getAttribute("aria-describedby");
  assert.equal(
    await page.textContent(`#${dice}`),
    "Sin bordo: si te caes, pierdes",
  );
  // Quieto, ya abierta la caja: cabe, y no le quita el dedo a nada.
  await page.waitForFunction(() => {
    const m = window.__trompo.cerillera.marco("aviso");
    const antes = window.__antes;
    window.__antes = m?.y;
    return m && Math.abs(m.y - antes) < 0.01;
  });
  await foto(page, "reta");
  // También con la barra del navegador puesta.
  for (const alto of [CON_BARRA, H]) {
    await page.setViewportSize({ width: W, height: alto });
    await page.waitForFunction((alto) => {
      const m = window.__trompo.cerillera.marco("aviso");
      return m.x >= 0 && m.x + m.w <= innerWidth && m.y + m.h <= alto;
    }, alto);
    await foto(page, `reta-${alto}`);
  }
  // Se vuelve a quedar quieto.
  await page.waitForFunction(() => {
    const { y } = window.__trompo.cerillera.marco("aviso");
    const antes = window.__antes;
    window.__antes = y;
    return y > innerHeight * 0.8 && Math.abs(y - antes) < 0.01;
  });
  const m = await marco();
  const encima = await page.evaluate(({ x, y, w, h }) => {
    const e = document.elementFromPoint(x + w / 2, y + (h * 3) / 4);
    return e?.closest("button, input")?.id ?? "";
  }, m);
  assert.equal(encima, "");
}
/** Con el dedo fuera de la losa, la marca se queda en la orilla. */
async function apunta(page) {
  await page.waitForFunction(() =>
    document.getElementById("consejo").textContent.includes("no hay bordo"),
  );
  // Paloma se presenta y se va a su lugar; la pista se lee antes de lanzar.
  await page.waitForFunction(
    () => window.__trompo.careo.como().paso === "puesto",
  );
  const cajas = ["#consejo", "#retrato", "#cuerda", "#aviso"].map((id) =>
    page.locator(id).boundingBox(),
  );
  const [pista, ...otras] = await Promise.all(cajas);
  assert.ok(pista?.height && pista.y + pista.height <= H);
  for (const o of otras)
    assert.ok(
      o && (o.y + o.height <= pista.y || o.y >= pista.y + pista.height),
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
/** Lo que se le ve a Paloma en la cara. */
const cara = (page, c) =>
  page.waitForFunction((c) => window.__trompo.careo.como().cara === c, c);
/** Ahora se va el de ella: primero el susto y luego la de perder. */
async function seVaElSuyo(page) {
  await page.evaluate(() => {
    const [, { trompo: t }] = window.__trompo.r.lados;
    t.pos = { x: 16, y: t.forma.cm + 5, z: -17.6 };
    t.vel = { x: 95, y: 0, z: -105 };
  });
  await page.waitForFunction(() => window.__trompo.r.motivo === "caida");
  assert.equal(await page.evaluate(() => window.__trompo.r.gana), 0);
  await cara(page, "apuro");
  await foto(page, "paloma");
  await cara(page, "pierde");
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
  await page.goto(url);
  await escoge(page);
  await page.getByRole("radio", { name: "novato", exact: true }).click();
  await page.getByRole("button", { name: "Éntrale" }).press("Enter");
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
  await seVaElSuyo(page);
  assert.deepEqual(errores, []);
  await page.close();
}
