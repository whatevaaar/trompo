// La azotea sin bordo (ADR 0026): caben uno o dos, la marca no se queda en el vacío sin avisar,
// una caída se ve completa y pierde la ronda, y sigue la que sigue.
import assert from "node:assert/strict";
import {
  aLaRapida,
  boton,
  cabe,
  cuadros,
  entra,
  jala,
  raspa,
} from "./comunes.js";

const W = 360;
const H = 640;
const fase = (page, ...f) =>
  page.waitForFunction((f) => f.includes(document.body.dataset.fase), f);
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/barranco-${que}.png` });

/** Si ibas contra dos, ahí también te tocan dos; se quita a uno y queda Paloma. */
async function escoge(page) {
  await aLaRapida(page, { donde: "patio", dos: true });
  assert.match(await page.textContent("#contra"), /^Contra .+ y .+$/);
  await page.check("[name=donde][value=azotea]");
  await page.waitForFunction(() => window.__trompo.lugar.cual() === "azotea");
  assert.equal(await page.textContent("#contra"), "Contra Paloma y La Seño");
  const van = () => page.evaluate(() => window.__trompo.r.lados.length);
  assert.equal(await van(), 3);
  await cuadros(page, 3);
  await cabe(page, "los tres en la Azotea");
  await foto(page, "contra-dos");
  await boton(page, "Quitar a uno").click();
  assert.equal(await van(), 2);
  assert.equal(await page.textContent("#contra"), "Contra Paloma");
  await cuadros(page, 3);
  await cabe(page, "la Azotea");
  await page.check("[name=nivel][value=novato]");
  await foto(page, "rapida");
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

export default async function barranco(sitio) {
  const { page, cierra } = await entra(sitio, W, H, {
    reducedMotion: "no-preference",
  });
  await escoge(page);
  await raspa(page, "juega-rapida");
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
  await cierra();
}
