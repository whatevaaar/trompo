// El patio de pruebas: une la pelea, el gesto y el dibujo. No decide reglas.
import { azar } from "./base/rng.js";
import { creaEscena } from "./dibujo/escena.js";
import { cargaLetras } from "./dibujo/letras.js";
import { despinta, modelo, pintura } from "./dibujo/modelo.js";
import { aplasta, pisa } from "./dibujo/marcas.js";
import { vitrina } from "./dibujo/vitrina.js";
import { relieveDe } from "./fisica/relieve.js";
import { siente } from "./efectos/haptica.js";
import { sonido } from "./efectos/sonido.js";
import { bocina } from "./interfaz/bocina.js";
import { cuerda } from "./interfaz/cuerda.js";
import { escucha, saca } from "./interfaz/dedo.js";
import { dondeJuegas, dondeQuedo } from "./interfaz/donde.js";
import { guarda, recuerda, recuerdaMudo } from "./interfaz/guardado.js";
import { menu } from "./interfaz/menu.js";
import { elegido, escogido, escrito, rotulo } from "./interfaz/opciones.js";
import { embiste } from "./partida/embestida.js";
import { MANOS } from "./partida/manos.js";
import { riesgosa } from "./partida/orilla.js";
import { pica } from "./partida/picada.js";
import { apunta } from "./partida/punteria.js";
import { pelea } from "./pelea.js";
import { armados, armar } from "./piezas/catalogo.js";
import { contraria, pinta } from "./piezas/pinta.js";
/** @import { Modelo, Pintura } from "./dibujo/modelo.js" */
/** @import { Punto } from "./interfaz/dedo.js" */
/** @import { Fase } from "./pelea.js" */
/** @import { Armado } from "./piezas/catalogo.js" */

// Lo más que avanza un cuadro (s): una pestaña dormida no salta la ronda.
const CUADRO = 0.05;
const MS = 1000;
const SEMILLAS = 1e9;
// Mientras la marca de tu picada está donde te irías para abajo.
const VOLADO = "¡Aguas! De ahí te vas pa’ abajo";
/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const lienzo = /** @type {HTMLCanvasElement} */ ($("mesa"));
await cargaLetras();
const rand = azar(Date.now());
const semilla = () => Math.floor(rand() * SEMILLAS);

const ficha = recuerda();
const vista = creaEscena(lienzo, dondeQuedo(ficha));
const oido = sonido(recuerdaMudo());
bocina(recuerdaMudo(), oido.calla);
const elMenu = menu(ficha, {
  mira: mide,
  cambia,
  guarda: guardaMio,
  listo: vista.lugar.listo,
  otraPinta,
  juega: reta,
  otraVez: () => reto.otraVez(),
  sale,
  caja: {
    ...vista.caja,
    abre: (orden) => vista.caja.abre({ piel: pintas[0], armado: mio() }, orden),
    siente,
  },
});
/** Tu pinta, con el nombre que le pusiste. @type {(semilla: number) => ReturnType<typeof pinta>} */
function miPinta(semilla) {
  const suya = pinta(semilla);
  return { ...suya, nombre: rotulo(suya.nombre) };
}
/** @type {Pintura[]} */
const pintas = [pintura(miPinta(ficha?.semilla ?? semilla()))];
/** @type {Modelo[]} */
let modelos = [];
const escaparate = vitrina();
/** @type {[Armado, Armado]} */
const equipo = [mio(), mio()];
let avisoHasta = 0;
/** El dedo mientras apunta. @type {Punto | null} */
let dedo = null;

/** @returns {Armado} */
function mio() {
  return {
    punta: elegido("punta"),
    cuerpo: elegido("cuerpo"),
    cabeza: elegido("cabeza"),
  };
}
/** El piso de donde se juega. */
const relieve = () => relieveDe(vista.lugar.cual());
const suMano = () =>
  MANOS[/** @type {keyof typeof MANOS} */ (elegido("rival"))];
/** @type {(f: Fase) => void} */
const ponFase = (f) => {
  document.body.dataset.fase = f;
  // Al acabar, la cámara sigue donde estaba.
  if (f !== "acabo" && f !== "fin") vista.modo(f === "arma");
  elMenu.fase(f);
};
const fase = () => document.body.dataset.fase;
/** @type {(texto: string, s?: number) => void} */
function avisa(texto, s = Infinity) {
  $("aviso").textContent = texto;
  avisoHasta = performance.now() + s * MS;
}

/** @type {(lado: number, p: ReturnType<typeof pinta>) => void} */
function repinta(lado, p) {
  if (pintas[lado]) despinta(pintas[lado]);
  pintas[lado] = pintura(p);
  $(`nombre-${lado}`).textContent = p.nombre;
}
function mide() {
  vista.mide(elMenu.tapa(lienzo.clientWidth, lienzo.clientHeight));
}
/** Los trompos que ya tienen pintura: en el taller, solo el tuyo. */
function viste() {
  for (const m of modelos) {
    vista.escena.remove(m.grupo);
    m.libera();
  }
  modelos = pintas.map((p, i) => modelo(armar(equipo[i]), p));
  for (const m of modelos) vista.escena.add(m.grupo);
}
const reto = pelea({
  vista,
  oido,
  rival: () => pintas[1].pinta.nombre,
  rand,
  equipo,
  suMano,
  zurda: () => elegido("mano") === "zurda",
  relieve,
  escribe: (donde, texto) => ($(donde).textContent = texto),
  avisa,
  ponFase,
});

// --- El cuadro --------------------------------------------------------------

/** @type {(dt: number, seg: number) => void} */
function ponModelos(dt, seg) {
  const arma = fase() === "arma";
  const r = reto.ronda();
  modelos.forEach((m, i) => {
    const { trompo, lanzado, planta, pica } = r.lados[i];
    m.grupo.visible = arma ? !i : trompo.dentro;
    if (arma) {
      if (!i) escaparate.pon(m, trompo.forma.cm, dt, seg);
      return;
    }
    m.grupo.scale.setScalar(1);
    m.pon(trompo, seg);
    aplasta(m.grupo, trompo, planta);
    vista.planta(i, trompo, planta);
    const lleva = pica
      ? (r.mundo.t - pica.empieza) / (pica.cae - pica.empieza)
      : 0;
    vista.cae(i, pica, lleva);
    if (lanzado) vista.rastro(i, pisa(trompo, r.mundo.relieve));
  });
}
/** Dónde cae la picada con la marca ahí, y si de ahí te irías al vacío.
 * @type {(p: Punto) => { x: number, z: number, mal: boolean }} */
function caeEn({ x, y }) {
  const r = reto.ronda();
  const p = vista.enPiso(x, y);
  const en = apunta(r, 0, p, vista.linea(x, y));
  return { ...en, mal: p.fuera || riesgosa(r, 0, en) };
}
/** Si se está avisando que de ahí te vas. */
let volado = false;
/** La marca sigue al dedo; al lanzar, se queda donde la dejaste. */
function marcaMeta() {
  const lanza = fase() === "lanza";
  let mal = false;
  if (lanza && dedo) {
    const p = vista.enPiso(dedo.x, dedo.y);
    mal = p.fuera;
    reto.apunta(p);
  }
  const pica = fase() === "juega" && !reto.ronda().lados[0].pico;
  const cae = pica && dedo ? caeEn(dedo) : null;
  vista.meta(lanza ? reto.meta() : cae, mal || cae?.mal);
  if (volado === !!cae?.mal) return;
  volado = !volado;
  avisa(volado ? VOLADO : "");
}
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
  reto.avanza(f, dt);
  oido.espera(espera);
  oido.cuadro();
  reto.zumba(fase());
  ponModelos(dt, t / MS);
  const r = reto.ronda();
  const juntos = r.lados.every((l) => l.lanzado);
  // También dónde va a caer una picada.
  const mira = r.lados.flatMap((l) => {
    const { x, z } = l.pica ?? l.trompo.pos;
    return [l.trompo.pos, { x, y: 0, z }];
  });
  if (f !== "acabo" && f !== "fin") vista.sigue(juntos ? mira : []);
  if (t > avisoHasta) avisa("");
  $("picada").classList.toggle("gastada", r.lados[0].pico);
  marcaMeta();
  vista.pinta(dt, t / MS);
  requestAnimationFrame(cuadro);
}

// --- Entrada ----------------------------------------------------------------

/** @type {(p: Punto | null) => void} */
const arrastra = (p) => {
  dedo = p;
};
const mesa = escucha(lienzo, {
  apuntando: () => fase() === "lanza",
  arrastra,
  suelta(p) {
    if (fase() === "lanza") reto.apunta(vista.enPiso(p.x, p.y));
  },
  latiga({ dx, dy, potencia }) {
    if (fase() !== "juega") return;
    const r = reto.ronda();
    const { pos } = r.lados[0].trompo;
    if (embiste(r, 0, vista.rumbo(pos, dx, dy), potencia)) siente("embiste");
  },
  mantiene(si) {
    reto.ronda().lados[0].aprieta = si && fase() === "juega";
  },
  toca() {
    if (fase() === "arma") escaparate.echa();
    else if (fase() === "acabo") reto.adelanta();
  },
});
const picada = saca($("picada"), {
  arrastra,
  suelta(p) {
    const { x, z } = caeEn(p);
    if (fase() === "juega" && pica(reto.ronda(), 0, x, z)) siente("embiste");
  },
});
const argolla = cuerda($("cuerda"), (jalon) => {
  if (fase() === "lanza") reto.lanzoYo(jalon);
});
/** Lo que cada dedo traía a medias, se olvida. */
const suelten = () => [mesa, picada, argolla].forEach((olvida) => olvida());
addEventListener("resize", mide);
// Solo para mirar desde la consola y los recorridos.
const { caja, lugar, linea } = vista;
/** @param {number} [desde] */
const portada = (desde) => vista.encuadre(modelos[0].grupo, desde);
const asoma = { caja, lugar, linea, oido, portada };
Object.defineProperty(window, "__trompo", {
  get: () => ({
    ...asoma,
    r: reto.ronda(),
    p: reto.partida(),
    meta: reto.meta(),
    pinta: pintas[0].pinta,
  }),
});

// --- Lo que pide el menú ----------------------------------------------------

/** Guarda tu trompo tal como está en el taller, y dónde juegas. */
function guardaMio() {
  vista.lugar.cambia(dondeJuegas());
  const { semilla } = pintas[0].pinta;
  guarda({ semilla, nombre: escrito(), elige: escogido() });
}
function cambia() {
  const antes = pintas[0].pinta;
  const mia = miPinta(antes.semilla);
  if (mia.nombre !== antes.nombre) {
    repinta(0, mia);
    escaparate.echa();
  }
  equipo[0] = mio();
  reto.prueba();
  viste();
  guardaMio();
}
function otraPinta() {
  repinta(0, miPinta(semilla()));
  viste();
  guardaMio();
  escaparate.echa();
}
/** Un rival nuevo, y a jugar. */
function reta() {
  const todos = armados();
  equipo[1] = todos[Math.floor(rand() * todos.length)];
  repinta(1, contraria(pintas[0].pinta, semilla));
  viste();
  reto.otraVez();
}
/** A la portada, sin nada de la partida. */
function sale() {
  avisa("");
  vista.limpia();
  ponFase("arma");
  escaparate.echa();
}
viste();
ponFase("arma");
elMenu.arranca();
guardaMio();
escaparate.echa();
requestAnimationFrame(cuadro);
