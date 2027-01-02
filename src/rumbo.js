// A dónde se va con cada cosa (ADR 0041): qué sigue al raspar en cada pantalla, qué se
// pone al llegar y qué se enseña al acabar. No decide reglas.
import { cargaFamilias } from "./dibujo/familias/familias.js";
import { siente } from "./efectos/haptica.js";
import { resultado } from "./interfaz/pantallas/resultado.js";
import { paginas } from "./paginas.js";
import { frente, pendiente } from "./partida/cuadra.js";
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Oido } from "./efectos/sonido.js" */
/** @import { Archivo } from "./interfaz/archivo.js" */
/** @import { Pantalla } from "./interfaz/camino.js" */
/** @import { Menu } from "./interfaz/menu.js" */
/** @import { Mio } from "./interfaz/mio.js" */
/** @import { Foto } from "./interfaz/pagina.js" */
/** @import { Fase } from "./pelea.js" */
/** @import { Armado } from "./piezas/catalogo.js" */
/** @import { Rapida } from "./piezas/juego.js" */
/** @import { Pinta } from "./piezas/pinta.js" */
/** @import { Retas } from "./reta.js" */
/** @import { Trompos } from "./trompos.js" */

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/**
 * @param {object} on
 * @param {Archivo} on.archivo
 * @param {Mio} on.mio
 * @param {Escena} on.vista
 * @param {Oido} on.oido
 * @param {Trompos} on.mesa
 * @param {Armado[]} on.equipo
 * @param {(como: string) => void} on.suena
 * @param {(r: Partial<Rapida>) => void} on.ponRapida
 * @param {(f: string) => void} on.enApp
 * @param {(como?: string) => void} on.cambia  vuelve a leer lo tuyo y lo pone
 * @param {(lado: number, p: Pinta) => void} on.repinta
 * @param {(texto: string) => void} on.avisa
 * @param {(f: Fase) => void} on.ponFase
 * @param {() => Menu} on.menu
 * @param {() => Retas} on.reta
 */
export function rumbos({
  archivo,
  mio,
  vista,
  oido,
  mesa,
  equipo,
  suena,
  ponRapida,
  enApp,
  cambia,
  repinta,
  avisa,
  ponFase,
  menu,
  reta,
}) {
  /** Un trompo de familia espera a que baje su arte. @type {Foto} */
  const foto = (lienzo, que) => {
    const especial = "trompo" in que && "familia" in que.trompo.pinta;
    if (!especial) return vista.foto(lienzo, que);
    cargaFamilias().then(
      () => vista.foto(lienzo, que),
      () => vista.foto(lienzo, que),
    );
  };
  const suResultado = resultado(foto);
  /** La que enseñó el vecino que te pide. @type {string | null} */
  let pidio = null;
  /** Los que faltan por estrenar, y a quién le ganaste.
   * @type {{ faltan: string[], ultimo: string }} */
  const estrenos = { faltan: [], ultimo: "" };
  /** Acabó una partida y no se ha invitado a instalar. */
  let acabo = false;

  const pagina = paginas({
    archivo,
    mio,
    foto,
    escoge(n) {
      suena("toca");
      siente("escoge");
      pagina.cuadra(n);
    },
    cambia(r) {
      suena("toca");
      siente("escoge");
      ponRapida(r);
      paraRapida();
    },
    otro: otroTrompo,
  });
  /** Con otro de los tuyos, desde donde se ve con cuál vas. */
  function otroTrompo() {
    if (mio.armario.detenida()) return avisa(mio.armario.cajon().dice);
    mio.otro();
    cambia("pieza");
    if (menu().cual() === "rapida") paraRapida();
    else {
      pidio = pagina.vecino(reta().cual());
      reta().cambiaste();
    }
  }
  /** Los de la rápida, en su ruedo. */
  function paraRapida() {
    vista.lugar.cambia(archivo.juego().rapida.donde);
    pagina.rapida(reta().prepara());
  }
  /** Se va a jugar a otro lado: que se vaya armando. @type {(de: string) => void} */
  function alista(de) {
    const j = archivo.juego();
    const { rapida } = j;
    if (de === "rapida") return vista.lugar.cambia(rapida.donde);
    if (de === "inicio" || de === "cuadra") eligeCual(de);
    const va = pendiente(j) ?? frente(j, reta().cual());
    vista.lugar.cambia(va?.donde ?? rapida.donde);
  }
  /** Contra quién: el paso que toca o la revancha del cuadro escogido.
   * @type {(de: string) => void} */
  function eligeCual(de) {
    const c = de === "cuadra" ? pagina.escogido() : undefined;
    reta().escoge(c?.revancha ? c.contra[0] : undefined);
  }
  /** Rasparon en esa pantalla. @type {(de: string) => void} */
  function entra(de) {
    const { va } = menu();
    const j = archivo.juego();
    if (de === "rapida") {
      va.juega();
      return reta().rapida();
    }
    if (de === "vecino") {
      if (reta().entra(pidio)) va.juega();
      // Otra pestaña te cambió las piezas: ya no es el trato que viste.
      else pidio = pagina.vecino(reta().cual());
      return;
    }
    if (j.partida) {
      if (reta().sigue()) va.juega();
      return;
    }
    if (frente(j, reta().cual())) return va.abre("vecino");
    va.abre(de === "inicio" && frenteDeRevancha() ? "cuadra" : "rapida");
  }
  /** Ya acabaste, pero todavía hay doradas por ganar. */
  const frenteDeRevancha = () => !archivo.juego().campanas.cuadra.completa;

  /** Cambió la pantalla: se pone lo suyo. @type {(p: Pantalla, antes: Pantalla) => void} */
  function ve(p, antes) {
    const esDeRuedo = p === "vecino" || p === "rapida";
    const seFue = antes === "vecino" || antes === "rapida";
    if (seFue && p !== "juego") reta().sale();
    if (antes === "estreno") dejaEstreno();
    if (p !== "juego") ponFase(esDeRuedo ? "mira" : "arma");
    mesa.parados(p === "rapida");
    // La cuadra cubre todo: lo de atrás no se dibuja.
    vista.tapa(p === "cuadra");
    if (p === "cuadra") pagina.cuadra();
    if (p === "inicio") pagina.inicio();
    if (p === "rapida") paraRapida();
    if (p === "vecino") veVecino();
    if (p === "estreno") estrena();
    enApp(p === "inicio" && acabo ? "fin" : p);
    acabo &&= p !== "inicio";
  }
  function veVecino() {
    const f = frente(archivo.juego(), reta().cual());
    if (!f) return;
    vista.lugar.cambia(f.donde);
    pidio = pagina.vecino(reta().cual());
    reta().presenta(f.contra);
  }
  /** El trompo que llegó, girando en grande. */
  function estrena() {
    const [id] = estrenos.faltan;
    const t =
      mio.todos()[archivo.juego().trompos.findIndex((t) => t.id === id)];
    if (!t) return;
    pagina.estreno(id, estrenos.ultimo);
    vista.menu.fiesta(true);
    const pinta = () => {
      if (menu().cual() !== "estreno") return;
      repinta(0, t.pinta);
      equipo[0] = t.armado;
      mesa.viste();
      mesa.echa();
      oido.suena({ que: "premio", como: "ganas" });
      siente("premio");
    };
    cargaFamilias().then(pinta, pinta);
  }
  /** Con «atrás» también sigue el otro, si llegaron dos. */
  function dejaEstreno() {
    vuelveAlMio();
    estrenos.faltan.shift();
    if (estrenos.faltan.length) queueMicrotask(() => menu().va.abre("estreno"));
  }
  function vuelveAlMio() {
    vista.menu.fiesta(false);
    repinta(0, mio.pinta());
    equipo[0] = mio.armario.armado();
    mesa.viste();
  }
  /** El que sigue por estrenar o, si ya no hay, a donde se pidió.
   * @type {(luego: Pantalla) => void} */
  function otroEstreno(luego) {
    estrenos.faltan.shift();
    if (!estrenos.faltan.length) return menu().va.ve(luego);
    vuelveAlMio();
    estrena();
  }
  $("estreno-caja").addEventListener("click", () => otroEstreno("tesoros"));
  $("estreno-juega").addEventListener("click", () => {
    const [id] = estrenos.faltan;
    mio.usa(archivo.juego().trompos.findIndex((t) => t.id === id));
    otroEstreno("inicio");
  });
  $("cambia-aqui").addEventListener("click", otroTrompo);

  /** Acabó: lo que quedó, y qué sigue. */
  function ensena() {
    acabo = true;
    const q = reta().quedo();
    suResultado.pinta(q);
    const pieza = q?.cosas.find(
      (c) => c.como === "gana" && c.da.que === "pieza",
    );
    const suya = pieza?.da.que === "pieza" ? pieza.da.pieza.lugar : "";
    const perdio = !!q && !q.gano;
    $("ponselo").hidden = !suya && !perdio;
    $("ponselo").textContent = perdio
      ? "Al taller"
      : `Póns${suya === "cuerpo" ? "elo" : "ela"}`;
    $("a-inicio").hidden = !!q?.gano;
    const gano = reta().llegaron().length ? "¡A ver!" : "Al camino";
    $("otra-vez").textContent = q?.gano ? gano : "Otra vez";
    if (!q?.cosas.length) return;
    oido.suena({ que: "premio", como: q.gano ? "ganas" : "pierdes" });
    siente(q.gano ? "premio" : "seVa");
  }
  function otraVez() {
    const { va } = menu();
    if (!reta().gano()) {
      if (reta().otraVez()) va.ve("vecino");
      else $("salir").focus();
      return;
    }
    const llegaron = reta().llegaron();
    if (!llegaron.length) return va.ve("cuadra");
    estrenos.faltan = llegaron;
    estrenos.ultimo = reta().quedo()?.contra[0] ?? "";
    va.ve("cuadra", "estreno");
  }
  /** Lo que ganaste, a tu trompo; o, si perdiste, a ver con qué vas. */
  function ponselo() {
    const clave = reta().ponselo();
    menu().ensena(clave);
    if (clave) menu().va.ve("taller");
    else menu().va.ve("vecino", "taller");
  }
  /** Se acabó, o se dejó: nada de la partida se queda. */
  function sale() {
    avisa("");
    suResultado.pinta(null);
    vista.limpia();
    const dice = reta().recado();
    reta().sale();
    ponFase("arma");
    cambia();
    mesa.echa();
    if (dice) avisa(dice);
  }
  return {
    /** Lo que le toca del menú. */
    pide: { alista, entra, ve, otraVez, ponselo, sale },
    ensena,
  };
}
