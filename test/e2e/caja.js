// La caja de Tesoros (ADR 0021): abrir, girar, acomodar con y sin arrastrar,
// que se quede así al recargar, «atrás», y aguantar sin contexto WebGL.
import assert from "node:assert/strict";

const TAMANOS = [
  ["360x640", 360, 640],
  ["390x844", 390, 844],
  ["acostado", 844, 390],
  ["acostado-chico", 640, 360],
];
// Lo mínimo que se toca con el dedo (px).
const DEDO = 44;
// El CI dibuja sin GPU: todo tarda más (ms).
const LENTO = 180000;
const MIA = {
  v: 1,
  semilla: 7,
  nombre: "Doña Mari",
  elige: { punta: "clavo", cuerpo: "alto", cabeza: "domo" },
};
/** @type {(a: number, b: number) => number} */
const orden = (a, b) => a - b;
const INICIAL = [0, 1, -1, -1, 2, 3, 4, -1, 5, 6, 7, -1];

const boton = (page, name) => page.getByRole("button", { name, exact: true });
const lugar = (page, n) => page.locator("#lugares button").nth(n - 1);
const caja = (page) => page.getByRole("dialog", { name: "Tesoros" });
const atras = (page) => page.evaluate(() => history.back());
const hondo = (page, n) =>
  page.waitForFunction((n) => history.state.hondo === n, n);
const enfocado = (page, id) =>
  page.waitForFunction((id) => document.activeElement.id === id, id);
const enLugar = (page, n) =>
  page.waitForFunction(
    (n) =>
      document.activeElement ===
      document.querySelectorAll("#lugares button")[n - 1],
    n,
  );
const lista = (page) => page.waitForSelector("#joyero[aria-busy=false]");
const nombres = (page) =>
  page
    .locator("#lugares button")
    .evaluateAll((b) => b.map((e) => e.ariaLabel.split(",")[0]));
const guardado = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("trompo.tesoros.1")));
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/caja-${que}.png` });
/** Lo que se ve en un lienzo: cuánta tinta tiene y un resumen del dibujo. */
const dibujo = (lienzo) =>
  lienzo.evaluate((c) => {
    const { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
    let lleno = 0;
    let suma = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3]) lleno++;
      suma = (suma * 31 + data[i] + data[i + 1] + data[i + 2]) % 1e9;
    }
    return { lleno: lleno / (c.width * c.height), suma };
  });
/** Espera a que el trompo de cerca esté pintado, y distinto de `antes`. */
async function deCerca(page, antes = 0) {
  const lienzo = page.locator("#pieza canvas");
  await page.waitForFunction(() => {
    const c = document.querySelector("#pieza canvas");
    const m = c.width / 2;
    return c.getContext("2d").getImageData(m, m, 1, 1).data[3];
  });
  let d = await dibujo(lienzo);
  while (d.suma === antes) {
    await page.evaluate(() => new Promise(requestAnimationFrame));
    d = await dibujo(lienzo);
  }
  return d.suma;
}

/** Lo que se toca cabe, tiene buen tamaño y nadie lo tapa. */
async function cabe(page, donde) {
  const mal = await page.evaluate((min) => {
    const abre = [...document.querySelectorAll("dialog[open]")].at(-1);
    const mal = [];
    for (const e of (abre ?? document).querySelectorAll("button, h2, #pista")) {
      const r = e.getBoundingClientRect();
      if (!r.width) continue;
      const quien = e.ariaLabel || e.textContent;
      if (e.matches("button") && (r.width < min || r.height < min))
        mal.push(`${quien}: chico`);
      if (
        r.left < 0 ||
        r.top < 0 ||
        r.right > innerWidth ||
        r.bottom > innerHeight
      )
        mal.push(`${quien}: se sale`);
      const en = document.elementFromPoint(
        (r.left + r.right) / 2,
        (r.top + r.bottom) / 2,
      );
      if (!e.contains(en)) mal.push(`${quien}: tapado`);
    }
    if (abre && abre.scrollHeight > abre.clientHeight) mal.push("no cabe");
    return mal;
  }, DEDO);
  assert.deepEqual(mal, [], donde);
}
async function tamanos(page) {
  for (const [nombre, width, height] of TAMANOS) {
    await page.setViewportSize({ width, height });
    await boton(page, "Tesoros").waitFor();
    await cabe(page, `inicio ${nombre}`);
    await foto(page, `inicio-${nombre}`);
    await boton(page, "Tesoros").click();
    await lista(page);
    await cabe(page, `caja ${nombre}`);
    await foto(page, nombre);
    await lugar(page, 7).click();
    await deCerca(page);
    await cabe(page, `pieza ${nombre}`);
    await foto(page, `pieza-${nombre}`);
    await boton(page, "Guardar").click();
    await boton(page, "Volver").click();
    await caja(page).waitFor({ state: "hidden" });
  }
  await page.setViewportSize({ width: 390, height: 844 });
}

/** Las ocho fotos salen, y de cerca se gira con el dedo y con las flechas. */
async function gira(page) {
  await boton(page, "Tesoros").click();
  await lista(page);
  const fotos = page.locator("#lugares canvas");
  assert.equal(await fotos.count(), 8);
  const vistas = await Promise.all(
    [...Array(8).keys()].map((i) => dibujo(fotos.nth(i))),
  );
  for (const v of vistas) assert.ok(v.lleno > 0.2, "la foto salió vacía");
  assert.equal(new Set(vistas.map((v) => v.suma)).size, 8);
  assert.equal((await nombres(page))[0], MIA.nombre);

  await lugar(page, 1).click();
  const pieza = page.getByRole("dialog", { name: MIA.nombre });
  await pieza.waitFor();
  assert.match(await pieza.textContent(), /Tu trompo · clavo · alto · domo/);
  const frente = await deCerca(page);
  const r = await page.locator("#pieza canvas").boundingBox();
  const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 3 });
  await page.mouse.up();
  const lado = await deCerca(page, frente);
  await page.keyboard.press("ArrowRight");
  await deCerca(page, lado);
  await boton(page, "Guardar").click();
  await pieza.waitFor({ state: "hidden" });
  await enLugar(page, 1);
}

/** Lleva el dedo de un lugar a un punto, sin soltar. */
async function lleva(page, n, x, y) {
  const r = await lugar(page, n).boundingBox();
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 4 });
}
async function centro(page, n) {
  const r = await lugar(page, n).boundingBox();
  return [r.x + r.width / 2, r.y + r.height / 2];
}
const pieza = (page) => page.locator("#pieza[open]").count();

async function arrastra(page) {
  const antes = await nombres(page);
  // En la mano se ve encima de todos, aunque pase sobre los que siguen.
  await lleva(page, 1, ...(await centro(page, 5)));
  assert.ok(
    await page.evaluate(() => {
      const lleva = document.querySelector(".en-mano");
      const { scrollWidth, clientWidth } = document.getElementById("joyero");
      return (
        getComputedStyle(lleva).zIndex === "1" && scrollWidth <= clientWidth
      );
    }),
  );
  await foto(page, "arrastrando");
  // Soltarlo fuera, o donde estaba, no lo mueve ni lo abre.
  await page.mouse.move(385, 840);
  await page.mouse.up();
  assert.deepEqual(await nombres(page), antes);
  assert.equal(await pieza(page), 0);
  await lleva(page, 1, ...(await centro(page, 2)));
  await page.mouse.move(...(await centro(page, 1)));
  await page.mouse.up();
  assert.deepEqual(await nombres(page), antes);
  assert.equal(await pieza(page), 0);
  // A un hueco se muda; sobre otro, se cambian.
  await lleva(page, 1, ...(await centro(page, 3)));
  await page.mouse.up();
  assert.equal(await pieza(page), 0);
  await enLugar(page, 3);
  await lleva(page, 3, ...(await centro(page, 2)));
  await page.mouse.up();
  const queda = await nombres(page);
  assert.deepEqual(queda.slice(0, 3), ["Hueco", antes[0], antes[1]]);
  assert.deepEqual((await guardado(page)).slice(0, 3), [-1, 0, 1]);
}

/** Con dedos de verdad: el segundo no estorba y un gesto cortado se olvida. */
async function dedos(page) {
  const antes = await nombres(page);
  const cdp = await page.context().newCDPSession(page);
  const toca = (type, ...puntos) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: puntos.map(([x, y], id) => ({ x, y, id })),
    });
  const [a, hueco, otro] = await Promise.all(
    [2, 4, 5].map((n) => centro(page, n)),
  );
  const enMano = page.locator(".en-mano");
  await toca("touchStart", a);
  await toca("touchMove", hueco);
  await enMano.waitFor();
  await toca("touchStart", hueco, otro);
  await toca("touchMove", hueco, [otro[0] + 40, otro[1]]);
  assert.equal(await enMano.count(), 1);
  await toca("touchCancel");
  await enMano.waitFor({ state: "detached" });
  assert.deepEqual(await nombres(page), antes);
  assert.equal(await pieza(page), 0);
}

/** Sin arrastrar y solo con el teclado. */
async function acomoda(page) {
  const antes = await nombres(page);
  const empieza = async () => {
    await lugar(page, 2).focus();
    await page.keyboard.press("Enter");
    await enfocado(page, "pieza-nombre");
    await boton(page, "Acomodar").focus();
    await page.keyboard.press("Enter");
    await enLugar(page, 2);
    assert.match(
      await page.getByRole("status").last().textContent(),
      /Elige dónde colocar Doña Mari/,
    );
    assert.equal(await lugar(page, 2).getAttribute("aria-pressed"), "true");
  };
  // Se arrepiente: con Escape, con «Volver» y con atrás.
  for (const cancela of [
    () => page.keyboard.press("Escape"),
    () => boton(page, "Volver").click(),
    () => atras(page),
  ]) {
    await empieza();
    await cancela();
    await hondo(page, 1);
    await enLugar(page, 2);
    assert.ok(await caja(page).isVisible());
    assert.deepEqual(await nombres(page), antes);
  }
  await empieza();
  await foto(page, "acomodando");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await enLugar(page, 1);
  await hondo(page, 1);
  assert.deepEqual((await guardado(page)).slice(0, 3), [0, -1, 1]);
}

/** Recargar deja la caja como estaba; atrás quita una cosa a la vez. */
async function regresa(page) {
  const antes = await nombres(page);
  await page.reload();
  await lista(page);
  assert.deepEqual(await nombres(page), antes);
  // Una pieza abierta no sobrevive a recargar: se queda la caja.
  await lugar(page, 1).click();
  await page.waitForSelector("#pieza[open]");
  await page.reload();
  await lista(page);
  await hondo(page, 1);
  assert.equal(await pieza(page), 0);

  for (const cierra of [atras, () => page.keyboard.press("Escape")]) {
    await lugar(page, 1).click();
    await page.waitForSelector("#pieza[open]");
    await cierra(page);
    await enLugar(page, 1);
    await hondo(page, 1);
    assert.ok(await caja(page).isVisible());
    await cierra(page);
    await caja(page).waitFor({ state: "hidden" });
    await enfocado(page, "a-tesoros");
    await hondo(page, 0);
    await boton(page, "Tesoros").click();
    await lista(page);
  }
  await boton(page, "Volver").click();
  await enfocado(page, "a-tesoros");
  await hondo(page, 0);
}

/** El teléfono le quita el contexto a la app mientras está al fondo. */
async function sinContexto(page) {
  await page.evaluate(() => {
    const gl = document.getElementById("mesa").getContext("webgl2");
    window.__gl = gl.getExtension("WEBGL_lose_context");
  });
  await boton(page, "Tesoros").click();
  await lista(page);
  const fotos = page.locator("#lugares canvas");
  const antes = await dibujo(fotos.nth(1));
  await page.evaluate(() => window.__gl.loseContext());
  assert.deepEqual(await dibujo(fotos.nth(1)), antes);
  // Una pieza que se abre sin contexto espera, y sale cuando regresa.
  await lugar(page, 7).click();
  await page.waitForSelector("#pieza[open]");
  await page.evaluate(() => window.__gl.restoreContext());
  await deCerca(page);
  await boton(page, "Guardar").click();
  await boton(page, "Volver").click();
  await caja(page).waitFor({ state: "hidden" });
}
/** Abrir y cerrar no junta nada: un solo contexto y las mismas texturas. */
async function noJunta(page) {
  const abre = async () => {
    await boton(page, "Tesoros").click();
    await lista(page);
    await lugar(page, 7).click();
    await deCerca(page);
    await boton(page, "Guardar").click();
    await boton(page, "Volver").click();
    await caja(page).waitFor({ state: "hidden" });
    return page.evaluate(() => ({ ...window.__gasta }));
  };
  const antes = await abre();
  assert.equal(antes.contextos, 1);
  for (let i = 0; i < 4; i++) await abre();
  assert.deepEqual(await abre(), antes);
}
/** Cuenta lo que se le pide a WebGL. */
function cuenta() {
  const gasta = { contextos: 0, texturas: 0, buferes: 0 };
  window.__gasta = gasta;
  const vistos = new WeakSet();
  const pide = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (tipo, ...o) {
    const g = pide.call(this, tipo, ...o);
    if (tipo.startsWith("webgl") && g && !vistos.has(g)) gasta.contextos++;
    if (g) vistos.add(g);
    return g;
  };
  const gl = WebGL2RenderingContext.prototype;
  for (const [que, cual] of [
    ["Texture", "texturas"],
    ["Buffer", "buferes"],
  ]) {
    const [crea, borra] = [gl[`create${que}`], gl[`delete${que}`]];
    gl[`create${que}`] = function () {
      gasta[cual]++;
      return crea.call(this);
    };
    gl[`delete${que}`] = function (x) {
      if (x) gasta[cual]--;
      return borra.call(this, x);
    };
  }
}

export default async function tesoros({ browser, url }) {
  const contexto = await browser.newContext({
    reducedMotion: "reduce",
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  await contexto.addInitScript(cuenta);
  await contexto.addInitScript((ficha) => {
    if (!localStorage.getItem("trompo.mio"))
      localStorage.setItem("trompo.mio", ficha);
  }, JSON.stringify(MIA));
  const page = await contexto.newPage();
  page.setDefaultTimeout(LENTO);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  await page.goto(url);
  await boton(page, "Al patio").waitFor();
  await tamanos(page);
  await noJunta(page);
  await gira(page);
  await arrastra(page);
  await dedos(page);
  await acomoda(page);
  assert.deepEqual(
    (await guardado(page)).toSorted(orden),
    INICIAL.toSorted(orden),
    "no se perdió ninguno",
  );
  await regresa(page);
  await sinContexto(page);
  assert.deepEqual(errores, []);
  await contexto.close();
}
