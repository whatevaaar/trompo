// Del taller a una partida completa, en un teléfono.
import assert from "node:assert/strict";

const W = 390;
const H = 844;
const fase = (page, ...f) =>
  page.waitForFunction((f) => f.includes(document.body.dataset.fase), f, {
    timeout: 180000,
  });
// Sube y jala de regreso, como la cuerda.
async function lanza(page, dx = 0) {
  await page.mouse.move(W / 2, H * 0.8);
  await page.mouse.down();
  await page.mouse.move(W / 2 + dx, H * 0.55, { steps: 6 });
  await page.mouse.move(W / 2 + dx, H * 0.72, { steps: 4 });
  await page.mouse.up();
}

export default async function patio({ browser, url }) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  await page.goto(url);
  await page.getByText("clavo", { exact: true }).click();
  await page.getByText("novato", { exact: true }).click();
  await page.screenshot({ path: "artifacts/taller.png" });
  await page.getByRole("button", { name: "Al patio" }).click();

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
        window.__trompo.r.lados.every((l) => l.lanzado && l.trompo.pos.y < 4),
      );
      await page.screenshot({ path: "artifacts/ronda.png" });
      // Un toque es el respingo: queda gastado.
      await page.mouse.click(W / 2, H * 0.8);
      await page.waitForSelector("#h-respingo.gastada");
    }
    await fase(page, "acabo", "fin");
  }
  await fase(page, "fin");
  await page.screenshot({ path: "artifacts/fin.png" });
  assert.match(await page.textContent("#marcador"), /^(2 – [01]|[01] – 2)$/);
  await page.mouse.click(W / 2, H / 3);
  await fase(page, "arma");
  assert.deepEqual(errores, []);
  await page.close();
}
