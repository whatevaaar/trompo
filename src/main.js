// El patio: une la pelea, el gesto, las pantallas y el dibujo. No decide reglas.
import { azar } from "./base/rng.js";
import { creaEscena } from "./dibujo/escena.js";
import { cargaFamilias } from "./dibujo/familias/familias.js";
import { cargaLetras } from "./dibujo/letras.js";
import { cerillo as cerilloDe } from "./dibujo/lija/cerillo.js";
import { relieveDe } from "./fisica/relieve.js";
import { cargaEstampas } from "./dibujo/cerillera/estampas.js";
import { aquieta, siente } from "./efectos/haptica.js";
import { efectosDeMenu } from "./efectos/menu.js";
import { sonido } from "./efectos/sonido.js";
import { laApertura } from "./apertura.js";
import { app } from "./interfaz/app.js";
import { archivo as abreArchivo } from "./interfaz/archivo.js";
import { aviso } from "./interfaz/aviso.js";
import { apagador } from "./interfaz/bocina.js";
import { cuerda } from "./interfaz/cuerda.js";
import { escucha, saca } from "./interfaz/dedo.js";
import { mudo, quieto } from "./interfaz/guardado.js";
import { menu } from "./interfaz/menu.js";
import { tuTrompo } from "./interfaz/mio.js";
import { noticias } from "./interfaz/noticia.js";
import { tablero } from "./interfaz/tablero.js";
import { embiste } from "./partida/embestida.js";
import { pica } from "./partida/picada.js";
import { marca } from "./marca.js";
import { frente, pendiente } from "./partida/cuadra.js";
import { PUNTOS } from "./partida/puntos.js";
import { pelea } from "./pelea.js";
import { ESCENARIOS } from "./piezas/escenarios.js";
import { sePinta } from "./piezas/familias.js";
import { retas } from "./reta.js";
import { rumbos } from "./rumbo.js";
import { seCae } from "./sucesos.js";
import { trompos } from "./trompos.js";
/** @import { Punto } from "./interfaz/dedo.js" */
/** @import { Fase } from "./pelea.js" */
/** @import { Armado } from "./piezas/catalogo.js" */
/** @import { Escenario } from "./piezas/escenarios.js" */
/** @import { Pinta } from "./piezas/pinta.js" */
/** @import { Rapida } from "./piezas/juego.js" */

// Lo más que avanza un cuadro (s): una pestaña dormida no salta la ronda.
const CUADRO = 0.05;
const MS = 1000;
const SEMILLAS = 1e9;
// Lo que dura un aviso ya en el menú (s).
const AVISO = 3.2;
/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const lienzo = /** @type {HTMLCanvasElement} */ ($("mesa"));
const enApp = app();
const rand = azar(Date.now());
const semilla = () => Math.floor(rand() * SEMILLAS);

// Antes que nada: así se sabe si ya jugaba (ADR 0039).
const archivo = abreArchivo(semilla());
const especiales = () => archivo.juego().trompos.some((t) => !sePinta(t));
await Promise.all([
  cargaLetras(),
  cargaEstampas(),
  especiales() ? cargaFamilias().catch(() => {}) : null,
]);
// Los vecinos traen trompos de familia: que su arte ya venga en camino.
cargaFamilias().catch(() => {});
/** @type {(r: Partial<Rapida>) => void} */
const ponRapida = (r) =>
  void archivo.haz((j) => ({
    ok: true,
    juego: { ...j, rapida: { ...j.rapida, ...r } },
  }));
// Con `?escenario=` el enlace escoge por ti dónde es la rápida.
const pedido = Object.keys(ESCENARIOS).find(
  (l) => l === new URLSearchParams(location.search).get("escenario"),
);
if (pedido) ponRapida({ donde: /** @type {Escenario} */ (pedido) });

/** Dónde se está o se va a jugar: lo que se ve detrás del menú. */
const donde = () => {
  const { rapida } = archivo.juego();
  if (pedido) return rapida.donde;
  const va = pendiente(archivo.juego()) ?? frente(archivo.juego());
  return va?.donde ?? rapida.donde;
};
/** @type {() => Escenario} */
let lugarPuesto = donde;
const mio = tuTrompo(archivo, () => lugarPuesto());
const vista = creaEscena(lienzo, mio.puesto());
lugarPuesto = vista.lugar.cual;
vista.modo(true);
// Mientras la tarjeta de video compila, se pinta tu trompo.
void vista.prepara();
const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
const cerillo = cerilloDe(calma);
/** Lo que trae cada quien: tú, el de enfrente y, si son dos, otro más.
 * @type {Armado[]} */
const equipo = [mio.armario.armado(), mio.armario.armado()];
const mesa = trompos({
  vista,
  equipo,
  trae: () => ({ dano: mio.armario.dano(), sellos: mio.armario.sellos() }),
  enMenu: () => fase() === "arma",
  enEspera: () => fase() === "mira",
});
const { pintas } = mesa;
mesa.repinta(0, mio.pinta());
const oido = sonido(mudo.recuerda());
apagador("bocina:not(.tiembla)", mudo, (si) => oido.calla(si));
apagador("tiembla", quieto, (si) => {
  aquieta(si);
  siente("escoge");
});
aquieta(quieto.recuerda());
$("vibra").hidden = !("vibrate" in navigator);
const { suena, ...efectos } = efectosDeMenu(oido);
/** A dónde se va con cada cosa. */
const rumbo = rumbos({
  archivo,
  mio,
  vista,
  oido,
  mesa,
  suena,
  ponRapida,
  enApp,
  cambia,
  repinta,
  avisa: (texto) => avisa(texto, AVISO),
  ponFase: (f) => ponFase(f),
  menu: () => elMenu,
  reta: () => reta,
  reto: () => reto,
});
const elMenu = menu({
  armario: mio.armario,
  cambia,
  suena: (como) => {
    suena(como);
    siente("escoge");
  },
  nombra(nombre) {
    if (mio.nombra(nombre)) cambia("pinta");
  },
  echa() {
    suena("gira");
    vista.menu.salta();
    mesa.echa();
  },
  echalo() {
    suena("gira");
    // Con menos movimiento gira en su lugar, sin pasearse.
    mesa.echa(calma ? undefined : { zurda: mio.lado() < 0 });
  },
  cerillera: vista.menu,
  cerillo,
  listo: vista.lugar.listo,
  libre: vista.libre,
  ...rumbo.pide,
  enJuego: () => reta.enJuego(),
  decidida: () => reto.partida().gana !== null,
  raja: () => reta.raja(),
  ...efectos,
  caja: {
    ...vista.caja,
    abre: (orden) => vista.caja.abre(mio.todos(), orden),
    siente,
  },
  tuyos: {
    todos: mio.enCaja,
    orden: mio.orden,
    mueve: mio.mueve,
    ...rumbo.caja,
    juega(cual) {
      const aMedias = mio.armario.aMedias();
      if (aMedias) return aMedias;
      mio.usa(cual);
      cambia("pieza");
      return "";
    },
  },
});
/** El dedo mientras apunta. @type {Punto | null} */
let dedo = null;

/** El piso de donde se juega. */
const relieve = () => relieveDe(vista.lugar.cual());
/** Ya acabada, la cámara sigue donde estaba. @type {(f?: string) => boolean} */
const acabada = (f) => ["acabo", "fin"].includes(f ?? "");
/** @type {(f: Fase) => void} */
const ponFase = (f) => {
  document.body.dataset.fase = f;
  if (!acabada(f)) {
    vista.modo(f === "arma");
    mesa.acomoda(f === "arma");
  }
  if (f === "fin") rumbo.ensena();
  elMenu.fase(f);
};
const fase = () => document.body.dataset.fase;
/** @type {(texto: string) => HTMLElement} */
function oculto(texto) {
  const e = document.createElement("span");
  e.className = "oculto";
  e.textContent = ` ${texto}`;
  return e;
}
const suAviso = aviso((texto, ademas) => {
  $("aviso").textContent = texto;
  if (ademas) $("aviso").append(oculto(ademas));
});
const avisa = suAviso.di;

/** @type {(donde: string, texto: string) => void} */
const escribe = (donde, texto) => void ($(donde).textContent = texto);
/** @type {(lado: number, p: Pinta) => void} */
function repinta(lado, p) {
  mesa.repinta(lado, p);
  if (lado < 2) $(`nombre-${lado}`).textContent = p.nombre;
}
const puntos = tablero(PUNTOS.gana);
const reto = pelea({
  vista,
  oido,
  rival: (i) => pintas[i].pinta.nombre,
  rand,
  equipo,
  suMano: (i) => reta.mano(i),
  tablero: puntos,
  zurda: () => mio.lado() < 0,
  relieve,
  escribe,
  avisa,
  ponFase,
  raja: mesa.raja,
  cobra: (f) => reta.cobra(f),
  anotada: (a) => reta.anotada(a),
  luego: () => ponFase("fin"),
});
const reta = retas({
  archivo,
  mio,
  vista,
  reto: () => reto,
  equipo,
  mesa,
  tablero: puntos,
  repinta,
});

// --- El cuadro --------------------------------------------------------------

const suMarca = marca({ vista, reto, avisa });
let antes = performance.now();
/** @type {(t: number) => void} */
function cuadro(t) {
  // Mientras pregunta si sales, todo espera.
  const espera = elMenu.pausa();
  if (espera) suelten();
  const va = espera ? 0 : t - antes;
  const dt = Math.min(CUADRO, Math.max(0, va) / MS);
  antes = t;
  const f = fase();
  const van = reto
    .ronda()
    .lados.map((l) => ({ cae: seCae(l), fuera: !!l.fuera }));
  if (!vista.careo.avanza(dt, reto.gana(), van)) reto.avanza(f, dt);
  oido.espera(espera);
  oido.cuadro();
  reto.zumba(fase());
  const r = reto.ronda();
  mesa.pon(r, dt, t / MS);
  if (!acabada(f)) mesa.sigue(r, dt);
  // Ya te sacaron: tus controles se quitan y lo que falta se puede apurar.
  document.body.toggleAttribute("data-mirando", reto.meSacaron());
  if (reto.meSacaron()) picada();
  $("adelanta").hidden = !reto.esperando();
  suAviso.avanza(dt);
  $("picada").classList.toggle("gastada", r.lados[0].pico);
  suMarca.sigue(fase(), dedo);
  cerillo.avanza(dt, t / MS);
  vista.pinta(dt, t / MS);
  elMenu.cuadro();
  requestAnimationFrame(cuadro);
}

// --- Entrada ----------------------------------------------------------------

/** @type {(p: Punto | null) => void} */
const arrastra = (p) => {
  dedo = p;
};
const dedoEnMesa = escucha(lienzo, {
  apuntando: () => fase() === "lanza",
  arrastra,
  suelta(p) {
    if (fase() === "lanza") reto.apunta(vista.enPiso(p.x, p.y));
  },
  latiga({ dx, dy, potencia }) {
    if (fase() !== "juega") return;
    const r = reto.ronda();
    if (r.lados[0].fuera) return;
    const { pos } = r.lados[0].trompo;
    if (embiste(r, 0, vista.rumbo(pos, dx, dy), potencia)) siente("embiste");
  },
  mantiene(si) {
    const [yo] = reto.ronda().lados;
    yo.aprieta = si && fase() === "juega" && !yo.fuera;
  },
  toca() {
    if (fase() === "juega") reto.apura();
    else if (fase() === "acabo") reto.adelanta();
  },
});
const picada = saca($("picada"), {
  arrastra,
  suelta(p) {
    const { x, z } = suMarca.caeEn(p);
    if (fase() === "juega" && pica(reto.ronda(), 0, x, z)) siente("embiste");
  },
});
const argolla = cuerda($("cuerda"), {
  ultimo: mio.lado,
  tantea: reto.tantea,
  pulsa: () => siente("escoge"),
  jala(jalon) {
    if (fase() !== "lanza") return;
    if (jalon.lado) mio.enreda(jalon.lado);
    reto.lanzoYo(jalon);
  },
});
$("adelanta").addEventListener("click", reto.apura);
/** Lo que cada dedo traía a medias, se olvida. */
const suelten = () =>
  [dedoEnMesa, picada, argolla].forEach((olvida) => olvida());
// También cuando se esconde la barra del navegador, que no siempre avisa.
new ResizeObserver(vista.mide).observe(lienzo);
// Solo para mirar desde la consola y los recorridos.
const { caja, careo, lugar, linea, menu: cerillera } = vista;
const portada = () => vista.encuadre(mesa.mio());
const taller = { prueba: mesa.probando, pintado: mesa.pintado };
const asoma = {
  ...{ caja, careo, cerillera, cerillo, lugar, linea, oido, portada },
  taller,
};
Object.defineProperty(window, "__trompo", {
  get: () => ({
    ...asoma,
    mio: mesa.mio,
    r: reto.ronda(),
    p: reto.partida(),
    meta: reto.meta(),
    pinta: pintas[0].pinta,
    suya: pintas[1]?.pinta,
    suyas: pintas.slice(1).map((p) => p.pinta),
  }),
});

// --- Lo que pide el menú ----------------------------------------------------

/** Lo tuyo, como quedó guardado, en todo lo que lo enseña. */
function guardaMio() {
  const q = mio.puesto();
  vista.menu.pinta(q);
  // Uno de familia recién ganado espera a su arte: si no, se pinta sin él.
  const aLaCaja = () => vista.caja.trae(mio.todos());
  if (especiales()) cargaFamilias().then(aLaCaja, aLaCaja);
  else aLaCaja();
  elMenu.dice();
  $("nombre-0").textContent = q.nombre;
  if (!archivo.guardado()) noticia.noGuarda();
}
/** Algo de tu trompo o de su cajón. Si él cambió, se vuelve a armar y suena.
 * @type {(como?: string) => void} */
function cambia(como) {
  const { pinta: otra, algo } = mio.cambio();
  if (otra) repinta(0, mio.pinta());
  if (algo) {
    equipo[0] = mio.armario.armado();
    mesa.viste();
    reto.prueba();
    vista.menu.salta();
    mesa.echa();
  }
  guardaMio();
  if (!como) return;
  siente("escoge");
  suena(como);
}
const noticia = noticias((texto) => avisa(texto, AVISO));
vista.mide();
mesa.viste();
mesa.acomoda(true);
const suCaja = laApertura({ archivo, mio, vista, mesa, oido, cambia });
const [llega] = await Promise.all([suCaja.alista(), vista.prepara()]);
avisa(""); // Ya se torneó.
ponFase("arma");
mio.cambio();
guardaMio();
elMenu.arranca();
void suCaja.abre(llega).then(() => noticia.alAbrir(archivo));
mesa.echa();
requestAnimationFrame(cuadro);
