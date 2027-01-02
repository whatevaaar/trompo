// El taller (ADR 0042): escoges cabeza, cuerpo o punta, tocas una pieza y tu trompo la
// prueba ahí mismo; abajo se compara con la que trae. Nada cambia hasta que se la pones.
import { cartas, probando } from "../../piezas/banco.js";
import { compara } from "../../piezas/comparar.js";
import { ROTA } from "../../piezas/estados.js";
import { PARTES, comoSeLee } from "../opciones.js";
import { $, escribe, nodo, oculto } from "../pagina.js";
import { comoVa, frase, hazlo, nota, seOye } from "./dichos.js";
/** @import { Lugar } from "../../piezas/catalogo.js" */
/** @import { Carta } from "../../piezas/banco.js" */
/** @import { Pedidos } from "./banco.js" */

// Hasta dónde llega la que más tiene (% de la cuerda).
const ORILLA = 96;
/** Cuál de las dos está más a la derecha, para quien no lo ve.
 * @type {(de: number, a: number) => string} */
const contra = (de, a) => {
  if (Math.abs(a - de) < 1 / ORILLA) return "igual";
  return a > de ? "más" : "menos";
};

/** @param {Pedidos} on */
export function piezas(on) {
  /** @type {Lugar} */
  let lugar = "cuerpo";
  /** La que se está viendo, por su número; vacío, la que trae. */
  let mira = "";
  /** Las cartas de ahora. @type {Carta[]} */
  let van = [];

  const partes = PARTES.map(({ id, rotulo }) => {
    const b = nodo("button", `parte-${id}`, rotulo);
    b.type = "button";
    b.addEventListener("click", () => {
      on.suena("toca");
      cambiaDeLugar(id);
    });
    return b;
  });
  const echalo = nodo("button", "echalo principal", "Échalo");
  echalo.type = "button";
  echalo.id = "echalo";
  echalo.addEventListener("click", () => {
    on.ensena("frente");
    on.echalo();
  });
  const estrado = /** @type {HTMLElement} */ (
    document.querySelector("#taller .estrado")
  );
  const grupo = nodo("div", "partes", ...partes);
  grupo.role = "group";
  grupo.ariaLabel = "Qué parte";
  estrado.append(grupo, echalo);

  const tira = nodo("ul", "tira");
  const dice = nodo("p", "frase");
  dice.role = "status";
  const cuerdas = nodo("ul", "cuerdas");
  const sabe = nodo("p", "nota");
  const [uno, dos] = [nodo("button", ""), nodo("button", "principal")];
  uno.type = dos.type = "button";
  const hoja = nodo(
    "div",
    "hoja",
    dice,
    cuerdas,
    sabe,
    nodo("div", "botones", uno, dos),
  );
  $("taller-pie").append(tira, hoja);

  const puesta = () => van.find((c) => c.puesta) ?? van[0];
  const mirada = () => van.find((c) => c.pieza.id === mira) ?? puesta();

  /** @type {(otro: Lugar, cual?: string) => void} */
  function cambiaDeLugar(otro, cual = "") {
    lugar = otro;
    van = cartas(on.juego(), lugar);
    on.ensena(lugar);
    escoge(cual, true);
    requestAnimationFrame(asoma);
  }
  /** La que se ve, en medio de la tira. */
  function asoma() {
    const suya = tira.querySelector("[aria-pressed=true]");
    suya?.scrollIntoView({ block: "nearest", inline: "center" });
  }
  /** Se la enseña puesta, sin ponérsela. @type {(cual: string, ya?: boolean) => void} */
  function escoge(cual, ya = false) {
    const antes = mira;
    mira = cual === puesta().pieza.id ? "" : cual;
    if (mira !== antes || ya)
      on.prueba(mira ? probando(on.juego(), mirada().pieza) : null);
    pinta();
  }
  /** @type {(c: Carta) => HTMLElement} */
  function carta(c) {
    const foto = nodo("canvas", "recorte");
    const timbre = nodo("canvas", "timbre");
    const b = nodo(
      "button",
      `carta ${c.como}`,
      foto,
      nodo("b", "", comoSeLee(c.pieza.modelo)),
      nodo("small", ""),
    );
    b.type = "button";
    b.dataset.pieza = c.pieza.id;
    b.ariaLabel = seOye(c);
    b.addEventListener("click", () => {
      on.suena("toca");
      on.ensena(lugar);
      escoge(c.pieza.id);
    });
    if (c.vecino) b.append(timbre);
    return nodo("li", "", b);
  }
  /** La tira, si cambió. */
  function pintaTira() {
    const { pinta: tuya } = on.mio();
    const clave = JSON.stringify([van, tuya]);
    if (tira.dataset.trae !== clave) {
      tira.dataset.trae = clave;
      tira.replaceChildren(...van.map(carta));
      van.forEach((c, i) => {
        const [foto, timbre] = tira.children[i].querySelectorAll("canvas");
        on.foto(foto, { pieza: c.pieza, tuya });
        if (timbre) on.foto(timbre, { vecino: c.vecino });
      });
    }
    const suya = mirada();
    van.forEach((c, i) => {
      const b = /** @type {HTMLElement} */ (tira.children[i].firstElementChild);
      b.ariaPressed = String(c === suya);
      b.classList.toggle("puesta", c.puesta);
      escribe(
        /** @type {HTMLElement} */ (b.querySelector("small")),
        comoVa(c, c === suya),
      );
    });
  }
  /** Una cuerda por medida: dónde queda la que trae y dónde la nueva.
   * @type {(c: Carta, traes: Carta) => HTMLElement[]} */
  function susCuerdas(c, traes) {
    const [de, a] = [traes.pieza.modelo, c.pieza.modelo];
    const dos = de !== a;
    return compara(lugar, de, a).map((m) => {
      const [trae, nueva] = [nodo("i", "trae"), nodo("i", "nueva")];
      trae.style.translate = `${m.de * ORILLA}cqw`;
      nueva.style.translate = `${m.a * ORILLA}cqw`;
      const cuerda = nodo("span", "cuerda", ...(dos ? [trae, nueva] : [trae]));
      const suena = dos ? `: ${contra(m.de, m.a)}` : "";
      return nodo("li", "", nodo("b", "", m.rotulo), oculto(suena), cuerda);
    });
  }
  /** @type {(b: HTMLButtonElement, texto: string, haz: () => void, apagado?: boolean) => void} */
  function boton(b, texto, haz, apagado = false) {
    b.hidden = !texto;
    escribe(b, texto);
    b.ariaDisabled = String(apagado);
    b.onclick = () => {
      if (b.ariaDisabled !== "true") haz();
    };
  }
  function pinta() {
    van = cartas(on.juego(), lugar);
    if (mira && !van.some((c) => c.pieza.id === mira)) mira = "";
    const [c, traes] = [mirada(), puesta()];
    const fijo = on.armario.fijo();
    $("taller").classList.toggle("fijo", fijo);
    for (const e of [grupo, tira, cuerdas]) e.hidden = fijo;
    if (fijo) return completo();
    partes.forEach((b, i) => (b.ariaPressed = String(PARTES[i].id === lugar)));
    pintaTira();
    // El pro en un renglón y el contra en el otro.
    const suFrase = frase(c, traes.pieza.modelo);
    escribe(dice, suFrase.replace(". Pero", ".\nPero"));
    cuerdas.replaceChildren(...susCuerdas(c, traes));
    if (c !== traes && cuerdas.children.length)
      cuerdas.append(
        nodo(
          "li",
          "cual",
          nodo("span", "trae", comoSeLee(traes.pieza.modelo)),
          nodo("span", "nueva", comoSeLee(c.pieza.modelo)),
        ),
      );
    const aMedias = on.armario.aMedias();
    escribe(sabe, nota(c, aMedias, van.length));
    botones(c, !!aMedias);
  }
  /** Traes uno de los que no se desarman: aquí solo se arma el tuyo. */
  function completo() {
    escribe(dice, `${on.mio().nombre} no se desarma.`);
    escribe(sabe, on.armario.aMedias());
    boton(uno, "Traer el mío", () => on.elMio(), !!on.armario.aMedias());
    boton(dos, "Píntalo", () => on.abre("pintura"));
  }
  /** @type {(c: Carta, quieta: boolean) => void} */
  function botones(c, quieta) {
    const { id, estado, inicial } = c.pieza;
    if (c.puesta) {
      const quita = () => {
        on.armario.quita(lugar);
        on.cambia("pieza");
      };
      boton(uno, inicial ? "" : hazlo("Quitár", lugar), quita, quieta);
      return boton(dos, "Píntalo", () => on.abre("pintura"));
    }
    boton(uno, "Como estaba", () => {
      on.suena("toca");
      escoge("");
      asoma();
    });
    const pon = () => {
      on.armario.pon(lugar, id);
      mira = "";
      on.cambia("pieza");
      on.prueba(null);
    };
    const nada = c.como === "falta" || estado === ROTA;
    boton(dos, nada ? "" : hazlo("Ponér", lugar), pon, quieta);
  }
  return {
    pinta,
    /** `cual`: «cuerpo:g3». @type {(cual: string) => void} */
    abre(cual) {
      const [parte] = cual.split(":");
      const suya = PARTES.find((p) => p.id === parte)?.id;
      cambiaDeLugar(suya ?? lugar);
    },
    /** Lo que no se puso, no se queda. */
    cierra() {
      if (mira) on.prueba(null);
      mira = "";
    },
  };
}
