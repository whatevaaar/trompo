// El patio de pruebas: une la partida, el gesto y el dibujo. No decide reglas.
import { azar } from "./base/rng.js";
import { mas } from "./base/vec.js";
import { creaEscena } from "./dibujo/escena.js";
import { cargaLetras } from "./dibujo/letras.js";
import { despinta, modelo, pintura } from "./dibujo/modelo.js";
import { aplasta } from "./dibujo/marcas.js";
import { vitrina } from "./dibujo/vitrina.js";
import { siente } from "./efectos/haptica.js";
import { SIN_JALAR } from "./entrada/gesto.js";
import { alturaPiso, DT } from "./fisica/mundo.js";
import { cuerda } from "./interfaz/cuerda.js";
import { escucha, saca } from "./interfaz/dedo.js";
import { dondeJuegas, dondeQuedo } from "./interfaz/donde.js";
import {
  guarda,
  guardaPistas,
  recuerda,
  recuerdaPistas,
} from "./interfaz/guardado.js";
import { menu } from "./interfaz/menu.js";
import { elegido, escogido, escrito, rotulo } from "./interfaz/opciones.js";
import { pistas } from "./interfaz/pistas.js";
import { estado } from "./partida/dano.js";
import { embiste } from "./partida/embestida.js";
import { zonaDe } from "./partida/lanzar.js";
import { MANOS, PIENSA, piensa, tiroDe } from "./partida/manos.js";
import { anota, partida } from "./partida/partida.js";
import { pica } from "./partida/picada.js";
import { apunta } from "./partida/punteria.js";
import { avanza, ronda, tira } from "./partida/ronda.js";
import { armados, armar, LUGARES } from "./piezas/catalogo.js";
import { contraria, pinta } from "./piezas/pinta.js";
import { estaCerca, relata } from "./sucesos.js";
/** @import { Vec } from "./base/vec.js" */
/** @import { Modelo, Pintura } from "./dibujo/modelo.js" */
/** @import { Trompo } from "./fisica/cuerpo.js" */
/** @import { Jalon } from "./entrada/gesto.js" */
/** @import { Punto } from "./interfaz/dedo.js" */
/** @import { Armado } from "./piezas/catalogo.js" */

const ESPERA = {
  // Cuánto tarda el rival en lanzar (s) y cuánto tienes tú para responder.
  rival: [0.9, 1.8],
  tuya: 7,
  // Pausa después de una ronda (s), y lo que dura un aviso.
  ronda: 2.2,
  aviso: 1.4,
};
// Lo más que avanza un cuadro (s): una pestaña dormida no salta la ronda.
const CUADRO = 0.05;
const MS = 1000;
const SEMILLAS = 1e9;
const JALASTE = {
  corto: "Jalón corto: firme, con poco giro",
  bueno: "¡Buen jalón!",
  madre: "¡Con madre! Sale bravo y ladeado",
};
// La punta raya la tierra si está a menos de esto (cm).
const RAYA = 0.5;

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const lienzo = /** @type {HTMLCanvasElement} */ ($("mesa"));
await cargaLetras();
const rand = azar(Date.now());
const semilla = () => Math.floor(rand() * SEMILLAS);

const ficha = recuerda();
const vista = creaEscena(lienzo, dondeQuedo(ficha));
const elMenu = menu(ficha, {
  mira: mide,
  cambia,
  guarda: guardaMio,
  listo: vista.lugar.listo,
  otraPinta,
  juega: reta,
  otraVez,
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
let p = partida(0);
let r = ronda(equipo[0], equipo[1]);
let sobra = 0;
let piensaEn = 0;
/** Lo que falta (s) para el tiro que se espera. */
let falta = 0;
let avisoHasta = 0;
/** Lo que falta (s) para que siga la acción tras un golpe fuerte. */
let pausa = 0;
/** Dónde va a caer tu tiro (cm), y el dedo mientras apunta. */
let meta = { x: 0, z: 0 };
/** @type {Punto | null} */
let dedo = null;

/** @returns {Armado} */
function mio() {
  return {
    punta: elegido("punta"),
    cuerpo: elegido("cuerpo"),
    cabeza: elegido("cabeza"),
  };
}
const suMano = () =>
  MANOS[/** @type {keyof typeof MANOS} */ (elegido("rival"))];
/** @type {(f: "arma" | "lanza" | "juega" | "acabo" | "fin") => void} */
const ponFase = (f) => {
  document.body.dataset.fase = f;
  vista.modo(f === "arma");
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
function marcador() {
  $("marcador").textContent = p.marcador.join(" – ");
  p.piezas.forEach((piezas, i) => {
    const mal = LUGARES.filter((l) => piezas[l]);
    $(`piezas-${i}`).textContent =
      mal.map((l) => estado(l, piezas[l])).join(", ") || "todo sano";
  });
}

// --- La ronda ---------------------------------------------------------------

function otraRonda() {
  r = ronda(equipo[0], equipo[1], p.piezas);
  sobra = piensaEn = pausa = 0;
  meta = { x: 0, z: 0 };
  vista.limpia();
  const mia = p.abre === 0;
  falta = mia ? Infinity : ESPERA.rival[0];
  avisa(mia ? "Tú abres: apunta y jala la cuerda" : "Abre el rival");
  ponFase("lanza");
  marcador();
}
/** @type {(t: Jalon) => void} */
function lanzoYo(t) {
  const mano = elegido("mano") === "zurda" ? -1 : 1;
  tira(r, 0, { ...meta, ...t, mano, ladeo: rand() * 2 * Math.PI });
  const zona = zonaDe(t.jalon);
  siente(zona);
  avisa(JALASTE[zona], ESPERA.aviso);
  ponFase("juega");
  const [a, b] = ESPERA.rival;
  falta = r.lados[1].lanzado ? Infinity : a + rand() * (b - a);
}
/** Llegó la hora del tiro que se esperaba. */
function toca() {
  if (!r.lados[1].lanzado) {
    tira(r, 1, tiroDe(r, 1, suMano(), rand));
    falta = r.lados[0].lanzado ? Infinity : ESPERA.tuya;
    if (!r.lados[0].lanzado) avisa("¡Te toca! Apunta y jala la cuerda");
  } else lanzoYo(SIN_JALAR);
}

const maestro = pistas(recuerdaPistas(), {
  dice: (texto) => ($("consejo").textContent = texto),
  guarda: guardaPistas,
});
const sucede = relata({
  vista,
  avisa: (texto) => avisa(texto, ESPERA.aviso),
  marcador,
  pausa: (s) => (pausa = Math.max(pausa, s)),
  toca: maestro.toca,
  salio: maestro.salio,
});
function acaba() {
  const como = r.motivo === "rotura" ? "Se rompió" : "Se detuvo";
  const gane = r.gana === 0;
  maestro.calla();
  anota(p, r);
  marcador();
  if (p.gana === null) avisa(`${como} ${gane ? "el suyo" : "el tuyo"}`);
  else avisa(`${gane ? "Ganaste" : "Perdiste"} la partida`);
  ponFase(p.gana === null ? "acabo" : "fin");
  falta = ESPERA.ronda;
}
/** @type {(dt: number) => void} */
function juega(dt) {
  falta -= dt;
  if (falta <= 0) toca();
  maestro.avanza(dt);
  if (estaCerca(r)) maestro.toca("latigazo");
  pausa -= dt;
  if (pausa > 0) return;
  for (sobra += dt; sobra >= DT && r.gana === null; sobra -= DT) {
    avanza(r, (s) => sucede(r, p.piezas, s));
    piensaEn -= DT;
    if (piensaEn > 0 || !r.lados[1].lanzado) continue;
    piensa(r, 1, suMano(), rand);
    piensaEn = PIENSA;
  }
  if (r.gana !== null) acaba();
}

// --- El cuadro --------------------------------------------------------------

/** Dónde raya la punta, si toca el piso. @type {(t: Trompo) => Vec | null} */
function pisa({ pos, eje, forma }) {
  const p = mas(pos, eje, -forma.cm);
  return p.y - alturaPiso(p.x, p.z) < RAYA ? p : null;
}
/** @type {(dt: number, seg: number) => void} */
function ponModelos(dt, seg) {
  const arma = fase() === "arma";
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
const caeEn = ({ x, y }) => apunta(r, 0, vista.enPiso(x, y), vista.linea(x, y));
/** La marca sigue al dedo; al lanzar, se queda donde la dejaste. */
function marcaMeta() {
  const lanza = fase() === "lanza";
  if (lanza && dedo) meta = vista.enPiso(dedo.x, dedo.y);
  const pica = fase() === "juega" && !r.lados[0].pico;
  vista.meta(lanza ? meta : pica && dedo ? caeEn(dedo) : null);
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
  if (f === "lanza" || f === "juega") juega(dt);
  else if (f === "acabo") {
    falta -= dt;
    if (falta <= 0) otraRonda();
  }
  ponModelos(dt, t / MS);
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
    if (fase() === "lanza") meta = vista.enPiso(p.x, p.y);
  },
  latiga({ dx, dy, potencia }) {
    if (fase() !== "juega") return;
    const { pos } = r.lados[0].trompo;
    if (embiste(r, 0, vista.rumbo(pos, dx, dy), potencia)) siente("embiste");
  },
  mantiene(si) {
    r.lados[0].aprieta = si && fase() === "juega";
  },
  toca() {
    if (fase() === "arma") escaparate.echa();
  },
});
const picada = saca($("picada"), {
  arrastra,
  suelta(p) {
    const { x, z } = caeEn(p);
    if (fase() === "juega" && pica(r, 0, x, z)) siente("embiste");
  },
});
const argolla = cuerda($("cuerda"), (jalon) => {
  if (fase() === "lanza") lanzoYo(jalon);
});
/** Lo que cada dedo traía a medias, se olvida. */
const suelten = () => [mesa, picada, argolla].forEach((olvida) => olvida());
addEventListener("resize", mide);
// Solo para mirar desde la consola y los recorridos.
const { caja, lugar, linea } = vista;
const asoma = { caja, lugar, linea };
Object.defineProperty(window, "__trompo", {
  get: () => ({ ...asoma, r, p, meta, pinta: pintas[0].pinta }),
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
  r = ronda(equipo[0], equipo[1]);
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
  otraVez();
}
function otraVez() {
  p = partida(rand() < 1 / 2 ? 0 : 1);
  otraRonda();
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
