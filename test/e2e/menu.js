// El menú (ADR 0025): la caja de cerillos en cuatro tamaños, con el dedo y con el
// teclado; el botón de atrás, la salida a media partida y «Otra vez».
import assert from "node:assert/strict";

const TAMANOS = [
  // Lo que deja ver el navegador de un teléfono, con su barra.
  ["360x560", 360, 560],
  ["393x600", 393, 600],
  ["390x664", 390, 664],
  ["412x740", 412, 740],
  ["360x640", 360, 640],
  ["390x844", 390, 844],
  ["430x932", 430, 932],
  ["acostado", 844, 390],
  ["acostado-chico", 640, 360],
];
// Lo mínimo que se toca con el dedo (px).
const DEDO = 44;
// Lo menos que mide de alto donde se raspa (px).
const LIJA = 88;
// El CI dibuja sin GPU: todo tarda más (ms).
const LENTO = 180000;
// Una ficha como la escribía la versión anterior al menú.
const VIEJA = {
  v: 1,
  semilla: 7,
  nombre: "La Tía Lolaa",
  elige: {
    punta: "clavo",
    cuerpo: "alto",
    cabeza: "domo",
    mano: "zurda",
    rival: "experto",
  },
};
const boton = (page, name) => page.getByRole("button", { name, exact: true });
const opcion = (page, name) => page.getByRole("radio", { name, exact: true });
const fase = (page) => page.evaluate(() => document.body.dataset.fase);
const enFase = (page, f) => page.waitForSelector(`[data-fase=${f}]`);
const enfocado = (page, id) =>
  page.waitForFunction((id) => document.activeElement.id === id, id);
const pantalla = (page) =>
  page.evaluate(() =>
    ["inicio", "taller", "reta"].filter(
      (id) => !document.getElementById(id).hidden,
    ),
  );
/** El nombre que se lee en la caja. */
const suNombre = (page) =>
  page.evaluate(() => document.getElementById("nombrar").ariaLabel);
/** Lo de adentro ya se alcanza. */
const lista = (page, id) => page.waitForSelector(`#${id}.lista`);
const guardado = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("trompo.mio")));
const cuadros = (page, n) =>
  page.evaluate(async (n) => {
    while (n--) await new Promise(requestAnimationFrame);
  }, n);
const abre = async (page, id) => {
  await page.click(`#a-${id}`);
  await lista(page, id);
};
const atras = (page) => page.evaluate(() => history.back());
const pregunta = (page) => page.getByRole("dialog", { name: "¿Te rajas?" });
/** Quién juega y con qué. */
const mesa = (page) =>
  page.evaluate(() => ({
    nombres: [0, 1].map(
      (i) => document.getElementById(`nombre-${i}`).textContent,
    ),
    armados: window.__trompo.r.lados.map((l) => l.armado),
  }));
/** Gana la partida de una vez, sin pelearla. */
async function gana(page) {
  await page.evaluate(() => {
    window.__trompo.p.marcador = [1, 1];
    window.__trompo.r.gana = 0;
  });
  await enFase(page, "fin");
}

/** Lo que se toca cabe, no se encima y tiene buen tamaño. */
async function cabe(page, donde) {
  const mal = await page.evaluate((min) => {
    const abre = document.querySelector("dialog[open]");
    const abierta =
      !document.querySelector("#taller[hidden]") ||
      !document.querySelector("#reta[hidden]");
    const todo = [...(abre ?? document).querySelectorAll("button, input")]
      .map((e) => [e.id || e.textContent.trim(), e.getBoundingClientRect(), e])
      .filter(
        ([, r, e]) =>
          r.width && e.checkVisibility({ visibilityProperty: true }),
      );
    const mal = [];
    for (const [quien, r, e] of todo) {
      if (r.width < min || r.height < min) mal.push(`${quien}: chico`);
      if (
        r.left < 0 ||
        r.top < 0 ||
        r.right > innerWidth ||
        r.bottom > innerHeight
      )
        mal.push(`${quien}: se sale`);
      if (e.scrollWidth > e.clientWidth + 1) mal.push(`${quien}: se corta`);
      // La funda abierta tapa a medias lo que rodea a la caja: a propósito.
      if (abierta && e.closest("#siempre")) continue;
      const en = document.elementFromPoint(
        (r.left + r.right) / 2,
        (r.top + r.bottom) / 2,
      );
      if (!e.contains(en) && !en?.contains(e) && !e.parentElement.contains(en))
        mal.push(`${quien}: tapado`);
    }
    return mal;
  }, DEDO);
  assert.deepEqual(mal, [], donde);
}
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/menu-${que}.png` });

async function recorre(page, nombre) {
  await cuadros(page, 3);
  await cabe(page, `inicio ${nombre}`);
  const lija = await page.locator("#jugar").boundingBox();
  assert.ok(lija.height >= LIJA, `${nombre}: la lija mide ${lija.height}`);
  await foto(page, `inicio-${nombre}`);
  await abre(page, "taller");
  await cuadros(page, 2);
  await cabe(page, `taller ${nombre}`);
  await foto(page, `taller-${nombre}`);
  await page.click("#nombrar");
  await cabe(page, `nombre ${nombre}`);
  await foto(page, `nombre-${nombre}`);
  await page.keyboard.press("Escape");
  await boton(page, "Cerrar la caja").click();
  await abre(page, "reta");
  await cuadros(page, 2);
  await cabe(page, `reta ${nombre}`);
  await foto(page, `reta-${nombre}`);
  await page.press("#entrale", "Enter");
  await enFase(page, "lanza");
  await cabe(page, `partida ${nombre}`);
  await foto(page, `partida-${nombre}`);
  await boton(page, "Salir de la partida").click();
  await cabe(page, `salida ${nombre}`);
  await foto(page, `salida-${nombre}`);
  await boton(page, "Salir").click();
  await enFase(page, "arma");
}

/** «Atrás» regresa una pantalla y el foco vuelve a donde estaba. */
async function regresa(page) {
  await abre(page, "taller");
  assert.deepEqual(await pantalla(page), ["taller"]);
  // Con el nombre a medio escribir, atrás también lo guarda.
  await page.click("#nombrar");
  await page.getByLabel("¿Cómo se llama tu trompo?").fill("El Ñoño");
  await atras(page);
  await enfocado(page, "a-taller");
  assert.match(await suNombre(page), /^El Ñoño:/);
  assert.equal((await guardado(page)).nombre, "El Ñoño");
  await abre(page, "reta");
  assert.deepEqual(await pantalla(page), ["reta"]);
  await atras(page);
  await enfocado(page, "a-reta");
  assert.deepEqual(await pantalla(page), ["inicio"]);
}

/** Qué parte de una casilla es de oro: así se ve la escogida. */
async function deOro(page, id) {
  await cuadros(page, 3);
  const clip = await page.locator(`#${id}`).boundingBox();
  const png = (await page.screenshot({ clip })).toString("base64");
  return page.evaluate(async (png) => {
    const im = new Image();
    im.src = `data:image/png;base64,${png}`;
    await im.decode();
    const g = new OffscreenCanvas(im.width, im.height).getContext("2d");
    g.drawImage(im, 0, 0);
    const { data } = g.getImageData(0, 0, im.width, im.height);
    let oro = 0;
    for (let i = 0; i < data.length; i += 4)
      if (data[i] > 170 && data[i] - data[i + 2] > 110 && data[i + 1] > 100)
        oro++;
    return oro / (data.length / 4);
  }, png);
}

/** Lo que se arma se ve en la caja, se guarda y es lo que gira. */
async function arma(page) {
  await abre(page, "taller");
  for (const [que, clase] of [
    ["corona", "cabeza"],
    ["ancho", "cuerpo"],
    ["chata", "punta"],
  ]) {
    const antes = await deOro(page, `${clase}-${que}`);
    await opcion(page, que).click();
    assert.ok(await opcion(page, que).isChecked());
    const oro = await deOro(page, `${clase}-${que}`);
    assert.ok(oro > antes + 0.15, `${que} se ve escogida: ${antes} → ${oro}`);
    assert.equal((await guardado(page)).elige[clase], que);
  }
  const { mano } = (await guardado(page)).elige;
  await page.click("#mano");
  assert.notEqual((await guardado(page)).elige.mano, mano);
  const { semilla } = await guardado(page);
  await boton(page, "Otra pinta").click();
  assert.notEqual((await guardado(page)).semilla, semilla);
  // Dejar el nombre vacío es quedarse con el de su pinta.
  await page.click("#nombrar");
  await page.getByLabel("¿Cómo se llama tu trompo?").fill("");
  await boton(page, "Rotularlo").click();
  await page.waitForFunction(
    () => !JSON.parse(localStorage.getItem("trompo.mio")).nombre,
  );
  assert.doesNotMatch(await suNombre(page), /^(El Ñoño)?:/);
  assert.deepEqual(
    await page.evaluate(() => window.__trompo.r.lados[0].armado),
    { cabeza: "corona", cuerpo: "ancho", punta: "chata" },
  );
  await page.keyboard.press("Escape");
  await enfocado(page, "a-taller");
}

/** Con el dedo: la funda corre a los dos lados, y se cierra jalándola de regreso,
 * bajando el dedo o tocando afuera. Lo que no llega, regresa. */
async function dedo(page) {
  const jala = async (x0, y0, x1, y1) => {
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    await page.mouse.move(x1, y1, { steps: 6 });
    await cuadros(page, 6);
    await page.mouse.up();
  };
  const en = (page, id) =>
    page.waitForFunction((id) => !document.getElementById(id).hidden, id);
  const medio = async (id) => {
    // Los botones se acomodan con el dibujo: que ya sea el de esta pantalla.
    await cuadros(page, 3);
    const r = await page.locator(`#${id}`).boundingBox();
    return [r.x + r.width / 2, r.y + r.height / 2];
  };
  const [x, y] = await medio("a-taller");
  await jala(x, y, x + 12, y);
  assert.deepEqual(await pantalla(page), ["inicio"], "un jaloncito no la abre");
  await jala(x, y, x + 200, y);
  await en(page, "taller");
  // Empezar sobre una pieza y arrastrar no la escoge.
  const { elige } = await guardado(page);
  await lista(page, "taller");
  const [px, py] = await medio("cuerpo-alto");
  await jala(px, py, px - 160, py);
  await en(page, "inicio");
  assert.deepEqual((await guardado(page)).elige, elige);
  await lista(page, "inicio");
  const [rx, ry] = await medio("a-reta");
  await jala(rx, ry, rx - 200, ry);
  await en(page, "reta");
  await lista(page, "reta");
  const [lx, ly] = await medio("lugar-patio");
  await jala(lx, ly, lx, ly + 90);
  await en(page, "inicio");
  await abre(page, "reta");
  await page.mouse.click(195, 30);
  await en(page, "inicio");
  await lista(page, "inicio");
}

/** El ratón de verdad, con la hora de cada paso (s desde `t0`) y sin esperar a la
 * página: por software, un cuadro puede durar más que el gesto.
 * Cada paso: [tipo, x, hora]. */
async function raton(page, y, t0, pasos) {
  const cdp = await page.context().newCDPSession(page);
  await Promise.all(
    pasos.map(([tipo, x, en]) =>
      cdp.send("Input.dispatchMouseEvent", {
        type: `mouse${tipo}`,
        x,
        y,
        button: "left",
        buttons: tipo === "Released" ? 0 : 1,
        clickCount: 1,
        timestamp: t0 + en,
      }),
    ),
  );
  await cdp.detach();
}
const ahora = () => Date.now() / 1000;
/** De un lado al otro de la lija en 90 ms, y suelta. */
const flick = (page, medio, lado, y) =>
  raton(page, y, ahora(), [
    ["Pressed", medio - lado, 0],
    ...[0.2, 0.4, 0.6, 0.8, 1].map((k) => [
      "Moved",
      medio + lado * (2 * k - 1),
      0.09 * k,
    ]),
    ["Released", medio + lado, 0.09],
  ]);

/** El cerillo: la franja es alta, se raspa para los dos lados, un toque enseña y
 * dos seguidos lo prenden. */
async function raspa(page) {
  const suya = await page.locator("#jugar").boundingBox();
  const [medio, y] = [suya.x + suya.width / 2, suya.y + suya.height * 0.7];
  const calor = () =>
    page.evaluate(() => window.__trompo.cerillera.cerillo.roce().calor);
  const sale = async () => {
    await enFase(page, "lanza");
    await boton(page, "Salir de la partida").click();
    await boton(page, "Salir").click();
    await enFase(page, "arma");
    await enfocado(page, "jugar");
    await cuadros(page, 3);
  };
  // Un jaloncito calienta, no prende.
  await page.mouse.move(medio + 90, y);
  await page.mouse.down();
  await page.mouse.move(medio + 70, y, { steps: 3 });
  await cuadros(page, 3);
  await page.mouse.up();
  await cuadros(page, 10);
  assert.equal(await fase(page), "arma");
  // De ida y vuelta, sin soltar, prende: para cualquier lado cuenta.
  for (const hacia of [-1, 1]) {
    await page.mouse.move(medio - hacia * 120, y);
    await page.mouse.down();
    const antes = await calor();
    for (let i = 1; (await calor()) < 1; i++) {
      assert.ok(i < 40, "nunca prendió");
      await page.mouse.move(medio + (i % 2 ? hacia : -hacia) * 120, y);
      await cuadros(page, 2);
      if (i === 1) assert.ok((await calor()) > antes, "se calienta");
      if (
        await page.evaluate(() => window.__trompo.cerillera.cerillo.prendido())
      )
        break;
    }
    await page.mouse.up();
    await sale();
  }
  // Uno cortito y decidido, a la primera: la cabeza acaba sola al soltar.
  for (const hacia of [-1, 1]) {
    await flick(page, medio, hacia * suya.width * 0.35, y);
    await sale();
  }
  // Un toque no juega; otro al segundo, sí, tarde lo que tarde cada cuadro.
  const t0 = ahora();
  const toque = (en) =>
    raton(page, y, t0, [
      ["Pressed", medio, en],
      ["Released", medio, en + 0.05],
    ]);
  await toque(0);
  await cuadros(page, 20);
  assert.equal(await fase(page), "arma", "un toque solo enseña");
  await toque(1);
  await sale();
}

/** Sin ver y sin dedo: todo tiene nombre y se alcanza. */
async function teclado(page) {
  await page.focus("#jugar");
  const jugar = await page.evaluate(() => document.activeElement.ariaLabel);
  assert.match(jugar, /^Jugar, al patio, contra /);
  await page.keyboard.press("Tab");
  await enfocado(page, "a-taller");
  await page.keyboard.press("Enter");
  await enfocado(page, "taller-titulo");
  const cuerpo = page.getByRole("group", { name: "Cuerpo" });
  assert.equal(await cuerpo.getByRole("radio").count(), 3);
  await cuerpo.getByRole("radio", { checked: true }).focus();
  await page.keyboard.press("ArrowRight");
  assert.ok(await opcion(page, "panzón").isChecked());
  await foto(page, "foco");
  await page.keyboard.press("Escape");
  await enfocado(page, "a-taller");
}

/** Lo que no existe no se anuncia, y lo que se apaga así se queda. */
async function vibra(page) {
  const suyo = boton(page, "Vibración");
  if (!(await page.evaluate(() => "vibrate" in navigator)))
    return assert.equal(await suyo.count(), 0);
  const antes = await suyo.getAttribute("aria-pressed");
  assert.equal(antes, "true");
  await suyo.click();
  await page.reload();
  await enFase(page, "arma");
  await cuadros(page, 3);
  assert.equal(await suyo.getAttribute("aria-pressed"), "false");
  await suyo.click();
}

/** De Inicio a jugar, un toque. A media partida, salir se confirma. */
async function sale(page) {
  await page.press("#jugar", "Enter");
  await enFase(page, "lanza");
  assert.deepEqual(await pantalla(page), []);
  // Atrás pregunta; atrás otra vez, o «Seguir», regresa a la partida.
  for (const cierra of [atras, () => boton(page, "Seguir").click()]) {
    await atras(page);
    await pregunta(page).waitFor();
    // Mientras pregunta, la ronda espera: el rival no tira.
    const t = await page.evaluate(() => window.__trompo.r.mundo.t);
    await page.evaluate(
      () =>
        new Promise((ok) => {
          let n = 0;
          const cuenta = () => (++n > 5 ? ok() : requestAnimationFrame(cuenta));
          cuenta();
        }),
    );
    assert.equal(await page.evaluate(() => window.__trompo.r.mundo.t), t);
    await cierra(page);
    await pregunta(page).waitFor({ state: "hidden" });
    assert.notEqual(await fase(page), "arma");
  }
  await atras(page);
  await pregunta(page).waitFor();
  await boton(page, "Salir").click();
  await enFase(page, "arma");
  await enfocado(page, "jugar");
  await page.waitForFunction(() => history.state.hondo === 0);
  // «Adelante» no revive la partida que dejaste.
  await page.evaluate(() => history.forward());
  await page.waitForFunction(() => history.state.hondo === 0);
  assert.deepEqual(await pantalla(page), ["inicio"]);
}

async function otraVez(page) {
  await page.press("#jugar", "Enter");
  await enFase(page, "lanza");
  const antes = await mesa(page);
  await gana(page);
  await enfocado(page, "otra-vez");
  // Los botones tardan medio segundo en hacer caso: es a propósito.
  await page.waitForFunction(
    () => !document.getElementById("fin").getAnimations().length,
  );
  await cabe(page, "fin");
  await foto(page, "fin-390x844");
  // Tocar la mesa ya no saca: hay que escoger.
  await page.mouse.click(195, 300);
  assert.equal(await fase(page), "fin");
  await boton(page, "Otra vez").click();
  await enFase(page, "lanza");
  assert.deepEqual(await mesa(page), antes, "los mismos trompos");
  assert.equal(await page.textContent("#marcador"), "0 – 0");
  // Acabada, no hay nada que confirmar: ni con «Salir» ni con atrás.
  await gana(page);
  await boton(page, "Salir").click();
  await enFase(page, "arma");
  await page.waitForFunction(() => history.state.hondo === 0);
  await page.press("#jugar", "Enter");
  await enFase(page, "lanza");
  await gana(page);
  await atras(page);
  await enFase(page, "arma");
  await page.waitForFunction(() => history.state.hondo === 0);
  assert.deepEqual(await pantalla(page), ["inicio"]);
}

/** La ficha de antes sigue siendo tu trompo, y La reta recuerda al rival. */
async function recuerda(page) {
  assert.ok((await suNombre(page)).startsWith(`${VIEJA.nombre}:`));
  assert.equal(
    await page.evaluate(() => window.__trompo.pinta.semilla),
    VIEJA.semilla,
  );
  const { mano, ...resto } = VIEJA.elige;
  for (const id of Object.values(resto))
    assert.ok(await page.isChecked(`input[value=${id}]`), id);
  assert.match(
    await page.evaluate(() => document.getElementById("mano").ariaLabel),
    new RegExp(mano),
  );
  await abre(page, "reta");
  await opcion(page, "novato").click();
  // Recargar a media partida regresa a Inicio, y atrás no se atora.
  await page.press("#entrale", "Enter");
  await enFase(page, "lanza");
  await page.reload();
  await enFase(page, "arma");
  await page.waitForFunction(() => history.state.hondo === 0);
  assert.ok(await page.isChecked("input[value=novato]"));
}

export default async function menu({ browser, url }) {
  const contexto = await browser.newContext({ reducedMotion: "reduce" });
  await contexto.addInitScript((ficha) => {
    if (!localStorage.getItem("trompo.mio"))
      localStorage.setItem("trompo.mio", ficha);
  }, JSON.stringify(VIEJA));
  const page = await contexto.newPage();
  page.setDefaultTimeout(LENTO);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(url);
  await enFase(page, "arma");
  await recuerda(page);
  for (const [nombre, width, height] of TAMANOS) {
    await page.setViewportSize({ width, height });
    await recorre(page, nombre);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await regresa(page);
  await arma(page);
  await dedo(page);
  await raspa(page);
  await teclado(page);
  await vibra(page);
  await sale(page);
  await otraVez(page);
  assert.deepEqual(errores, []);
  await contexto.close();
}
