// Lo que comparten los recorridos del menú: menu.js y tamanos.js.
import assert from "node:assert/strict";

// Lo mínimo que se toca con el dedo (px).
const DEDO = 44;
// El CI dibuja sin GPU: todo tarda más (ms).
const LENTO = 180000;
// Una ficha como la escribía la versión anterior al menú.
export const VIEJA = {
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
export const boton = (page, name) =>
  page.getByRole("button", { name, exact: true });
export const enFase = (page, f) => page.waitForSelector(`[data-fase=${f}]`);
/** Lo de adentro ya se alcanza. */
export const lista = (page, id) => page.waitForSelector(`#${id}.lista`);
export const cuadros = (page, n) =>
  page.evaluate(async (n) => {
    while (n--) await new Promise(requestAnimationFrame);
  }, n);
export const abre = async (page, id) => {
  await page.click(`#a-${id}`);
  await lista(page, id);
};

/** Un jalón corto de la cuerda, y a jugar. */
export async function jala(page) {
  const { x, y, width, height } = await page.locator("#cuerda").boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2, y + height / 2 + 90, { steps: 3 });
  await page.mouse.up();
  await enFase(page, "juega");
}

/** Lo que se toca cabe, no se encima y tiene buen tamaño. */
export async function cabe(page, donde) {
  const mal = await page.evaluate((min) => {
    const abre = document.querySelector("dialog[open]");
    const abierta =
      !document.querySelector("#taller[hidden]") ||
      !document.querySelector("#paga[hidden]") ||
      !document.querySelector("#reta[hidden]");
    const todo = [...(abre ?? document).querySelectorAll("button, input")]
      .map((e) => [e.id || e.textContent.trim(), e.getBoundingClientRect(), e])
      .filter(
        ([, r, e]) =>
          r.width &&
          // Fuera de su hilera: solo se alcanza con el teclado (ADR 0032).
          !e.classList.contains("oculto") &&
          e.checkVisibility({ visibilityProperty: true }),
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
export const foto = (page, que) =>
  page.screenshot({ path: `artifacts/menu-${que}.png` });

/** El menú con esa ficha guardada. `cierra` revisa que nada haya tronado. */
export async function entra({ browser, url }, width, height) {
  const contexto = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width, height },
  });
  await contexto.addInitScript((ficha) => {
    if (!localStorage.getItem("trompo.mio"))
      localStorage.setItem("trompo.mio", ficha);
  }, JSON.stringify(VIEJA));
  const page = await contexto.newPage();
  page.setDefaultTimeout(LENTO);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  await page.goto(url);
  await enFase(page, "arma");
  return {
    page,
    async cierra() {
      await contexto.close();
      assert.deepEqual(errores, []);
    },
  };
}
