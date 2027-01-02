// La apertura (ADR 0044): te llega una caja por correo con una carta de tu abuelo y su
// trompo, y te vas a la cuadra. Nada avanza hasta que tú lo mueves. Baja aparte y solo
// la primera vez; la carta se puede volver a leer.
import { entre } from "../../base/num.js";
import { CARTA } from "../../piezas/carta.js";
import { GOLPES } from "../../piezas/renegado.js";
import { cuerda } from "../cuerda.js";
import { nodo } from "../pagina.js";
import { arrastra } from "./arrastra.js";
import { GARABATOS } from "./dibujos.js";
import { enLaMano } from "./renegado.js";
/** @import { Jalon, Lado } from "../../entrada/gesto.js" */

// Cuánto se jala el mecate y cuánto se raspa la cajita (px).
const JALA = 150;
const RASPA = 170;
const CAJITA_VA = 90;
const GOLPE = { total: Object.keys(GOLPES).length };
/** Lo que se oye en cada golpe: una pista de quién es. */
const AL_HALLAR = /** @type {const} */ ({
  mella: "golpe",
  raspon: "viento",
  rajada: "lluvia",
});
/** Lo que tarda una cosa en dejar ver la que sigue (ms). */
const TARDA = { cambia: 450, abre: 1900, prende: 1300, viaje: 11000, cae: 900 };

/** @typedef {"timbre" | "papel" | "lluvia" | "viento" | "golpe" | "nudo" | "frota" | "prende" | "motor"} Ruido */
/** Lo que se ve detrás, en 3D.
 * @typedef {object} Foro
 * @property {(t: "puerta" | "mecate" | "carta" | "renegado" | "falta" | "camion") => void} toma
 * @property {(k: number) => void} jala  el mecate, de 0 a 1
 * @property {() => void} abre
 * @property {() => void} saca  la carta
 * @property {(x: number, y: number) => number} frota  → qué parte ya está limpia
 * @property {() => boolean} listo  si ya se puede limpiar
 * @property {() => void} limpio
 * @property {(k: number) => void} gira  a qué parte de la vuelta
 * @property {(x: number) => void} raspa  de -1 a 1
 * @property {() => void} prende
 * @property {(k: number) => void} viaja  qué parte del camino lleva
 */
/**
 * @typedef {object} Pedidos
 * @property {() => Foro} monta
 * @property {() => void} desmonta  y se ve otra vez la cuadra
 * @property {(que: Ruido) => void} suena
 * @property {() => Lado} ultimo
 * @property {(j: Jalon) => void} tira  el primer tiro
 */
/** @typedef {(en: HTMLElement, sigue: () => void) => (() => void) | void} Escena  → lo
 *   que hay que soltar al irse */

/** Un garabato, a la página. @type {(clase: string, dibujo: string) => HTMLElement} */
function pinta(clase, dibujo) {
  const e = nodo("div", clase);
  e.innerHTML = dibujo;
  return e;
}
/** @type {(texto: string) => HTMLElement} */
const narra = (texto) => nodo("p", "narra", texto);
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
export function apertura({ monta, desmonta, suena, ultimo, tira }) {
  const caja = nodo("dialog", "");
  caja.id = "apertura";
  caja.tabIndex = -1;
  caja.ariaLabel = "La caja de tu abuelo";
  const salta = boton("salta", "Saltar");
  salta.append("Saltar");
  /** @type {Foro} */
  let foro;
  /** Lo que suelta la escena que se ve. */
  let suelta = () => {};

  /** @type {Escena} */
  function paquete(en, sigue) {
    foro.toma("puerta");
    const suyo = boton("paquete mano", "Abrir la caja");
    en.append(suyo, narra("Tocaron el timbre"), pistaDe("Toca la caja"));
    suena("timbre");
    suyo.addEventListener("click", sigue);
  }
  /** @type {Escena} */
  function mecate(en, sigue) {
    foro.toma("mecate");
    const punta = boton("punta mano", "Jalar el mecate");
    en.append(punta, narra("Es de tu abuelo"), pistaDe("Jala el mecate"));
    let abierto = false;
    function abre() {
      if (abierto) return;
      abierto = true;
      foro.abre();
      foro.toma("carta");
      suena("nudo");
      setTimeout(sigue, TARDA.abre);
    }
    arrastra(punta, {
      mueve({ dx, dy }) {
        if (abierto) return;
        const k = entre(Math.hypot(dx, Math.max(0, dy)) / JALA, 0, 1);
        foro.jala(k);
        if (k === 1) abre();
      },
      suelta: () => abierto || foro.jala(0),
      teclado: abre,
    });
  }
  /** @type {Escena} */
  function carta(en, sigue) {
    foro?.saca();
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
  /** @type {Escena} */
  function renegado(en, sigue) {
    foro.toma("renegado");
    const titulo = narra("Viene lleno de polvo");
    const pista = pistaDe("Límpialo con el dedo");
    const ya = boton("principal", "¿Y la cuerda?");
    ya.append("¿Y la cuerda?");
    ya.hidden = true;
    ya.addEventListener("click", sigue);
    const trompo = enLaMano({
      frota(x, y) {
        suena("frota");
        return foro.frota(x, y);
      },
      gira: foro.gira,
      limpio() {
        foro.limpio();
        suena("golpe");
        titulo.textContent = "El Renegado";
        pista.textContent = "Dale vuelta: trae tres golpes";
      },
      halla(g, cuantos) {
        suena(AL_HALLAR[g]);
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
    en.append(trompo, titulo, pista, ya);
    suena("papel");
    let cuadro = 0;
    const espera = () => {
      if (foro.listo()) trompo.classList.add("llego");
      else cuadro = requestAnimationFrame(espera);
    };
    espera();
    return () => cancelAnimationFrame(cuadro);
  }
  /** @type {Escena} */
  function falta(en, sigue) {
    foro.toma("falta");
    const cajita = boton("la-cajita mano", "Raspar la cajita");
    en.append(
      cajita,
      narra("Falta la cuerda"),
      pistaDe("Raspa el cerillo"),
      nodo("div", "lumbre", nodo("i", ""), nodo("i", ""), nodo("i", "")),
    );
    let [raspado, antes, prendio] = [0, 0, false];
    function prende() {
      if (prendio) return;
      prendio = true;
      foro.prende();
      en.classList.add("prende");
      suena("prende");
      setTimeout(sigue, TARDA.prende);
    }
    arrastra(cajita, {
      mueve({ dx }) {
        raspado += Math.abs(dx - antes);
        antes = dx;
        if (!prendio) foro.raspa(entre(dx / CAJITA_VA, -1, 1));
        if (raspado > RASPA) prende();
      },
      suelta() {
        antes = 0;
      },
      teclado: prende,
    });
  }
  /** @type {Escena} */
  function camion(en, sigue) {
    foro.toma("camion");
    en.append(narra("Rumbo a la cuadra"), pistaDe("Toca para llegar"));
    suena("motor");
    const desde = performance.now();
    let cuadro = 0;
    const anda = () => {
      const k = (performance.now() - desde) / TARDA.viaje;
      foro.viaja(k);
      if (k >= 1) sigue();
      else cuadro = requestAnimationFrame(anda);
    };
    anda();
    en.addEventListener("click", sigue);
    return () => cancelAnimationFrame(cuadro);
  }
  /** @type {Escena} */
  function tiro(en, sigue) {
    const argolla = boton("argolla", "Jalar la cuerda");
    argolla.append(nodo("i", ""), nodo("b", "", "Jala"));
    const pista = pistaDe("Para donde se te acomode");
    en.append(narra("El primer tiro"), pista, argolla);
    desmonta();
    /** @type {(j: Jalon) => void} */
    function jala(j) {
      en.classList.add("tirado");
      tira(j);
      setTimeout(sigue, TARDA.cae);
    }
    argolla.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ")
        jala({ fuerza: 1, jalon: 1 / 2, lado: ultimo() });
    });
    return cuerda(argolla, {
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
        foro = monta();
        caja.classList.add("con-foro");
        const fin = () => {
          if (!caja.open) return;
          cierra();
          desmonta();
          ok();
        };
        caja.append(salta);
        salta.onclick = fin;
        caja.oncancel = (e) => e.preventDefault();
        document.body.append(caja);
        caja.showModal();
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
