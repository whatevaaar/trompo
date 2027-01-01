// El patio de pruebas: une la pelea, el gesto y el dibujo. No decide reglas.
import { azar } from "./base/rng.js";
import { creaEscena } from "./dibujo/escena.js";
import { cargaLetras } from "./dibujo/letras.js";
import { relieveDe } from "./fisica/relieve.js";
import { cargaEstampas } from "./dibujo/cerillera/estampas.js";
import { aquieta, siente } from "./efectos/haptica.js";
import { efectosDeMenu } from "./efectos/menu.js";
import { sonido } from "./efectos/sonido.js";
import { app } from "./interfaz/app.js";
import { apagador } from "./interfaz/bocina.js";
import { cuerda } from "./interfaz/cuerda.js";
import { escucha, saca } from "./interfaz/dedo.js";
import { mudo, quieto, recuerda } from "./interfaz/guardado.js";
import { menu } from "./interfaz/menu.js";
import { tuTrompo } from "./interfaz/mio.js";
import { eleccion } from "./interfaz/opciones.js";
import { tablero } from "./interfaz/tablero.js";
import { estado } from "./partida/dano.js";
import { embiste } from "./partida/embestida.js";
import { pica } from "./partida/picada.js";
import { marca } from "./marca.js";
import { PUNTOS } from "./partida/puntos.js";
import { pagos, precio, repara } from "./partida/taller.js";
import { PAREJAS } from "./partida/parejas.js";
import { pelea } from "./pelea.js";
import { retas } from "./reta.js";
import { seCae } from "./sucesos.js";
import { trompos } from "./trompos.js";
/** @import { Punto } from "./interfaz/dedo.js" */
/** @import { Fase } from "./pelea.js" */
/** @import { Armado } from "./piezas/catalogo.js" */
/** @import { Escenario } from "./piezas/escenarios.js" */
/** @import { Pinta } from "./piezas/pinta.js" */

// Lo más que avanza un cuadro (s): una pestaña dormida no salta la ronda.
const CUADRO = 0.05;
const MS = 1000;
const SEMILLAS = 1e9;
/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const lienzo = /** @type {HTMLCanvasElement} */ ($("mesa"));
const enApp = app();
await Promise.all([cargaLetras(), cargaEstampas()]);
const rand = azar(Date.now());
const semilla = () => Math.floor(rand() * SEMILLAS);

const ficha = recuerda();
const elige = eleccion(ficha);
const taller = {
  precio,
  pagos,
  repara,
  // Donde hay con quiénes.
  enBolita: (/** @type {string} */ l) =>
    PAREJAS[/** @type {Escenario} */ (l)].length > 0,
};
const mio = tuTrompo(elige, ficha?.semilla ?? semilla(), taller);
const vista = creaEscena(lienzo, mio.puesto());
vista.modo(true);
// Mientras la tarjeta de video compila, se pinta tu trompo.
void vista.prepara();
/** Lo que trae cada quien: tú, el de enfrente y, en la bolita, otro más.
 * @type {Armado[]} */
const equipo = [mio.armario.armado(), mio.armario.armado()];
const mesa = trompos({
  vista,
  equipo,
  dano: () => mio.armario.dano(),
  enMenu: () => fase() === "arma",
  acabada: () => acabada(fase()),
});
const { pintas } = mesa;
mesa.repinta(0, mio.pinta());
const oido = sonido(mudo.recuerda());
apagador("bocina", mudo, (si) => {
  oido.calla(si);
  vista.menu.voltea("sonido", !si);
});
apagador("tiembla", quieto, (si) => {
  aquieta(si);
  vista.menu.voltea("vibra", !si);
  siente("escoge");
});
aquieta(quieto.recuerda());
vista.menu.voltea("sonido", !mudo.recuerda());
vista.menu.voltea("vibra", !quieto.recuerda());
const { suena, ...efectos } = efectosDeMenu(oido);
const elMenu = menu(elige, {
  armario: mio.armario,
  bolita: mio.bolita,
  estado: (e) => estado(e.lugar, e.estado),
  cambia,
  escoge,
  otraMano() {
    elige.otraMano();
    suena("toca");
    guardaMio();
  },
  nombra,
  otraPinta,
  echa() {
    suena("gira");
    vista.menu.salta();
    mesa.echa();
  },
  listo: vista.lugar.listo,
  juega: () => reta.juega(),
  otraVez: () => reta.otraVez(),
  sale,
  enJuego: () => reta.enJuego(),
  decidida: () => reto.partida().gana !== null,
  raja: () => reta.raja(),
  ...efectos,
  cerillera: vista.menu,
  caja: {
    ...vista.caja,
    abre: (orden) =>
      vista.caja.abre({ piel: pintas[0], armado: equipo[0] }, orden),
    siente,
  },
});
let avisoHasta = 0;
/** El dedo mientras apunta. @type {Punto | null} */
let dedo = null;

/** El piso de donde se juega. */
const relieve = () => relieveDe(vista.lugar.cual());
/** Ya acabada, la cámara sigue donde estaba. @type {(f?: string) => boolean} */
const acabada = (f) => ["acabo", "premio", "fin"].includes(f ?? "");
/** @type {(f: Fase) => void} */
const ponFase = (f) => {
  document.body.dataset.fase = f;
  if (!acabada(f)) {
    vista.modo(f === "arma");
    mesa.acomoda(f === "arma");
  }
  elMenu.fase(f);
  enApp(f);
};
const fase = () => document.body.dataset.fase;
/** @type {(texto: string) => HTMLElement} */
function oculto(texto) {
  const e = document.createElement("span");
  e.className = "oculto";
  e.textContent = ` ${texto}`;
  return e;
}
/** `ademas`: lo que solo se oye. @type {(texto: string, s?: number, ademas?: string) => void} */
function avisa(texto, s = Infinity, ademas = "") {
  $("aviso").textContent = texto;
  if (ademas) $("aviso").append(oculto(ademas));
  avisoHasta = performance.now() + s * MS;
}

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
  zurda: () => elige.de("mano") === "zurda",
  relieve,
  escribe,
  avisa,
  ponFase,
  raja: mesa.raja,
  cobra: (f) => reta.cobra(f),
  anotada: (a) => reta.anotada(a),
  luego: () => reta.luego(),
});
const reta = retas({
  mio,
  elige,
  vista,
  oido,
  rand,
  semilla,
  reto: () => reto,
  equipo,
  mesa,
  tablero: puntos,
  repinta,
  fase,
  ponFase,
  avisa,
  escribe,
  cambia,
  inicio: elMenu.inicio,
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
  if (!vista.careo.avanza(dt, reto.gana(), van)) {
    reto.avanza(f, dt);
    reta.avanza(f, dt);
  }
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
  if (t > avisoHasta) avisa("");
  $("picada").classList.toggle("gastada", r.lados[0].pico);
  suMarca.sigue(fase(), dedo);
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
    else if (fase() === "premio") reta.adelanta();
  },
});
const picada = saca($("picada"), {
  arrastra,
  suelta(p) {
    const { x, z } = suMarca.caeEn(p);
    if (fase() === "juega" && pica(reto.ronda(), 0, x, z)) siente("embiste");
  },
});
const argolla = cuerda($("cuerda"), (jalon) => {
  if (fase() === "lanza") reto.lanzoYo(jalon);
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
const asoma = { caja, careo, cerillera, lugar, linea, oido, portada };
Object.defineProperty(window, "__trompo", {
  get: () => ({
    ...asoma,
    r: reto.ronda(),
    p: reto.partida(),
    meta: reto.meta(),
    pinta: pintas[0].pinta,
    suya: pintas[1]?.pinta,
    suyas: pintas.slice(1).map((p) => p.pinta),
  }),
});

// --- Lo que pide el menú ----------------------------------------------------

/** Guarda tu trompo tal como está, y con quién y dónde juegas. */
function guardaMio() {
  reta.ajusta();
  const suyo = mio.guarda();
  vista.menu.pinta(mio.puesto());
  elMenu.dice(suyo);
  $("nombre-0").textContent = mio.pinta().nombre;
}
/** Algo de tu trompo o de su cajón. Si él cambió, se vuelve a armar y suena.
 * @type {(como?: string) => void} */
function cambia(como) {
  const { pinta: otra, algo } = mio.cambio();
  if (otra) repinta(0, mio.pinta());
  if (algo) {
    equipo[0] = mio.armario.armado();
    reto.prueba();
    mesa.viste();
    vista.menu.salta();
    mesa.echa();
  }
  guardaMio();
  if (!como) return;
  siente("escoge");
  suena(como);
}
/** @type {(grupo: string, id: string) => void} */
function escoge(grupo, id) {
  // Con una reta pendiente nada se mueve: se vuelve a marcar lo suyo.
  if (mio.armario.detenida() || !elige.pon(grupo, id)) return guardaMio();
  siente("escoge");
  suena("toca");
  if (grupo === "lugar") vista.lugar.cambia(mio.puesto().lugar);
  guardaMio();
}
/** @type {(nombre: string) => void} */
function nombra(nombre) {
  if (elige.nombra(nombre)) cambia("pinta");
}
function otraPinta() {
  // La reta pendiente es contra este trompo: no se repinta.
  if (!mio.armario.detenida()) mio.repinta(semilla());
  cambia("pinta");
}
/** Al menú, sin nada de la partida. */
function sale() {
  avisa("");
  vista.careo.quita();
  vista.limpia();
  ponFase("arma");
  reta.sale();
  mesa.echa();
}
vista.mide();
mesa.viste();
mesa.acomoda(true);
await vista.prepara();
ponFase("arma");
mio.cambio();
guardaMio();
elMenu.arranca();
reta.revisa();
mesa.echa();
requestAnimationFrame(cuadro);
