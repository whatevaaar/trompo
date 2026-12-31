// El menú (ADR 0020): las pantallas en tres tamaños, el botón de atrás, la
// salida a media partida y «Otra vez».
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
    const todo = [
      ...(abre ?? document).querySelectorAll("button, .grupos span, #nombre"),
    ]
      .map((e) => [e.id || e.textContent.trim(), e.getBoundingClientRect(), e])
      .filter(([, r]) => r.width);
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
      const en = document.elementFromPoint(
        (r.left + r.right) / 2,
        (r.top + r.bottom) / 2,
      );
      if (!e.contains(en) && !en?.contains(e) && !e.parentElement.contains(en))
        mal.push(`${quien}: tapado`);
    }
    for (const g of document.querySelectorAll(".grupos"))
      if (g.scrollHeight > g.clientHeight) mal.push("los grupos no caben");
    return mal;
  }, DEDO);
  assert.deepEqual(mal, [], donde);
}
const foto = (page, que) =>
  page.screenshot({ path: `artifacts/menu-${que}.png` });

async function recorre(page, nombre) {
  await boton(page, "Al patio").waitFor();
  await cabe(page, `inicio ${nombre}`);
  await foto(page, `inicio-${nombre}`);
  await boton(page, "Tu trompo").click();
  await cabe(page, `taller ${nombre}`);
  await foto(page, `taller-${nombre}`);
  await boton(page, "Listo").click();
  await boton(page, "Al patio").click();
  await cabe(page, `reta ${nombre}`);
  await foto(page, `reta-${nombre}`);
  await boton(page, "Éntrale").click();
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
  await boton(page, "Tu trompo").click();
  assert.deepEqual(await pantalla(page), ["taller"]);
  // Con el nombre a medio escribir, atrás también lo guarda.
  await page.getByLabel("Tu trompo").fill("El Ñoño");
  await atras(page);
  await enfocado(page, "a-taller");
  assert.equal(await page.textContent("#mio"), "El Ñoño");
  await boton(page, "Al patio").click();
  assert.deepEqual(await pantalla(page), ["reta"]);
  await atras(page);
  await enfocado(page, "a-reta");
  assert.deepEqual(await pantalla(page), ["inicio"]);
}

/** De Inicio a jugar, dos toques. A media partida, salir se confirma. */
async function sale(page) {
  await boton(page, "Al patio").click();
  await boton(page, "Éntrale").click();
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
  await enfocado(page, "a-reta");
  await page.waitForFunction(() => history.state.hondo === 0);
  // «Adelante» no revive la partida que dejaste.
  await page.evaluate(() => history.forward());
  await page.waitForFunction(() => history.state.hondo === 0);
  assert.deepEqual(await pantalla(page), ["inicio"]);
}

async function otraVez(page) {
  await boton(page, "Al patio").click();
  await boton(page, "Éntrale").click();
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
  await boton(page, "Al patio").click();
  await boton(page, "Éntrale").click();
  await gana(page);
  await atras(page);
  await enFase(page, "arma");
  await page.waitForFunction(() => history.state.hondo === 0);
  assert.deepEqual(await pantalla(page), ["inicio"]);
}

/** La ficha de antes sigue siendo tu trompo, y La reta recuerda al rival. */
async function recuerda(page) {
  assert.equal(await page.textContent("#mio"), VIEJA.nombre);
  assert.equal(
    await page.evaluate(() => window.__trompo.pinta.semilla),
    VIEJA.semilla,
  );
  for (const id of Object.values(VIEJA.elige))
    assert.ok(await page.isChecked(`input[value=${id}]`), id);
  await boton(page, "Al patio").click();
  await page.getByText("novato", { exact: true }).click();
  // Recargar a media partida regresa a Inicio, y atrás no se atora.
  await boton(page, "Éntrale").click();
  await enFase(page, "lanza");
  await page.reload();
  await boton(page, "Al patio").waitFor();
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
  await boton(page, "Al patio").waitFor();
  await recuerda(page);
  for (const [nombre, width, height] of TAMANOS) {
    await page.setViewportSize({ width, height });
    await recorre(page, nombre);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await regresa(page);
  await sale(page);
  await otraVez(page);
  assert.deepEqual(errores, []);
  await contexto.close();
}
