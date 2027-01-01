// El menú: la caja de cerillos y la salida de la partida (ADR 0025). Dice qué se
// pidió, con el dedo o con el teclado; hacerlo le toca a quien lo usa.
import { LUGARES } from "../piezas/catalogo.js";
import { ESCENARIOS } from "../piezas/escenarios.js";
import { gesto } from "./arrastre.js";
import { bautizo } from "./bautizo.js";
import { blancos, llena, marcaReta } from "./blancos.js";
import { sabeDelCajon } from "./guardado.js";
import { caja } from "./caja.js";
import { camino } from "./camino.js";
import { acomoda } from "./hileras.js";
import { raspar } from "./raspar.js";
import { salida } from "./salida.js";
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Bolita } from "../piezas/trofeos.js" */
/** @import { Armario } from "./armario.js" */
/** @import { Marco } from "./blancos.js" */
/** @import { Dibujo } from "./caja.js" */
/** @import { Pantalla } from "./camino.js" */
/** @import { Estado } from "./hileras.js" */
/** @import { Eleccion } from "./opciones.js" */
/** @import { EnJuego } from "./salida.js" */

/** Las pantallas que son la caja de cerillos: cerrada, y abierta de cada lado.
 * @typedef {"inicio" | "taller" | "paga" | "reta"} Caja */
/**
 * @typedef {object} Cerillera  quien la dibuja y la mueve. Los recorridos van en
 *   partes del ancho de la pantalla
 * @property {(p: Caja | "tesoros") => void} ve
 * @property {(p: string) => boolean} llego  si ya se alcanza lo de esa pantalla
 * @property {(clave: string) => Marco | null} marco  dónde se ve algo (px)
 * @property {(clave: string) => void} brinca
 * @property {(dx: number) => void} lleva  el dedo trae la funda
 * @property {(vx: number) => Caja | "tesoros"} suelta  → en cuál queda
 * @property {(si: boolean) => void} senala  dónde quedan las piezas ganadas
 * @property {Recorre} hilera
 * @property {Cerillo} cerillo
 *
 * @typedef {object} Recorre  una hilera de piezas que no cabe, por su lugar
 * @property {(cual: string, dx: number) => void} lleva  lo que se movió el dedo
 * @property {(cual: string, vx: number) => void} suelta
 * @property {(clave: string) => void} asoma  corre hasta que esa se vea
 *
 * @typedef {object} Cerillo  dónde va el dedo se dice en partes de la lija
 * @property {(u: number, v: number) => void} toma
 * @property {(u: number, v: number) => void} lleva
 * @property {() => void} suelta
 * @property {() => void} brinca  lo tocaron sin raspar
 * @property {() => void} prende  se raspa solo
 * @property {() => void} apaga
 * @property {(si: boolean) => void} sabe  si ya no hay que enseñarle
 * @property {() => Roce} roce
 * @property {() => number} ganas  con cuántas prendió, de 0 a 1
 * @property {(f: () => void) => void} alPrender
 *
 * @typedef {{ rapidez: number, calor: number, corrio: number }} Roce  cómo va
 *   raspando: cm/s, de 0 a 1, y cm
 *
 * @typedef {object} Pedidos
 * @property {Armario} armario
 * @property {() => Bolita} bolita
 * @property {Estado} estado
 * @property {(como?: string) => void} cambia  algo de tu trompo o de su cajón;
 *   `como` suena, si cambió él
 * @property {(grupo: string, id: string) => void} escoge
 * @property {() => void} otraMano
 * @property {(nombre: string) => void} nombra
 * @property {() => void} otraPinta
 * @property {() => void} echa  a girar tu trompo
 * @property {(haz: () => void) => void} listo  en cuanto el lugar esté puesto
 * @property {() => void} juega      partida nueva, contra lo que diga La reta
 * @property {() => void} otraVez    los mismos trompos y el mismo rival
 * @property {() => void} sale
 * @property {() => EnJuego | null} enJuego  lo que se pierde si te rajas
 * @property {() => boolean} decidida  ya se sabe quién ganó la partida
 * @property {() => void} raja  se rinde y paga
 * @property {(r: Roce) => void} roza  cada cuadro, lo que raspa el cerillo
 * @property {(que: "corre" | "chispa" | "prende" | "llamarada") => void} avisa  que se oiga y se
 *   sienta
 * @property {Cerillera} cerillera
 * @property {Dibujo} caja  quién dibuja la caja de Tesoros
 *
 * @typedef {object} Menu
 * @property {() => void} arranca
 * @property {(f: string) => void} fase   la partida cambió de fase
 * @property {() => void} inicio  a la portada
 * @property {() => boolean} pausa  si se está preguntando
 * @property {() => void} cuadro
 * @property {(suyo: string) => void} dice  lo escogido, para quien no lo ve;
 *   `suyo`, el nombre de su pinta
 */

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
// Al volver a Inicio, el foco va al botón de donde saliste.
/** @type {Partial<Record<Pantalla, string>>} */
const DE = {
  taller: "a-taller",
  paga: "a-taller",
  reta: "a-reta",
  tesoros: "a-tesoros",
  pieza: "a-tesoros",
  acomoda: "a-tesoros",
};
/** @type {string[]} */
const MIAS = ["inicio", "taller", "paga", "reta"];
const LIJAS = ["jugar", "entrale"];
/** @type {Record<string, string>} */
const COMO = { devis: ", de a devis", bolita: ", a la bolita" };
/** @type {(grupo: string) => grupo is Lugar} */
const esPieza = (grupo) => LUGARES.includes(/** @type {Lugar} */ (grupo));
const HILERAS = [...LUGARES, "paga"];
// Bajar el dedo así (px) cierra la caja.
const BAJA = 50;

/** @type {(elige: Eleccion, on: Pedidos) => Menu} */
export function menu(elige, on) {
  const { cerillera, armario } = on;
  const { cerillo } = cerillera;
  const pantallas = MIAS.map($);
  const rotula = bautizo((n) => on.nombra(n));
  /** @type {Pantalla} */
  let pantalla = "inicio";
  let enPartida = false;
  /** La pieza recién ganada que se está señalando. */
  let nueva = "";
  llena(elige);
  const coloca = blancos(cerillera.marco);

  /** @type {(p: Pantalla) => void} */
  function muestra(p) {
    pantalla = p;
    for (const s of pantallas) s.hidden = s.id !== p;
    $("menu").hidden = !MIAS.includes(p);
    if (p !== "juego")
      cerillera.ve(MIAS.includes(p) ? /** @type {Caja} */ (p) : "tesoros");
  }
  const va = camino(history, {
    pon(p, antes) {
      rotula.cierra();
      if (antes === "juego") {
        enPartida = false;
        cerillo.apaga();
        on.sale();
      } else if (p !== "juego") on.avisa("corre");
      if (antes === "paga") armario.deja();
      else if (p === "taller") armario.abre();
      if (p === "taller") on.cambia();
      if (p === "taller" && nueva) cerillera.hilera.asoma(nueva);
      if (p !== "inicio") {
        cerillera.senala(false);
        nueva = "";
      }
      const enCaja = tesoros.pon(p);
      muestra(p);
      if (enCaja) return;
      coloca();
      // El foco sigue a la pantalla: a su título, o al botón de donde saliste.
      if (p === "inicio") $(DE[antes] ?? "jugar").focus();
      else if (p === "juego") $("salir").focus();
      else (p === "taller" && enPieza()) || $(p).querySelector("h2")?.focus();
    },
    enPartida: aMedias,
    atras() {
      if (!suSalida.abierta()) return suSalida.pregunta();
      // Sin esperar a que el navegador avise que cerró: puede venir otro atrás.
      suSalida.cierra();
      va.sigue();
    },
  });
  const suSalida = salida({
    enJuego: on.enJuego,
    raja: on.raja,
    sale: va.inicio,
    sigue: va.sigue,
  });
  const tesoros = caja(on.caja, va);
  /** La primera que ganas, una sola vez: dónde quedó. */
  function senala() {
    nueva = armario.estrena();
    if (!nueva) return;
    sabeDelCajon.guarda(true);
    cerillera.senala(true);
  }
  /** De regreso del pago, el foco va a la pieza, si hay. */
  function enPieza() {
    const clave = armario.mirada();
    /** @type {HTMLElement | null} */
    const suya = document.querySelector(`#taller [data-de="${clave}"]`);
    suya?.focus();
    return !!suya;
  }
  /** Si salir la tiraría: la que ya se ganó o se perdió, no. */
  function aMedias() {
    return enPartida && !on.decidida();
  }
  /** @type {(p: string) => void} */
  function abre(p) {
    if (p === "inicio") va.cierra();
    else va.abre(/** @type {Pantalla} */ (p));
  }

  const { raspa, ya, toca } = raspar({
    cerillo,
    pantalla: () => pantalla,
    llama: () => cerillera.marco("llama"),
    listo: on.listo,
    avisa: on.avisa,
    entra() {
      // Primero la partida: su «Salir», que recibe el foco, sale con ella.
      on.juega();
      va.juega();
    },
  });

  // --- El dedo ---
  let boton = "";
  /** De dónde salió, y qué trae: la funda, el cerillo o nada. */
  let [x0, y0] = [0, 0];
  let trae = "";
  /** La hilera donde cayó el dedo, si es de las que corren, y dónde iba. */
  let [hilera, xa] = ["", 0];
  /** @type {(x: number, y: number) => string} */
  const hileraEn = (x, y) =>
    HILERAS.find((cual) => {
      if (esPieza(cual) ? pantalla !== "taller" : pantalla !== cual)
        return false;
      const m = cerillera.marco(`hilera:${cual}`);
      return m && x > m.x && x < m.x + m.w && y > m.y && y < m.y + m.h;
    }) ?? "";
  /** Dónde va el dedo en la lija. @type {(x: number, y: number) => [number, number]} */
  const enLija = (x, y) => {
    const m = cerillera.marco(boton);
    return m ? [(x - m.x) / m.w, (y - m.y) / m.h] : [1, 1];
  };
  gesto(
    $("menu"),
    {
      empieza(x, y, cual) {
        [x0, y0, boton, trae] = [x, y, cual, ""];
        [hilera, xa] = [hileraEn(x, y), x];
        if (LIJAS.includes(cual) && !ya()) cerillo.toma(...enLija(x, y));
      },
      arranca() {},
      mueve(x, y) {
        const [dx, dy] = [x - x0, y - y0];
        if (ya()) return;
        if (!trae && LIJAS.includes(boton)) trae = "cerillo";
        const corre = hilera ? "hilera" : "funda";
        trae ||= Math.abs(dx) > Math.abs(dy) ? corre : "nada";
        if (trae === "cerillo") cerillo.lleva(...enLija(x, y));
        else if (trae === "funda") cerillera.lleva(dx / innerWidth);
        else if (trae === "hilera")
          cerillera.hilera.lleva(hilera, (x - xa) / innerWidth);
        xa = x;
      },
      suelta(x, y, vx) {
        if (trae === "funda") {
          const a = cerillera.suelta(vx / innerWidth);
          // Mientras se paga, la caja sigue abierta del mismo lado.
          if (a !== pantalla && (a !== "taller" || pantalla !== "paga"))
            abre(a);
        } else if (trae === "hilera")
          cerillera.hilera.suelta(hilera, vx / innerWidth);
        else if (trae === "nada" && y - y0 > BAJA) abre("inicio");
      },
      toca: () => abre("inicio"),
      corta() {
        cerillo.suelta();
        if (trae === "funda") cerillera.suelta(0);
        if (trae === "hilera") cerillera.hilera.suelta(hilera, 0);
      },
      alza: cerillo.suelta,
    },
    true,
  );

  // --- Los botones ---
  addEventListener("popstate", va.regresa);
  for (const p of ["taller", "reta", "tesoros"])
    $(`a-${p}`).addEventListener("click", () => abre(p));
  for (const id of LIJAS) $(id).addEventListener("click", toca);
  for (const id of ["cierra-taller", "cierra-reta"])
    $(id).addEventListener("click", va.cierra);
  $("echa").addEventListener("click", on.echa);
  $("otra-pinta").addEventListener("click", () => {
    cerillera.brinca("otra-pinta");
    on.otraPinta();
  });
  $("mano").addEventListener("click", on.otraMano);
  $("nombrar").addEventListener("click", () => rotula.abre(elige.nombre()));
  $("menu").addEventListener("click", (e) => {
    const clave = /** @type {HTMLElement} */ (e.target).dataset?.de;
    if (!clave) return;
    // También la que ya estaba: brinca, y así se nota que se tocó.
    cerillera.brinca(clave);
    cerillera.hilera.asoma(clave);
    const [grupo, valor] = clave.split(":");
    // La que no se puede poner, o ya la traes: solo se escoge. Lo demás lo dice
    // «change», que llega después.
    if (!esPieza(grupo)) return;
    const suelta = e.target instanceof HTMLButtonElement;
    if (!suelta && !armario.trae(grupo, valor)) return;
    armario.toca(grupo, valor);
    on.cambia();
  });
  // Con el teclado, la que está fuera de la hilera se asoma.
  $("menu").addEventListener("focusin", ({ target }) => {
    const o = /** @type {HTMLElement} */ (target);
    if (o.dataset.de && o.matches(":focus-visible"))
      cerillera.hilera.asoma(o.dataset.de);
  });
  $("reparar").addEventListener("click", () => {
    const alcanza = armario.empieza();
    on.cambia();
    if (alcanza) va.abre("paga");
  });
  $("mejor-no").addEventListener("click", va.cierra);
  $("pagar").addEventListener("click", () => {
    const acabo = armario.paga();
    on.cambia("pieza");
    if (acabo) va.cierra();
  });
  $("menu").addEventListener("change", ({ target }) => {
    const { name, value } = /** @type {HTMLInputElement} */ (target);
    if (name === "paga") {
      armario.aparta(value);
      on.cambia();
    } else if (esPieza(name)) {
      armario.pon(name, value);
      on.cambia("pieza");
      cerillera.hilera.asoma(`${name}:${value}`);
    } else on.escoge(name, value);
  });
  addEventListener("keydown", (e) => {
    if (!MIAS.includes(pantalla) || document.querySelector("dialog[open]"))
      return;
    if (e.key === "Escape") abre("inicio");
    // Con el lugar o el rival escogido, «Entrar» es entrarle.
    const enOpcion = e.target instanceof HTMLInputElement;
    if (e.key === "Enter" && pantalla === "reta" && enOpcion) raspa();
  });
  $("salir").addEventListener("click", () =>
    aMedias() ? suSalida.pregunta() : va.inicio(),
  );
  $("otra-vez").addEventListener("click", () => {
    on.otraVez();
    $("salir").focus();
  });
  $("a-inicio").addEventListener("click", va.inicio);

  return {
    arranca() {
      muestra("inicio");
      va.arranca();
    },
    fase(f) {
      enPartida = f === "lanza" || f === "juega" || f === "acabo";
      if (f === "fin") $("otra-vez").focus();
      if (f === "arma") senala();
    },
    inicio: va.inicio,
    pausa: suSalida.abierta,
    cuadro() {
      if (!MIAS.includes(pantalla)) return;
      // Lo de adentro no se toca hasta que la funda lo destapa.
      $(pantalla).classList.toggle("lista", cerillera.llego(pantalla));
      coloca();
      on.roza(cerillo.roce());
    },
    dice(suyo) {
      acomoda(armario.cajon(), on.estado);
      const nombre = elige.nombre() || suyo;
      const { vamos } =
        ESCENARIOS[/** @type {Escenario} */ (elige.de("lugar"))];
      const { espera } = armario.devis();
      const como = COMO[elige.de("va")] ?? "";
      const contra = espera
        ? `te espera ${espera}, de a devis`
        : `${vamos.toLowerCase()}, contra ${elige.de("rival")}${como}`;
      marcaReta(elige, armario.devis(), on.bolita());
      $("jugar").ariaLabel = `Jugar, ${contra}`;
      $("entrale").ariaLabel = `Éntrale, ${contra}`;
      $("nombrar").ariaLabel = `${nombre}: cámbiale el nombre`;
      $("echa").ariaLabel = `Echar a girar a ${nombre}`;
      $("mano").ariaLabel = `Cuerda ${elige.de("mano")}: cámbiala de mano`;
      rotula.sugiere(suyo);
    },
  };
}
