// El patio de pruebas: une la pelea, el gesto y el dibujo. No decide reglas.
import { azar } from "./base/rng.js";
import { creaEscena } from "./dibujo/escena.js";
import { cargaLetras } from "./dibujo/letras.js";
import { despinta, modelo, pintura } from "./dibujo/modelo.js";
import { aplasta, pisa } from "./dibujo/marcas.js";
import { vitrina } from "./dibujo/vitrina.js";
import { cargaEstampas } from "./dibujo/cerillera/estampas.js";
import { aquieta, siente } from "./efectos/haptica.js";
import { sonido } from "./efectos/sonido.js";
import { apagador } from "./interfaz/bocina.js";
import { cuerda } from "./interfaz/cuerda.js";
import { escucha, saca } from "./interfaz/dedo.js";
import { guarda, mudo, quieto, recuerda } from "./interfaz/guardado.js";
import { menu } from "./interfaz/menu.js";
import { eleccion } from "./interfaz/opciones.js";
import { embiste } from "./partida/embestida.js";
import { MANOS } from "./partida/manos.js";
import { pica } from "./partida/picada.js";
import { apunta } from "./partida/punteria.js";
import { pelea } from "./pelea.js";
import { armados, armar } from "./piezas/catalogo.js";
import { reparto } from "./dibujo/rivales/vecinos.js";
import { contraria, pinta } from "./piezas/pinta.js";
/** @import { Puesto } from "./dibujo/cerillera/cerillera.js" */
/** @import { Modelo, Pintura } from "./dibujo/modelo.js" */
/** @import { Punto } from "./interfaz/dedo.js" */
/** @import { Fase } from "./pelea.js" */
/** @import { Armado } from "./piezas/catalogo.js" */
/** @import { Escenario } from "./piezas/escenarios.js" */

// Lo más que avanza un cuadro (s): una pestaña dormida no salta la ronda.
const CUADRO = 0.05;
const MS = 1000;
const SEMILLAS = 1e9;
/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const vecino = reparto();
const marco = $("retrato");
const lienzo = /** @type {HTMLCanvasElement} */ ($("mesa"));
await Promise.all([cargaLetras(), cargaEstampas()]);
const rand = azar(Date.now());
const semilla = () => Math.floor(rand() * SEMILLAS);

const ficha = recuerda();
const elige = eleccion(ficha);
/** Tu pinta, con el nombre que le pusiste. @type {(semilla: number) => ReturnType<typeof pinta>} */
function miPinta(semilla) {
  const suya = pinta(semilla);
  return { ...suya, nombre: elige.nombre() || suya.nombre };
}
const mia = miPinta(ficha?.semilla ?? semilla());
/** @type {Pintura[]} */
const pintas = [];
/** Lo escogido, como lo pinta la caja de cerillos. @type {() => Puesto} */
const puesto = () => {
  const suya = pintas[0]?.pinta ?? mia;
  return {
    ...mio(),
    mano: elige.de("mano"),
    rival: elige.de("rival"),
    lugar: /** @type {Escenario} */ (elige.de("lugar")),
    nombre: suya.nombre,
    base: suya.colores.base,
  };
};
const vista = creaEscena(lienzo, puesto());
vista.modo(true);
// Mientras la tarjeta de video compila, se pinta tu trompo.
void vista.prepara();
pintas.push(pintura(mia));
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
/** En el menú, lo que pasa se oye. @type {(como: string) => void} */
const suena = (como) => oido.suena({ que: "menu", como });
const elMenu = menu(elige, {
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
    escaparate.echa();
  },
  listo: vista.lugar.listo,
  juega: reta,
  otraVez: () => reto.otraVez(),
  sale,
  avisa(que) {
    suena(que);
    if (que === "prende") siente(que);
  },
  cerillera: vista.menu,
  caja: {
    ...vista.caja,
    abre: (orden) => vista.caja.abre({ piel: pintas[0], armado: mio() }, orden),
    siente,
  },
});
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
  const [punta, cuerpo, cabeza] = ["punta", "cuerpo", "cabeza"].map(elige.de);
  return /** @type {Armado} */ ({ punta, cuerpo, cabeza });
}
const suMano = () =>
  MANOS[/** @type {keyof typeof MANOS} */ (elige.de("rival"))];
/** @type {(f: Fase) => void} */
const ponFase = (f) => {
  document.body.dataset.fase = f;
  // Al acabar, la cámara sigue donde estaba.
  if (f !== "acabo" && f !== "fin") {
    vista.modo(f === "arma");
    acomoda(f === "arma");
  }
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
/** El tuyo, en el menú, se para en su carrete con una orilla de papel; esto la
 * quita. @type {(si: boolean) => void} */
let orilla = () => {};
/** @type {(enMenu: boolean) => void} */
function acomoda(enMenu) {
  if (enMenu) orilla = vista.menu.para(modelos[0].grupo);
  else {
    orilla(false);
    for (const m of modelos) vista.escena.add(m.grupo);
  }
}
/** Los trompos que ya tienen pintura: en el menú, solo el tuyo. */
function viste() {
  for (const m of modelos) {
    m.grupo.removeFromParent();
    m.libera();
  }
  modelos = pintas.map((p, i) => modelo(armar(equipo[i]), p));
  acomoda(fase() !== "fin" && fase() !== "acabo");
}
const reto = pelea({
  vista,
  oido,
  rival: () => pintas[1].pinta.nombre,
  rand,
  equipo,
  suMano,
  zurda: () => elige.de("mano") === "zurda",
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
    if (lanzado) vista.rastro(i, pisa(trompo));
  });
}
/** Dónde cae la picada con la marca ahí. @type {(p: Punto) => { x: number, z: number }} */
const caeEn = ({ x, y }) =>
  apunta(reto.ronda(), 0, vista.enPiso(x, y), vista.linea(x, y));
/** La marca sigue al dedo; al lanzar, se queda donde la dejaste. */
function marcaMeta() {
  const lanza = fase() === "lanza";
  if (lanza && dedo) reto.apunta(vista.enPiso(dedo.x, dedo.y));
  const pica = fase() === "juega" && !reto.ronda().lados[0].pico;
  vista.meta(lanza ? reto.meta() : pica && dedo ? caeEn(dedo) : null);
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
  elMenu.cuadro();
  requestAnimationFrame(cuadro);
  if (!marco.hidden)
    vista.retrato.pinta(dt, r.gana, marco.getBoundingClientRect());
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
    if (fase() === "acabo") reto.adelanta();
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
addEventListener("resize", vista.mide);
// Solo para mirar desde la consola y los recorridos.
const { caja, lugar, linea, menu: cerillera } = vista;
const portada = () => vista.encuadre(modelos[0].grupo);
const asoma = { caja, cerillera, lugar, linea, oido, portada };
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

/** Guarda tu trompo tal como está, y con quién y dónde juegas. */
function guardaMio() {
  const { semilla } = pintas[0].pinta;
  vista.menu.pinta(puesto());
  elMenu.dice(pinta(semilla).nombre);
  $("nombre-0").textContent = pintas[0].pinta.nombre;
  guarda({ semilla, nombre: elige.nombre(), elige: elige.todo() });
}
const PIEZAS = ["punta", "cuerpo", "cabeza"];
/** @type {(grupo: string, id: string) => void} */
function escoge(grupo, id) {
  if (!elige.pon(grupo, id)) return;
  siente("escoge");
  suena(PIEZAS.includes(grupo) ? "pieza" : "toca");
  if (PIEZAS.includes(grupo)) {
    equipo[0] = mio();
    reto.prueba();
    viste();
    vista.menu.salta();
    escaparate.echa();
  } else if (grupo === "lugar") vista.lugar.cambia(puesto().lugar);
  guardaMio();
}
/** @type {(nombre: string) => void} */
function nombra(nombre) {
  if (!elige.nombra(nombre)) return;
  repinta(0, miPinta(pintas[0].pinta.semilla));
  viste();
  guardaMio();
  suena("pinta");
  vista.menu.salta();
  escaparate.echa();
}
function otraPinta() {
  repinta(0, miPinta(semilla()));
  viste();
  guardaMio();
  suena("pinta");
  vista.menu.salta();
  escaparate.echa();
}
/** Un rival nuevo, y a jugar. */
function reta() {
  const todos = armados();
  equipo[1] = todos[Math.floor(rand() * todos.length)];
  const quien = vecino(vista.lugar.cual());
  vista.retrato.elige(quien);
  marco.hidden = !quien;
  const otra = contraria(pintas[0].pinta, semilla);
  repinta(
    1,
    quien && quien.nombre !== pintas[0].pinta.nombre
      ? { ...otra, nombre: quien.nombre }
      : otra,
  );
  viste();
  reto.otraVez();
}
/** Al menú, sin nada de la partida. */
function sale() {
  avisa("");
  vista.retrato.elige(null);
  marco.hidden = true;
  vista.limpia();
  ponFase("arma");
  escaparate.echa();
}
vista.mide();
viste();
acomoda(true);
await vista.prepara();
ponFase("arma");
guardaMio();
elMenu.arranca();
escaparate.echa();
requestAnimationFrame(cuadro);
