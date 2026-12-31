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

// Muy lento, un toque puede llegar como «mantener»: se repite, como cualquiera.
async function respinga(page) {
  const gastada = page.locator("#h-respingo.gastada");
  for (let i = 0; i < 8 && !(await gastada.count()); i++) {
    await page.mouse.click(W / 2, H * 0.8);
    await gastada.waitFor({ timeout: 3000 }).catch(() => {});
  }
  assert.equal(await gastada.count(), 1, "el respingo se gasta");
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
          // Ya cayó: la punta anda cerca del hoyito, que en la orilla sube 2 cm.
          (l) => l.lanzado && l.trompo.pos.y - l.trompo.forma.cm < 2.5,
        ),
      );
      await page.screenshot({ path: "artifacts/ronda.png" });
      // Un toque es el respingo: queda gastado.
      await respinga(page);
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
