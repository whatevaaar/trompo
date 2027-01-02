// La mesa de pintura (ADR 0042): color, letra, adorno, cono y madera, cada uno por su
// lado. El trompo cambia al tocar; si dos no combinan, lo demás se acomoda solo.
import { CAMPANAS, CUADRA } from "../../piezas/campanas.js";
import { combina } from "../../piezas/combina.js";
import { FAMILIAS, sePinta } from "../../piezas/familias.js";
import { activo } from "../../piezas/juego.js";
import { OPCIONES, paraDibujar } from "../../piezas/pintado.js";
import { seLlaman } from "../armario.js";
import { $, escribe, nodo } from "../pagina.js";
import { bote } from "../pantallas/cosas.js";
/** @import { Campo, Guardada, Opcion } from "../../piezas/pintado.js" */
/** @import { Parte, Pedidos } from "./banco.js" */

/** @typedef {"color" | "letra" | "adorno" | "cono" | "madera"} Tema */
/** @type {{ id: Tema, rotulo: string, ensena: Parte }[]} */
const TEMAS = [
  { id: "color", rotulo: "Color", ensena: "frente" },
  { id: "letra", rotulo: "Letra", ensena: "frente" },
  { id: "adorno", rotulo: "Adorno", ensena: "adorno" },
  { id: "cono", rotulo: "Cono", ensena: "punta" },
  { id: "madera", rotulo: "Madera", ensena: "punta" },
];
/** Lo que se pinta de color, cada uno por su lado.
 * @type {{ id: "base" | "cara" | "filo" | "tapa", rotulo: string, lo: string }[]} */
const DONDE = [
  { id: "base", rotulo: "Fondo", lo: "el fondo" },
  { id: "cara", rotulo: "Nombre", lo: "el nombre" },
  { id: "filo", rotulo: "Rayas", lo: "las rayas" },
  { id: "tapa", rotulo: "Cabeza", lo: "la cabeza" },
];
/** @type {Record<string, string>} */
const SE_LEE = {
  rotulo: "de rótulo",
  manuscrita: "a mano",
  bloque: "de cartel",
  gorda: "gordita",
  clara: "clara",
  media: "miel",
  tostada: "tostada",
};
/** @type {(id: string) => string} */
const comoSeLee = (id) => SE_LEE[id] ?? id;
/** Quiénes dan esa pintura. @type {(cual: string) => string} */
const quienDa = (cual) =>
  seLlaman(
    CAMPANAS[CUADRA].pasos.find(
      ({ premio: p }) => p.que === "pintura" && p.cual === cual,
    )?.contra ?? [],
  );
/** @type {(g: Guardada, campo: Campo) => string} */
const valor = (g, campo) => ({ ...g, ...g.colores })[campo];

const TRAPO = {
  ve: "0 0 60 40",
  tela: "M9 9Q30 1 51 9L58 30 50 27 47 38 38 29 31 39 24 29 14 38 11 27 2 31Z",
  lazo: "M7 17Q30 23 53 17",
};
/** El trapo amarrado de un bote que falta ganar. */
function trapo() {
  const SVG = "http://www.w3.org/2000/svg";
  const [svg, tela, lazo] = ["svg", "path", "path"].map((n) =>
    document.createElementNS(SVG, n),
  );
  svg.setAttribute("viewBox", TRAPO.ve);
  svg.setAttribute("class", "trapo");
  svg.setAttribute("aria-hidden", "true");
  tela.setAttribute("d", TRAPO.tela);
  lazo.setAttribute("d", TRAPO.lazo);
  svg.append(tela, lazo);
  return svg;
}

/** @param {Pedidos} on @param {() => void} nombra */
export function pintura(on, nombra) {
  /** @type {Tema} */
  let tema = "color";
  /** @type {typeof DONDE[number]["id"]} */
  let donde = "base";
  /** Lo que llevas sin decidir, y de qué trompo. Si te sales, aquí te espera.
   * @type {{ de: string, g: Guardada } | null} */
  let va = null;
  let sabe = "";

  /** @type {(clase: string, rotulo: string, haz: () => void) => HTMLButtonElement} */
  function boton(clase, rotulo, haz) {
    const b = nodo("button", clase, rotulo);
    b.type = "button";
    b.addEventListener("click", haz);
    return b;
  }
  const temas = TEMAS.map(({ id, rotulo }) => {
    const b = boton("tema", "", () => {
      tema = id;
      sabe = "";
      on.suena("toca");
      voltea();
      pinta();
    });
    b.append(
      id === "color" ? bote("") : nodo("canvas", ""),
      nodo("b", "", rotulo),
    );
    return b;
  });
  const partes = DONDE.map(({ id, rotulo }) => {
    const b = boton("donde", "", () => {
      donde = id;
      sabe = "";
      on.suena("toca");
      voltea();
      pinta();
    });
    b.append(nodo("i", ""), rotulo);
    return b;
  });
  const lista = nodo("div", "opciones");
  lista.role = "group";
  const [fila, sub] = [
    nodo("div", "temas", ...temas),
    nodo("div", "dondes", ...partes),
  ];
  const dice = nodo("p", "nota");
  dice.role = "status";
  const fijo = nodo("p", "frase");
  const [como, asi] = [
    boton("", "Como estaba", () => {
      va = null;
      sabe = "";
      on.suena("toca");
      on.pinta(on.mio().pinta);
      pinta();
    }),
    boton("principal", "Así se queda", queda),
  ];
  $("pintura-pie").append(
    fila,
    sub,
    lista,
    fijo,
    dice,
    nodo("div", "botones", como, asi),
  );
  const suNombre = boton("", "Nombre", nombra);
  suNombre.id = "pintura-nombre";
  document.querySelector("#pintura .estrado")?.append(suNombre);

  const trompo = () => activo(on.juego());
  /** Cómo va quedando. */
  const ahora = () => (va?.de === trompo().id ? va.g : trompo().pinta);
  const iguales = () =>
    JSON.stringify(ahora()) === JSON.stringify(trompo().pinta);
  function voltea() {
    const suyo = TEMAS.find((t) => t.id === tema)?.ensena ?? "frente";
    on.ensena(tema === "color" && donde === "tapa" ? "cabeza" : suyo);
  }
  /** @type {() => Campo} */
  const campo = () => (tema === "color" ? donde : tema);

  /** @type {(o: Opcion) => void} */
  function escoge({ id, pide }) {
    on.suena("toca");
    voltea();
    if (pide && !on.juego().pinturas.includes(pide)) {
      sabe = `La ${pide} la dan ${quienDa(pide)}.`;
      return pinta();
    }
    const { pinta: g, movio } = combina(
      ahora(),
      campo(),
      id,
      on.juego().pinturas,
    );
    va = { de: trompo().id, g };
    const otros = DONDE.filter((d) => movio.includes(d.id));
    const cuales = otros.map((d) => d.lo).join(" y ");
    const aCual = otros.length === 1 ? ` a ${valor(g, otros[0].id)}` : "";
    sabe = cuales ? `Cambié ${cuales}${aCual} para que se lea.` : "";
    on.pinta(paraDibujar(g, trompo().nombre));
    pinta();
  }
  function queda() {
    if (!sePinta(trompo())) return on.otroTrompo();
    if (on.armario.aMedias()) return;
    if (iguales()) return on.cierra();
    const { colores, letra, adorno, cono, madera } = ahora();
    if (!on.repinta({ ...colores, letra, adorno, cono, madera })) return;
    va = null;
    on.cambia("pinta");
    on.cierra();
  }
  /** @type {(o: Opcion, ganadas: string[], g: Guardada) => HTMLElement} */
  function opcion(o, ganadas, g) {
    const tapada = !!o.pide && !ganadas.includes(o.pide);
    const b = boton("opcion-pinta", "", () => escoge(o));
    b.dataset.id = o.id;
    const esColor = tema === "color";
    const suyo = esColor ? bote(o.id) : nodo("canvas", "");
    const rotulo = tapada ? "de una junta" : comoSeLee(o.id);
    b.append(suyo, nodo("small", "", tapada ? "junta" : comoSeLee(o.id)));
    b.ariaLabel = tapada ? `${o.id}, ${rotulo}` : rotulo;
    b.ariaPressed = String(valor(g, campo()) === o.id);
    if (!tapada) return b;
    b.classList.add("tapada");
    b.append(trapo());
    return b;
  }
  function pintaOpciones() {
    const g = ahora();
    const { pinturas } = on.juego();
    const opciones = OPCIONES[campo()];
    const clave = JSON.stringify([campo(), g, pinturas]);
    if (lista.dataset.trae === clave) return;
    const conFoco = lista.contains(document.activeElement)
      ? /** @type {HTMLElement} */ (document.activeElement).dataset.id
      : "";
    lista.dataset.trae = clave;
    lista.dataset.cuantas = String(opciones.length);
    lista.replaceChildren(...opciones.map((o) => opcion(o, pinturas, g)));
    const p = paraDibujar(g, trompo().nombre);
    lista.querySelectorAll("canvas").forEach((c, i) => {
      on.muestra(c, campo(), opciones[i].id, p);
    });
    if (conFoco)
      /** @type {HTMLElement | null} */ (
        lista.querySelector(`[data-id="${conFoco}"]`)
      )?.focus();
  }
  function pinta() {
    const t = trompo();
    const suya = sePinta(t);
    const g = ahora();
    $("pintura").classList.toggle("fija", !suya);
    for (const e of [fila, lista, dice, como]) e.hidden = !suya;
    sub.hidden = !suya || tema !== "color";
    lista.classList.toggle("alta", tema !== "color");
    lista.classList.toggle("nombres", tema === "letra");
    fijo.hidden = suya;
    asi.hidden = false;
    if (!suya) {
      const familia = FAMILIAS[t.familia]?.nombre ?? "otro barrio";
      escribe(
        fijo,
        `Éste es de ${familia}: ya viene pintado de fábrica y así se luce. Lo tuyo es ponerle nombre.`,
      );
      const otro = on.juego().trompos.some((x) => sePinta(x));
      asi.hidden = !otro;
      asi.ariaDisabled = String(!!on.armario.aMedias());
      return escribe(asi, "Pintar otro");
    }
    TEMAS.forEach(({ id }, i) => {
      temas[i].ariaPressed = String(id === tema);
      const [lienzo] = temas[i].querySelectorAll("canvas");
      const p = paraDibujar(g, t.nombre);
      if (lienzo && id !== "color") on.muestra(lienzo, id, valor(g, id), p);
      else temas[i].firstElementChild?.setAttribute("class", clase(g));
    });
    DONDE.forEach(({ id }, i) => {
      partes[i].ariaPressed = String(id === donde);
      const gota = /** @type {HTMLElement} */ (partes[i].firstElementChild);
      gota.className = `de-${g.colores[id]}`;
    });
    pintaOpciones();
    const aMedias = on.armario.aMedias();
    escribe(
      dice,
      sabe || (aMedias && `${aMedias}: ya escogió contra tu color.`),
    );
    const sin = iguales();
    como.ariaDisabled = String(sin);
    asi.ariaDisabled = String(!!aMedias);
    escribe(asi, "Así se queda");
  }
  /** @type {(g: Guardada) => string} */
  const clase = (g) => `bote de-${g.colores.base}`;
  return {
    pinta,
    /** `nueva`: la pintura que acabas de ganar. @type {(nueva: string) => void} */
    abre(nueva) {
      sabe = "";
      if (nueva) {
        [tema, donde] = ["color", "base"];
        sabe = `¡Ya es tuya la ${nueva}! Tócala para estrenarla.`;
      }
      if (sePinta(trompo()) && !iguales()) {
        on.pinta(paraDibujar(ahora(), trompo().nombre));
        sabe ||= "Así lo dejaste: falta decir si se queda.";
      }
      voltea();
    },
    cierra() {
      if (sePinta(trompo())) on.pinta(on.mio().pinta);
    },
  };
}
