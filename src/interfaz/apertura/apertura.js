// La apertura (ADR 0044): te llega una caja por correo con una carta de tu abuelo y su
// trompo, y te vas a la cuadra. Nada avanza hasta que tú lo mueves. Baja aparte y solo
// la primera vez; la carta se puede volver a leer.
import { entre } from "../../base/num.js";
import { CARTA } from "../../piezas/carta.js";
import { GOLPES } from "../../piezas/renegado.js";
import { cuerda } from "../cuerda.js";
import { nodo } from "../pagina.js";
import { arrastra } from "./arrastra.js";
import {
  ADENTRO,
  CAJITA,
  CAMION,
  GARABATOS,
  MECATE,
  PAQUETE,
  PUERTA,
  calle,
} from "./dibujos.js";
import { FOTO, enLaMano } from "./renegado.js";
/** @import { Jalon, Lado } from "../../entrada/gesto.js" */

// Cuánto se jala el mecate y cuánto se raspa la cajita (px).
const JALA = 150;
const RASPA = 170;
const CAJITA_VA = 30;
const GOLPE = { total: Object.keys(GOLPES).length };
/** Lo que tarda una cosa en dejar ver la que sigue (ms). */
const TARDA = { cambia: 450, abre: 700, prende: 900, viaje: 11000, cae: 900 };

/** @typedef {"timbre" | "papel" | "lluvia" | "viento" | "golpe" | "nudo" | "frota" | "prende" | "motor"} Ruido */
/**
 * @typedef {object} Pedidos
 * @property {(lienzo: HTMLCanvasElement, vueltas: number, lista: () => void) => void} foto
 *   El Renegado por todos lados
 * @property {(que: Ruido) => void} suena
 * @property {(si: boolean) => void} tapa  si esto cubre la cuadra, que no se dibuje
 * @property {() => Lado} ultimo
 * @property {(j: Jalon) => void} tira  el primer tiro
 */
/** @typedef {(en: HTMLElement, sigue: () => void) => (() => void) | void} Escena  → lo
 *   que hay que soltar al irse */

/** Un dibujo ya hecho, a la página. @type {(clase: string, dibujo: string) => HTMLElement} */
function pinta(clase, dibujo) {
  const e = nodo("div", clase);
  e.innerHTML = dibujo;
  return e;
}
/** @type {(texto: string) => HTMLElement} */
const dicho = (texto) => nodo("p", "narra", texto);
/** @type {(texto: string) => HTMLElement} */
const pistaDe = (texto) => nodo("p", "pista", texto);
/** @type {(clase: string, nombre: string) => HTMLButtonElement} */
function boton(clase, nombre) {
  const b = nodo("button", clase);
  b.type = "button";
  b.ariaLabel = nombre;
  return b;
}

/** La hoja, con su letra y sus garabatos. */
function hoja() {
  const renglones = CARTA.map(({ dice, dibujo, firma }) => {
    const p = nodo("p", firma ? "firma" : "", dice);
    if (dibujo) p.prepend(pinta("margen", GARABATOS[dibujo]));
    return p;
  });
  const papel = nodo("div", "hoja-de-carta", ...renglones);
  papel.tabIndex = 0;
  papel.role = "document";
  papel.ariaLabel = "La carta de tu abuelo";
  return papel;
}
/** Los garabatos se mueven cuando se llega a ellos.
 * @type {(papel: HTMLElement, llega?: () => void) => () => void} */
function despierta(papel, llega) {
  const mira = new IntersectionObserver(
    (vistos) => {
      for (const { isIntersecting, target } of vistos) {
        target.classList.toggle("vivo", isIntersecting);
        if (isIntersecting && target.querySelector(".lluvia")) llega?.();
      }
    },
    { root: papel, threshold: 1 / 2 },
  );
  for (const g of papel.querySelectorAll(".margen")) mira.observe(g);
  return () => mira.disconnect();
}

/** @param {Pedidos} on */
export function apertura({ foto, suena, tapa, ultimo, tira }) {
  const caja = nodo("dialog", "");
  caja.id = "apertura";
  caja.tabIndex = -1;
  caja.ariaLabel = "La caja de tu abuelo";
  const salta = boton("salta", "Saltar");
  salta.append("Saltar");
  /** Lo que suelta la escena que se ve. */
  let suelta = () => {};

  /** @type {Escena} */
  function paquete(en, sigue) {
    const suyo = boton("paquete", "Abrir la caja");
    suyo.append(
      pinta(
        "",
        `<svg viewBox="-6 0 272 262" aria-hidden="true">${PAQUETE}${MECATE}</svg>`,
      ),
    );
    en.append(
      pinta("lleno", PUERTA),
      suyo,
      dicho("Tocaron el timbre"),
      pistaDe("Toca la caja"),
    );
    suena("timbre");
    suyo.addEventListener("click", sigue);
  }
  /** @type {Escena} */
  function mecate(en, sigue) {
    const cajon = pinta(
      "de-cerca",
      `<svg viewBox="-6 0 272 262" aria-hidden="true">${PAQUETE}${MECATE}</svg>`,
    );
    const punta = boton("punta", "Jalar el mecate");
    punta.append(nodo("i", ""));
    const pista = pistaDe("Jala el mecate");
    en.append(cajon, punta, dicho("Es de tu abuelo"), pista);
    let abierto = false;
    /** @type {(k: number) => void} */
    const va = (k) => en.style.setProperty("--tira", String(k));
    function abre() {
      if (abierto) return;
      abierto = true;
      va(1);
      en.classList.add("abierto");
      suena("nudo");
      setTimeout(sigue, TARDA.abre);
    }
    arrastra(punta, {
      mueve({ dx, dy }) {
        if (abierto) return;
        const k = entre(Math.hypot(dx, Math.max(0, dy)) / JALA, 0, 1);
        va(k);
        if (k === 1) abre();
      },
      suelta: () => abierto || va(0),
      teclado: abre,
    });
  }
  /** @type {Escena} */
  function carta(en, sigue) {
    const papel = hoja();
    const dobla = boton("principal", "Doblar la carta");
    dobla.append("Doblar la carta");
    dobla.addEventListener("click", sigue);
    papel.append(dobla);
    en.append(papel);
    suena("papel");
    papel.focus({ preventScroll: true });
    return despierta(papel, () => suena("lluvia"));
  }
  const fotos = nodo("canvas", "");
  fotos.width = fotos.height = FOTO.lado;
  fotos.dataset.suelto = "";
  let listas = false;
  let alLlegar = () => {};
  /** @type {Escena} */
  function renegado(en, sigue) {
    const titulo = dicho("Viene lleno de polvo");
    const pista = pistaDe("Límpialo con el dedo");
    const ya = boton("principal", "¿Y la cuerda?");
    ya.append("¿Y la cuerda?");
    ya.hidden = true;
    ya.addEventListener("click", sigue);
    const { caja: trompo, llega } = enLaMano({
      fotos,
      frota: () => suena("frota"),
      limpio() {
        suena("golpe");
        titulo.textContent = "El Renegado";
        pista.textContent = "Dale vuelta: trae tres golpes";
      },
      halla(g, cuantos) {
        suena(
          /** @type {const} */ ({
            mella: "golpe",
            raspon: "viento",
            rajada: "lluvia",
          })[g],
        );
        const faltan = GOLPE.total - cuantos;
        if (faltan)
          pista.textContent = faltan > 1 ? "Le faltan dos" : "Le falta uno";
        else {
          titulo.textContent = "Cada golpe es de alguien";
          pista.textContent = "";
          ya.hidden = false;
        }
      },
    });
    en.append(nodo("div", "periodico"), trompo, titulo, pista, ya);
    suena("papel");
    if (listas) llega();
    else alLlegar = llega;
    return () => void (alLlegar = () => {});
  }
  /** @type {Escena} */
  function falta(en, sigue) {
    const cajita = boton("la-cajita", "Raspar la cajita");
    cajita.append(pinta("", CAJITA));
    en.append(
      pinta("lleno", ADENTRO),
      cajita,
      dicho("Falta la cuerda"),
      pistaDe("Raspa la cajita"),
      nodo("div", "lumbre", nodo("i", ""), nodo("i", ""), nodo("i", "")),
    );
    let [raspado, antes, prendio] = [0, 0, false];
    function prende() {
      if (prendio) return;
      prendio = true;
      en.classList.add("prende");
      suena("prende");
      setTimeout(sigue, TARDA.prende);
    }
    arrastra(cajita, {
      mueve({ dx }) {
        raspado += Math.abs(dx - antes);
        antes = dx;
        cajita.style.setProperty(
          "--corre",
          `${entre(dx, -CAJITA_VA, CAJITA_VA)}px`,
        );
        if (raspado > RASPA) prende();
      },
      suelta() {
        antes = 0;
        cajita.style.setProperty("--corre", "0px");
      },
      teclado: prende,
    });
  }
  /** @type {Escena} */
  function camion(en, sigue) {
    const ventana = nodo("div", "ventana");
    ventana.innerHTML = calle("casa") + calle("color");
    en.append(
      nodo("div", "encuadre", ventana),
      pinta("lleno", CAMION),
      dicho("Rumbo a la cuadra"),
      pistaDe("Toca para llegar"),
    );
    suena("motor");
    const reloj = setTimeout(sigue, TARDA.viaje);
    en.addEventListener("click", sigue);
    return () => clearTimeout(reloj);
  }
  /** @type {Escena} */
  function tiro(en, sigue) {
    const argolla = boton("argolla", "Jalar la cuerda");
    argolla.append(nodo("i", ""), nodo("b", "", "Jala"));
    const pista = pistaDe("Para donde se te acomode");
    en.append(dicho("El primer tiro"), pista, argolla);
    tapa(false);
    caja.classList.add("en-la-cuadra");
    /** @type {(j: Jalon) => void} */
    function jala(j) {
      en.classList.add("tirado");
      tira(j);
      setTimeout(sigue, TARDA.cae);
    }
    const suya = cuerda(argolla, {
      ultimo,
      pulsa: () => {},
      jala,
      tantea(lado) {
        const hacia = lado < 0 ? "izquierda" : "derecha";
        pista.textContent = lado
          ? `Gira a la ${hacia}`
          : "Para donde se te acomode";
      },
    });
    argolla.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ")
        jala({ fuerza: 1, jalon: 1 / 2, lado: ultimo() });
    });
    return suya.deja;
  }

  /** Va una tras otra y avisa al acabar.
   * @type {(escenas: Record<string, Escena>, fin: () => void) => void} */
  function corre(escenas, fin) {
    const cuales = Object.keys(escenas);
    let va = -1;
    /** @type {HTMLElement | null} */
    let antes = null;
    /** @type {(n: number) => void} */
    function ve(n) {
      // Dos toques seguidos no se saltan una.
      if (n !== va + 1) return;
      va = n;
      suelta();
      suelta = () => {};
      const vieja = antes;
      const cual = cuales[n];
      if (!cual) return fin();
      const en = nodo("div", `escena es-${cual}`);
      antes = en;
      caja.dataset.escena = cual;
      caja.append(en);
      suelta = escenas[cual](en, () => ve(n + 1)) ?? (() => {});
      if (!vieja) return;
      vieja.classList.add("se-va");
      vieja.inert = true;
      setTimeout(() => vieja.remove(), TARDA.cambia);
    }
    ve(0);
  }
  function cierra() {
    if (!caja.isConnected) return;
    suelta();
    suelta = () => {};
    caja.close();
    caja.remove();
    caja.replaceChildren();
    caja.className = "";
  }
  return {
    /** Completa. Acaba con el primer tiro o si se salta. @type {() => Promise<void>} */
    abre: () =>
      new Promise((ok) => {
        foto(fotos, FOTO.vueltas, () => {
          listas = true;
          alLlegar();
        });
        const fin = () => {
          if (!caja.open) return;
          cierra();
          tapa(false);
          ok();
        };
        caja.append(salta);
        salta.onclick = fin;
        caja.oncancel = (e) => e.preventDefault();
        document.body.append(caja);
        caja.showModal();
        tapa(true);
        // Si no, lo escogido al abrir es «Saltar».
        caja.focus();
        corre({ paquete, mecate, carta, renegado, falta, camion, tiro }, fin);
      }),
    /** Nada más la carta, para volver a leerla. @type {() => void} */
    lee() {
      caja.oncancel = null;
      caja.onclose = cierra;
      document.body.append(caja);
      caja.showModal();
      corre({ carta }, cierra);
    },
  };
}
/** @typedef {ReturnType<typeof apertura>} Apertura */
