// El menú (ADR 0025): la caja de cerillos con el dedo y con el teclado; el botón
// de atrás, la salida a media partida y «Otra vez». Que quepa, en tamanos.js.
import assert from "node:assert/strict";
import {
  abre,
  boton,
  cabe,
  cuadros,
  enFase,
  entra,
  foto,
  lista,
  VIEJA,
} from "./comunes.js";

const opcion = (page, name) => page.getByRole("radio", { name, exact: true });
const fase = (page) => page.evaluate(() => document.body.dataset.fase);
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
const guardado = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("trompo.mio")));
/** Lo que trae puesto (ADR 0032). */
const puestas = (page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem("trompo.coleccion")).puestas,
  );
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

/** «Atrás» regresa una pantalla y el foco vuelve a donde estaba. */
async function regresa(page) {
  await abre(page, "taller");
  assert.deepEqual(await pantalla(page), ["taller"]);
  // Con el nombre a medio escribir, atrás también lo guarda. Que no sea uno de
  // los que trae la pinta (NOMBRES): si no, en `arma` podría salir de verdad.
  await page.click("#nombrar");
  await page.getByLabel("¿Cómo se llama tu trompo?").fill("El Ñandú");
  await atras(page);
  await enfocado(page, "a-taller");
  assert.match(await suNombre(page), /^El Ñandú:/);
  assert.equal((await guardado(page)).nombre, "El Ñandú");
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
    assert.equal((await puestas(page))[clase], `inicial-${clase}-${que}`);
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
  assert.doesNotMatch(await suNombre(page), /^(El Ñandú)?:/);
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
  const antes = await puestas(page);
  await lista(page, "taller");
  const [px, py] = await medio("cuerpo-alto");
  await jala(px, py, px - 160, py);
  await en(page, "inicio");
  assert.deepEqual(await puestas(page), antes);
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

/** De un lado al otro de la lija en 90 ms, y suelta. El ratón de verdad, con la
 * hora de cada paso y sin esperar a la página: por software, un cuadro puede durar
 * más que el gesto. */
async function flick(page, medio, lado, y) {
  const cdp = await page.context().newCDPSession(page);
  const t0 = Date.now() / 1000;
  const manda = (type, k) =>
    cdp.send("Input.dispatchMouseEvent", {
      type,
      x: medio + lado * (2 * k - 1),
      y,
      button: "left",
      buttons: type === "mouseReleased" ? 0 : 1,
      clickCount: 1,
      timestamp: t0 + 0.09 * k,
    });
  await Promise.all([
    manda("mousePressed", 0),
    ...[0.2, 0.4, 0.6, 0.8, 1].map((k) => manda("mouseMoved", k)),
    manda("mouseReleased", 1),
  ]);
  await cdp.detach();
}

/** El cerillo: se raspa para los dos lados, un toque enseña y dos seguidos lo
 * prenden. */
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
  // Un toque no juega.
  await page.mouse.click(medio, y);
  await cuadros(page, 20);
  assert.equal(await fase(page), "arma", "un toque solo enseña");
  // Dos seguidos, sí. Se mandan juntos: entre dos vueltas a la página, sin GPU,
  // se iban más de 3 s y el segundo volvía a ser el primero.
  await page.mouse.click(medio, y, { clickCount: 2 });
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

export default async function menu(sitio) {
  const { page, cierra } = await entra(sitio, 390, 844);
  await recuerda(page);
  await regresa(page);
  await arma(page);
  await dedo(page);
  await raspa(page);
  await teclado(page);
  await vibra(page);
  await sale(page);
  await otraVez(page);
  await cierra();
}
