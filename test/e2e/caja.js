// La caja de Tesoros (ADR 0021): abrir, mirar, acomodar con y sin arrastrar,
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
// El que nadie ocupa cuando se prueba la tapa.
const HUECO_VACIO = 8;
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
const caja = (page) => page.getByRole("region", { name: "Tesoros" });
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
/** Todos en su lugar y quietos. */
const lista = (page) =>
  page.waitForFunction(() => window.__trompo.caja.quieta());
const nombres = (page) =>
  page
    .locator("#lugares button")
    .evaluateAll((b) => b.map((e) => e.ariaLabel.split(",")[0]));
const guardado = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("trompo.tesoros.1")));
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/caja-${que}.png` });
/** Un trompo de cerca, con su nombre. */
const deCerca = (page, nombre) =>
  page.waitForFunction((nombre) => {
    const e = document.getElementById("rotulo");
    return !e.hidden && (!nombre || e.children[0].textContent === nombre);
  }, nombre);
const abertura = (page) => page.evaluate(() => window.__trompo.caja.abertura());
/** Pone el dedo en la tapa y lo baja: `cuanto`, en partes de la pantalla. */
async function jala(page, cuanto) {
  const { width, height } = page.viewportSize();
  const y = Math.max(30, height * 0.08);
  await page.mouse.move(width / 2, y);
  await page.mouse.down();
  await page.mouse.move(width / 2, y + height * cuanto, { steps: 6 });
  await cuadros(page, 12);
}
async function bajaLaTapa(page) {
  await lista(page);
  await jala(page, 0.6);
  await page.mouse.up();
}
/** Un botón de los que solo se ven con el foco. */
async function pulsa(page, nombre) {
  await boton(page, nombre).focus();
  await page.keyboard.press("Enter");
}
/** Hacia dónde está girado el que se mira. */
const girado = (page) =>
  page.evaluate(() => window.__trompo.caja.girado().map((v) => v.toFixed(3)));
const cuadros = (page, n) =>
  page.evaluate(async (n) => {
    while (n--) await new Promise(requestAnimationFrame);
  }, n);

/** Lo que se toca cabe, tiene buen tamaño y nadie lo tapa. */
async function cabe(page, donde) {
  const mal = await page.evaluate((min) => {
    const abre = document.querySelector("#tesoros:not([hidden])");
    const mal = [];
    for (const e of (abre ?? document).querySelectorAll(
      "button, #rotulo, #pista",
    )) {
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
      // Los lugares los toca la caja, no el botón; lo demás no debe taparse.
      if (e.matches("#lugares button, #volver, #mudar, p")) continue;
      const en = document.elementFromPoint(
        (r.left + r.right) / 2,
        (r.top + r.bottom) / 2,
      );
      if (!e.contains(en)) mal.push(`${quien}: tapado`);
    }
    return mal;
  }, DEDO);
  assert.deepEqual(mal, [], donde);
}
async function toca(page, n) {
  await page.mouse.click(...(await centro(page, n)));
}
async function tamanos(page) {
  for (const [nombre, width, height] of TAMANOS) {
    await page.setViewportSize({ width, height });
    await boton(page, "Tesoros").waitFor();
    await cuadros(page, 2);
    await cabe(page, `inicio ${nombre}`);
    await foto(page, `inicio-${nombre}`);
    await boton(page, "Tesoros").click();
    await lista(page);
    await cuadros(page, 2);
    await cabe(page, `caja ${nombre}`);
    await foto(page, nombre);
    await toca(page, 7);
    await deCerca(page);
    await cuadros(page, 2);
    await cabe(page, `pieza ${nombre}`);
    await foto(page, `pieza-${nombre}`);
    // Tocar fuera del trompo lo regresa.
    await page.mouse.click(width - 8, height - 8);
    await enLugar(page, 7);
    await bajaLaTapa(page);
    await caja(page).waitFor({ state: "hidden" });
  }
  await page.setViewportSize({ width: 390, height: 844 });
}

/** De cerca se gira con el dedo y con las flechas, y tocarlo no lo suelta. */
async function gira(page) {
  await boton(page, "Tesoros").click();
  await lista(page);
  await cuadros(page, 2);
  assert.equal((await nombres(page))[0], MIA.nombre);
  await toca(page, 1);
  await deCerca(page, MIA.nombre);
  await cuadros(page, 2);
  assert.match(
    await page.locator("#rotulo").textContent(),
    /Tu trompo · clavo · alto · domo/,
  );
  const frente = await girado(page);
  await page.mouse.move(195, 340);
  await page.mouse.down();
  await page.mouse.move(255, 370, { steps: 3 });
  await page.mouse.up();
  const lado = await girado(page);
  assert.notEqual(lado[0], frente[0], "gira de lado");
  assert.notEqual(lado[1], frente[1], "y de arriba a abajo");
  await page.keyboard.press("ArrowRight");
  assert.notEqual((await girado(page))[0], lado[0]);
  await page.mouse.click(195, 340);
  await hondo(page, 2);
  await page.mouse.click(382, 830);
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
const pieza = (page) => page.locator("#rotulo:visible").count();
const enMano = (page) => page.evaluate(() => window.__trompo.caja.enMano());

async function arrastra(page) {
  const antes = await nombres(page);
  await lleva(page, 1, ...(await centro(page, 5)));
  assert.equal(await enMano(page), 0);
  await cuadros(page, 20);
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
  const dedo = (type, ...puntos) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: puntos.map(([x, y], id) => ({ x, y, id })),
    });
  const [a, hueco, otro] = await Promise.all(
    [2, 4, 5].map((n) => centro(page, n)),
  );
  await dedo("touchStart", a);
  await dedo("touchMove", hueco);
  assert.equal(await enMano(page), 0);
  await dedo("touchStart", hueco, otro);
  await dedo("touchMove", hueco, [otro[0] + 40, otro[1]]);
  assert.equal(await enMano(page), 0);
  await dedo("touchCancel");
  await page.waitForFunction(() => window.__trompo.caja.enMano() < 0);
  assert.deepEqual(await nombres(page), antes);
  assert.equal(await pieza(page), 0);
}

/** Sin arrastrar y solo con el teclado. */
async function acomoda(page) {
  const antes = await nombres(page);
  const empieza = async () => {
    await lugar(page, 2).focus();
    await page.keyboard.press("Enter");
    await enfocado(page, "rotulo");
    await page.keyboard.press("Tab");
    await enfocado(page, "mudar");
    await page.keyboard.press("Enter");
    await enLugar(page, 2);
    assert.match(
      await page.locator("#pista").textContent(),
      /A qué lugar va Doña Mari/,
    );
    assert.equal(await lugar(page, 2).getAttribute("aria-pressed"), "true");
  };
  // Se arrepiente: con Escape, con su botón y con atrás.
  for (const cancela of [
    () => page.keyboard.press("Escape"),
    () => pulsa(page, "Regresar a la caja"),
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

/** Al recargar, un cuadro puede tardar más que el viaje de la cámara: los botones
 * de los lugares llegan con ella de todos modos. */
async function cuadroLargo(page) {
  await page.evaluate(() => sessionStorage.setItem("traba", 1));
  await page.reload();
  await lista(page);
  await cuadros(page, 2);
  const [boton, marco] = await page.evaluate(() => {
    const r = document.querySelector("#lugares button").getBoundingClientRect();
    const m = window.__trompo.caja.marco(0);
    return [r, m].map(({ x, y }) => [x, y].map(Math.round));
  });
  assert.deepEqual(boton, marco, "el botón está sobre su trompo");
}
/** Se traba más de un segundo en cuanto la caja se abre, una vez. */
function traba() {
  if (!sessionStorage.getItem("traba")) return;
  sessionStorage.removeItem("traba");
  const TARDA = 1200;
  const cuadro = () => {
    if (document.getElementById("tesoros")?.hidden !== false)
      return requestAnimationFrame(cuadro);
    const hasta = performance.now() + TARDA;
    while (performance.now() < hasta);
  };
  requestAnimationFrame(cuadro);
}

/** Con movimiento y el reloj en la mano: tocar un trompo que ya se ve, aunque la
 * tapa siga abriéndose, lo saca. */
async function abriendo({ browser, url }) {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(LENTO);
  await page.goto(url);
  await page.waitForSelector("[data-fase=arma]");
  await boton(page, "Tesoros").click();
  await lista(page);
  const nombre = (await nombres(page))[4];
  await page.keyboard.press("Escape");
  await caja(page).waitFor({ state: "hidden" });
  await page.waitForFunction(() => window.__trompo.caja.abertura() === 0);
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  const hasta = async (cuanto) => {
    while ((await abertura(page)) < cuanto) await page.clock.runFor(16);
  };
  await boton(page, "Tesoros").click();
  await hasta(0.6);
  assert.ok((await abertura(page)) < 0.9, "todavía se está abriendo");
  await foto(page, "abriendo");
  // La cámara también viene en camino: se toca donde se ve ahora.
  const { x, y, w, h } = await page.evaluate(() =>
    window.__trompo.caja.marco(4),
  );
  await page.mouse.click(x + w / 2, y + h / 2);
  assert.equal(await pieza(page), 1, "el toque no se perdió");
  assert.equal(await page.locator("#rotulo > *").first().textContent(), nombre);
  await page.close();
}

/** Recargar deja la caja como estaba; atrás quita una cosa a la vez. */
async function regresa(page) {
  const antes = await nombres(page);
  await page.reload();
  await lista(page);
  await cuadros(page, 2);
  assert.deepEqual(await nombres(page), antes);
  // Una pieza abierta no sobrevive a recargar: se queda la caja.
  await toca(page, 1);
  await deCerca(page);
  await page.reload();
  await lista(page);
  await hondo(page, 1);
  assert.equal(await pieza(page), 0);

  for (const cierra of [atras, () => page.keyboard.press("Escape")]) {
    await cuadros(page, 2);
    await toca(page, 1);
    await deCerca(page);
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
  await bajaLaTapa(page);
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
  await page.evaluate(() => window.__gl.loseContext());
  await cuadros(page, 2);
  await toca(page, 7);
  await deCerca(page);
  await page.evaluate(() => window.__gl.restoreContext());
  await cuadros(page, 4);
  await foto(page, "tras-perder-contexto");
  await page.keyboard.press("Escape");
  await hondo(page, 1);
  await page.keyboard.press("Escape");
  await caja(page).waitFor({ state: "hidden" });
}
/** Abrir y cerrar no junta nada: un solo contexto y las mismas texturas. */
async function noJunta(page) {
  const abre = async () => {
    await boton(page, "Tesoros").click();
    await lista(page);
    await cuadros(page, 2);
    await toca(page, 7);
    await deCerca(page);
    await page.waitForFunction(() => window.__trompo.caja.fina());
    await page.keyboard.press("Escape");
    await hondo(page, 1);
    await page.keyboard.press("Escape");
    await caja(page).waitFor({ state: "hidden" });
    return page.evaluate(() => ({ ...window.__gasta }));
  };
  const antes = await abre();
  assert.equal(antes.contextos, 1);
  for (let i = 0; i < 4; i++) await abre();
  assert.deepEqual(await abre(), antes);
}
/** Cuenta lo que se le pide a WebGL. */
export function cuenta() {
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

/** La tapa sigue al dedo, y se cierra bajándola o tocando el piso. */
async function cierra(page) {
  // Como la primera vez: a las ocho visitas la pista ya no sale.
  await page.evaluate(() => {
    localStorage.removeItem("trompo.tesoros.cierra");
    localStorage.removeItem("trompo.tesoros.veces");
  });
  const abre = async () => {
    await boton(page, "Tesoros").click();
    await lista(page);
    await cuadros(page, 2);
  };
  const cerrada = async () => {
    await caja(page).waitFor({ state: "hidden" });
    await enfocado(page, "a-tesoros");
    await hondo(page, 0);
  };
  await page.keyboard.press("Escape");
  await cerrada();
  await abre();
  // Lo que cierra no se ve hasta que le llega el foco.
  const volver = boton(page, "Cerrar la caja");
  const seVe = () => volver.evaluate((b) => getComputedStyle(b).opacity);
  assert.equal(await seVe(), "0");
  // Antes de la mitad, se vuelve a abrir.
  await jala(page, 0.15);
  const poco = await abertura(page);
  assert.ok(poco < 0.95 && poco > 0.5, `va en ${poco}`);
  await page.mouse.up();
  await lista(page);
  // Como no la cerró, se lo dice.
  await page.getByText("Baja la tapa para cerrar").waitFor();
  await foto(page, "pista-cerrar");
  // Un tirón de vuelta también la salva, y el gesto cortado no la cierra.
  await jala(page, 0.5);
  assert.ok((await abertura(page)) < 0.5);
  assert.equal(await page.locator("#pista").textContent(), "");
  await foto(page, "tapa-a-medias");
  await page.mouse.move(195, 80, { steps: 4 });
  await cuadros(page, 12);
  await page.mouse.up();
  await lista(page);
  // Un hueco vacío, el marco y la tapa no la cierran.
  const [x3, y3] = await centro(page, HUECO_VACIO);
  const r = await lugar(page, 12).boundingBox();
  for (const [x, y] of [
    [x3, y3],
    [195, r.y + r.height + 14],
    [195, 60],
  ]) {
    await page.mouse.click(x, y);
    await cuadros(page, 6);
    await lista(page);
    assert.ok(await caja(page).isVisible());
    assert.equal(await pieza(page), 0);
  }
  // De la orilla no se agarra: ahí manda el teléfono.
  await page.mouse.move(195, 6);
  await page.mouse.down();
  await page.mouse.move(195, 500, { steps: 4 });
  await cuadros(page, 4);
  assert.ok((await abertura(page)) > 0.9);
  await page.mouse.up();
  await jala(page, 0.6);
  await page.mouse.up();
  await cerrada();
  // El piso, también en otro lugar.
  for (const lugar of ["cancha", "patio"]) {
    await page.evaluate((id) => window.__trompo.lugar.cambia(id), lugar);
    await page.waitForFunction(
      (id) => window.__trompo.lugar.cual() === id,
      lugar,
    );
    await abre();
    await page.mouse.click(195, 830);
    await cerrada();
  }
  // El teclado.
  await abre();
  await page.keyboard.press("Tab");
  assert.equal(await seVe(), "1");
  await foto(page, "cerrar-con-teclado");
  await page.keyboard.press("Enter");
  await cerrada();
  await abre();
}

export default async function tesoros({ browser, url }) {
  const contexto = await browser.newContext({
    reducedMotion: "reduce",
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  await contexto.addInitScript(cuenta);
  await contexto.addInitScript(traba);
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
  await page.waitForSelector("[data-fase=arma]");
  await tamanos(page);
  await noJunta(page);
  await gira(page);
  await arrastra(page);
  await cierra(page);
  await dedos(page);
  await acomoda(page);
  assert.deepEqual(
    (await guardado(page)).toSorted(orden),
    INICIAL.toSorted(orden),
    "no se perdió ninguno",
  );
  await cuadroLargo(page);
  await regresa(page);
  await sinContexto(page);
  assert.deepEqual(errores, []);
  await contexto.close();
  await abriendo({ browser, url });
}
