// La app instalada (ADR 0028): se juega sin internet, una versión nueva reemplaza
// a la anterior sin cortar la partida, un service worker se puede retirar y la
// invitación sale una sola vez.
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import * as esbuild from "esbuild";
import {
  enPantalla,
  juega,
  juegaRapida,
  LENTO,
  sale,
  VIEJA,
} from "./comunes.js";

const TIPOS = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const enFase = (page, f) => page.waitForSelector(`[data-fase=${f}]`);
const lista = async (page) => {
  await page.waitForSelector("[data-pantalla=inicio]");
  await enFase(page, "arma");
};
const cajas = (page) => page.evaluate(() => caches.keys());
const version = (page) =>
  page.evaluate(() => document.documentElement.dataset.version);
const guardada = (page, v) =>
  page.waitForFunction(
    async (v) =>
      (await caches.keys()).join() === `trompo-${v}` &&
      (await navigator.serviceWorker.getRegistration())?.active?.state ===
        "activated",
    v,
  );
/** Gana la partida de una vez, sin pelearla. */
async function gana(page) {
  await page.evaluate(() => {
    window.__trompo.p.marcador = [1, 1];
    window.__trompo.r.gana = 0;
  });
  await enFase(page, "fin");
}
/** Un sitio que se puede apagar y volver a publicar. */
async function publica() {
  const sitio = new Map();
  for (const f of fs.readdirSync("dist"))
    sitio.set(`/${f}`, fs.readFileSync(path.join("dist", f)));
  const pedidos = [];
  let cortada = false;
  const servidor = http.createServer((req, res) => {
    if (cortada) return req.socket.destroy();
    const { pathname } = new URL(req.url, "http://x");
    const ruta = pathname === "/" ? "/index.html" : pathname;
    pedidos.push(ruta);
    if (!sitio.has(ruta)) return res.writeHead(404).end();
    const conHuella = /-[A-Z0-9]{8}\./.test(ruta);
    res.setHeader("Content-Type", TIPOS[path.extname(ruta)]);
    res.setHeader(
      "Cache-Control",
      conHuella ? "max-age=31536000, immutable" : "no-cache",
    );
    res.end(sitio.get(ruta));
  });
  await new Promise((ok) => servidor.listen(0, ok));
  const cambia = (ruta, de, a) =>
    sitio.set(ruta, sitio.get(ruta).toString().replaceAll(de, a));
  return {
    url: `http://localhost:${servidor.address().port}/`,
    sitio,
    pedidos,
    cierra: () => servidor.close(),
    /** Playwright no le corta la red al service worker que busca versiones: la
     * corta el sitio. */
    corta: (si) => (cortada = si),
    /** La misma app con otra huella y otro nombre de archivo. */
    otraVersion(de, a) {
      const juego = [...sitio.keys()].find((r) => /^\/patio-.*\.js$/.test(r));
      const nuevo = `/patio-${a}.js`;
      sitio.set(nuevo, sitio.get(juego));
      sitio.delete(juego);
      for (const ruta of ["/index.html", "/sw.js"]) {
        cambia(ruta, juego.slice(1), nuevo.slice(1));
        cambia(ruta, de, a);
      }
    },
  };
}
/** `yaGano`: con la rápida abierta. */
async function abre(browser, mas = {}, yaGano = false) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    ...mas,
  });
  context.setDefaultTimeout(LENTO);
  // La apertura tiene su propio recorrido.
  await context.addInitScript(() =>
    localStorage.setItem("trompo.apertura", "1"),
  );
  if (yaGano)
    await context.addInitScript((ficha) => {
      if (localStorage.getItem("trompo.mio")) return;
      localStorage.setItem("trompo.mio", ficha);
      localStorage.setItem("trompo.cuadra", "1");
    }, JSON.stringify(VIEJA));
  const page = await context.newPage();
  return { context, page };
}

async function sinInternet(browser) {
  const casa = await publica();
  const { context, page } = await abre(browser);
  const malas = [];
  page.on("pageerror", (e) => malas.push(e.message));
  await page.goto(casa.url);
  await lista(page);
  await guardada(page, await version(page));
  casa.corta(true);
  await context.setOffline(true);
  casa.pedidos.length = 0;
  await page.reload();
  await lista(page);
  // Con su letra y su estampa, no con las de reserva.
  assert.ok(await page.evaluate(() => document.fonts.check('20px "Chango"')));
  // También lo que baja aparte: los vecinos y el taller.
  await juega(page);
  await page.waitForFunction(
    () => window.__trompo.careo.como().paso !== "nadie",
  );
  await gana(page);
  // El trompo que te dan también baja aparte.
  await page.click("#otra-vez");
  await enPantalla(page, "estreno");
  await page.waitForFunction(() => window.__trompo.pinta.modelo === "grillo");
  await page.keyboard.press("Escape");
  await enPantalla(page, "cuadra");
  await page.press("#vamos", "Enter");
  await enPantalla(page, "vecino");
  await page.click("#al-taller");
  await page.waitForSelector("#taller .carta");
  await page.click("#a-pintura");
  await page.waitForSelector("#pintura .opcion-pinta");
  // Con internet, la página se vuelve a pedir.
  casa.corta(false);
  await context.setOffline(false);
  await page.reload();
  await enFase(page, "arma");
  assert.ok(casa.pedidos.includes("/index.html"));
  assert.ok(!casa.pedidos.some((r) => r.startsWith("/patio-")));
  assert.deepEqual(malas, []);
  await context.close();
  casa.cierra();
}

async function versionNueva(browser) {
  const casa = await publica();
  const { context, page } = await abre(browser, {}, true);
  await page.goto(casa.url);
  await lista(page);
  const primera = await version(page);
  await guardada(page, primera);

  // Al abrir de nuevo ya es la nueva, y no queda nada de la anterior.
  casa.otraVersion(primera, "SEGUNDA2");
  await page.reload();
  assert.equal(await version(page), "SEGUNDA2");
  await guardada(page, "SEGUNDA2");

  // Sale otra a media partida: se guarda, pero la partida sigue.
  await lista(page);
  await juegaRapida(page);
  await page.evaluate(() => (window.sigue = true));
  casa.otraVersion("SEGUNDA2", "TERCERA3");
  await page.evaluate(async () =>
    (await navigator.serviceWorker.getRegistration()).update(),
  );
  await guardada(page, "TERCERA3");
  await gana(page);
  await page.click("#otra-vez");
  await enFase(page, "lanza");
  assert.ok(await page.evaluate(() => window.sigue));
  assert.equal(await version(page), "SEGUNDA2");
  // Entra al regresar al menú, sin que nadie haga nada.
  await gana(page);
  await page.click("#a-inicio");
  await page.waitForFunction(
    () => document.documentElement.dataset.version === "TERCERA3",
  );
  await lista(page);
  assert.deepEqual(await cajas(page), ["trompo-TERCERA3"]);

  // El retiro (`SIN_CONEXION = false`): no queda service worker ni guardado, y
  // se sigue jugando.
  const { outputFiles } = await esbuild.build({
    entryPoints: ["src/app/retiro.js"],
    bundle: true,
    write: false,
  });
  casa.sitio.set("/sw.js", Buffer.from(outputFiles[0].contents));
  await page.reload();
  await page.waitForFunction(
    async () =>
      !(await caches.keys()).length &&
      !(await navigator.serviceWorker.getRegistrations()).length,
  );
  await lista(page);
  await juega(page);
  await context.close();
  casa.cierra();
}

/** Como avisa Chrome que la app se puede instalar. */
const ofrece = (page) =>
  page.evaluate(() => {
    const e = new Event("beforeinstallprompt", { cancelable: true });
    e.prompt = async () => (window.pidio = true);
    dispatchEvent(e);
    return e.defaultPrevented;
  });
const papelito = (page) => page.locator("#invita");
/** Se lee completo y no se sale. */
async function cabe(page, donde) {
  const mal = await page.evaluate(() => {
    const r = document.getElementById("invita").getBoundingClientRect();
    const fuera = r.top < 0 || r.left < 0;
    return [
      (fuera || r.right > innerWidth || r.bottom > innerHeight) && "se sale",
      ...[...document.querySelectorAll("#invita button")]
        .filter((b) => b.checkVisibility() && b.offsetHeight < 44)
        .map((b) => `${b.id}: chico`),
    ].filter(Boolean);
  });
  assert.deepEqual(mal, [], donde);
}
async function invitacion(browser, url) {
  const android = await abre(browser, {}, true);
  const { page } = android;
  await page.goto(url);
  await lista(page);
  assert.ok(await ofrece(page), "el navegador no invita por su cuenta");
  assert.ok(!(await papelito(page).isVisible()), "sin jugar no invita");
  await juegaRapida(page);
  assert.ok(!(await papelito(page).isVisible()), "a media partida no invita");
  await gana(page);
  assert.ok(!(await papelito(page).isVisible()), "ni encima de cómo quedó");
  await sale(page);
  await papelito(page).waitFor();
  for (const [nombre, width, height] of [
    ["390x844", 390, 844],
    ["360x640", 360, 640],
    ["acostado", 844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await cabe(page, nombre);
    await page.screenshot({ path: `artifacts/invita-android-${nombre}.png` });
  }
  await page.getByRole("button", { name: "Me lo llevo" }).click();
  assert.ok(await page.evaluate(() => window.pidio));
  assert.ok(!(await papelito(page).isVisible()));
  // Una vez y ya: ni en la siguiente partida ni al volver a abrir.
  for (const otra of [false, true]) {
    if (otra) await page.reload();
    await lista(page);
    await ofrece(page);
    await juegaRapida(page);
    await gana(page);
    await sale(page);
    assert.ok(!(await papelito(page).isVisible()));
  }
  await android.context.close();

  const iphone = await abre(
    browser,
    { userAgent: IPHONE, hasTouch: true },
    true,
  );
  await iphone.page.goto(url);
  await lista(iphone.page);
  // Lo que enseña mientras abre.
  assert.equal(
    await iphone.page.locator("link[rel=apple-touch-startup-image]").count(),
    1,
  );
  await juegaRapida(iphone.page);
  await gana(iphone.page);
  await sale(iphone.page);
  await papelito(iphone.page).getByText("Agregar a inicio").waitFor();
  await cabe(iphone.page, "iPhone");
  await iphone.page.screenshot({ path: "artifacts/invita-iphone.png" });
  await iphone.page.getByRole("button", { name: "Ya vi" }).click();
  assert.ok(!(await papelito(iphone.page).isVisible()));
  await iphone.context.close();
}

/** Ya instalada no invita, respeta la muesca y su «atrás» es el del camino. */
async function instalada(browser, url) {
  const { context, page } = await abre(browser, {}, true);
  const cdp = await context.newCDPSession(page);
  // Chromium no deja fingir `display-mode`: se finge lo que dice un iPhone.
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "standalone", { value: true }),
  );
  const orillas = { top: 59, bottom: 34 };
  await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: orillas });
  await page.goto(url);
  await lista(page);
  const libre = async (donde) => {
    // La hoja sube al entrar: se mide donde se queda.
    await page.waitForFunction(() =>
      [...document.querySelectorAll(".pie, #fin, .paso")].every(
        (e) => !e.getAnimations().length,
      ),
    );
    const mal = await page.evaluate(
      ({ top, bottom }) =>
        // La calle se recorre: cuenta ella, no cada casa.
        [
          ...document.querySelectorAll(
            "button:not(.paso), #camino, header > *, #consejo",
          ),
        ]
          .filter((e) => e.checkVisibility({ visibilityProperty: true }))
          .map((e) => [e.id, e.getBoundingClientRect()])
          .filter(
            ([, r]) =>
              r.width && (r.top < top || r.bottom > innerHeight - bottom),
          )
          .map(([id, r]) => `${id} ${r.top} ${r.bottom}`),
      orillas,
    );
    assert.deepEqual(mal, [], donde);
    await page.screenshot({ path: `artifacts/orillas-${donde}.png` });
  };
  await libre("inicio");
  // En Inicio no hay nada atrás: el sistema cierra la app.
  const hondo = () => page.evaluate(() => history.state.hondo);
  assert.equal(await hondo(), 0);
  await page.click("#a-tesoros");
  await page.waitForFunction(() => history.state.hondo === 1);
  await page.waitForSelector("#pista:not(:empty)");
  await libre("tesoros");
  await page.evaluate(() => history.back());
  await lista(page);
  await page.click("#a-cuadra");
  await libre("cuadra");
  await page.evaluate(() => history.back());
  await lista(page);
  await juega(page);
  await libre("partida");
  await page.evaluate(() => history.back());
  await page.getByRole("dialog", { name: "¿Te vas?" }).waitFor();
  await page.getByRole("button", { name: "Seguir" }).click();
  await ofrece(page);
  await gana(page);
  await libre("fin");
  await page.evaluate(() => history.back());
  await lista(page);
  await page.waitForFunction(() => history.state.hondo === 0);
  assert.ok(!(await papelito(page).isVisible()), "ya está instalada");
  await context.close();
}

export default async function instalable({ browser, url }) {
  await sinInternet(browser);
  await versionNueva(browser);
  await invitacion(browser, url);
  await instalada(browser, url);
}
