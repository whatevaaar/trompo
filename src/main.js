// El patio de pruebas: une la partida, el gesto y el dibujo. No decide reglas.
import { azar } from "./base/rng.js";
import { creaEscena } from "./dibujo/escena.js";
import { modelo } from "./dibujo/modelo.js";
import { golpea, siente } from "./efectos/haptica.js";
import { SIN_JALAR } from "./entrada/gesto.js";
import { DT, PISO } from "./fisica/mundo.js";
import { escucha } from "./interfaz/dedo.js";
import { alCambiar, elegido, taller } from "./interfaz/taller.js";
import { ESTADOS } from "./partida/dano.js";
import { recoge, respinga } from "./partida/habilidades.js";
import { MANOS, PIENSA, piensa, tiroDe } from "./partida/manos.js";
import { anota, partida } from "./partida/partida.js";
import { avanza, ronda, tira } from "./partida/ronda.js";
import { armados, armar, LUGARES } from "./piezas/catalogo.js";
import { pinta } from "./piezas/pinta.js";
/** @import { Modelo } from "./dibujo/modelo.js" */
/** @import { Armado } from "./piezas/catalogo.js" */
/** @import { Suceso } from "./partida/ronda.js" */

const ESPERA = {
  // Cuánto tarda el rival en lanzar (s) y cuánto tienes tú para responder.
  rival: [0.9, 1.8],
  tuya: 5,
  // Pausa después de una ronda (s), y lo que dura un aviso.
  ronda: 2.2,
  aviso: 1.4,
};
// Lo más que avanza un cuadro (s): una pestaña dormida no salta la ronda.
const CUADRO = 0.05;
const MS = 1000;
const SEMILLAS = 1e9;
const EN_TALLER = { alto: 5, gira: 1.6, z: -16, ladea: 0.15, escala: 4.2 };

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const lienzo = /** @type {HTMLCanvasElement} */ ($("mesa"));
const vista = creaEscena(lienzo);
const rand = azar(Date.now());
const semilla = () => Math.floor(rand() * SEMILLAS);

const pintas = [pinta(semilla()), pinta(semilla())];
/** @type {Modelo[]} */
let modelos = [];
/** @type {[Armado, Armado]} */
const equipo = [mio(), mio()];
let p = partida(0);
let r = ronda(equipo[0], equipo[1]);
let sobra = 0;
let piensaEn = 0;
/** Lo que falta (s) para el tiro que se espera. */
let falta = 0;
let avisoHasta = 0;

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
};
const fase = () => document.body.dataset.fase;
/** @type {(texto: string, s?: number) => void} */
function avisa(texto, s = Infinity) {
  $("aviso").textContent = texto;
  avisoHasta = performance.now() + s * MS;
}

function viste() {
  for (const m of modelos) {
    vista.escena.remove(m.grupo);
    m.libera();
  }
  modelos = equipo.map((a, i) => modelo(armar(a), pintas[i]));
  for (const m of modelos) vista.escena.add(m.grupo);
}
function marcador() {
  $("marcador").textContent = p.marcador.join(" – ");
  p.piezas.forEach((piezas, i) => {
    const mal = LUGARES.filter((l) => piezas[l]);
    $(`piezas-${i}`).textContent =
      mal.map((l) => `${l} ${ESTADOS[piezas[l]]}`).join(", ") || "todo sano";
  });
}

// --- La ronda ---------------------------------------------------------------

function otraRonda() {
  r = ronda(equipo[0], equipo[1], p.piezas);
  sobra = piensaEn = 0;
  const mia = p.abre === 0;
  falta = mia ? Infinity : ESPERA.rival[0];
  avisa(mia ? "Tú abres: sube el dedo y jala" : "Abre el rival");
  ponFase("lanza");
  marcador();
}
/** @type {(t: { x: number, z: number, fuerza: number, jalon: number }) => void} */
function lanzoYo(t) {
  const mano = elegido("mano") === "zurda" ? -1 : 1;
  tira(r, 0, { ...t, mano, ladeo: rand() * 2 * Math.PI });
  siente("jalon");
  const n = Math.round(t.jalon * 100);
  avisa(
    n ? `Jalón de ${n}%` : "Sin jalón: baila, pero con menos giro",
    ESPERA.aviso,
  );
  ponFase("juega");
  const [a, b] = ESPERA.rival;
  falta = r.lados[1].lanzado ? Infinity : a + rand() * (b - a);
}
/** Llegó la hora del tiro que se esperaba. */
function toca() {
  if (!r.lados[1].lanzado) {
    tira(r, 1, tiroDe(r, 1, suMano(), rand));
    falta = r.lados[0].lanzado ? Infinity : ESPERA.tuya;
    if (!r.lados[0].lanzado) avisa("¡Te toca! Sube el dedo y jala");
  } else lanzoYo({ x: 0, z: 0, fuerza: 0, jalon: SIN_JALAR });
}

const QUIEN = ["Tu", "Su"];
/** @type {(s: Suceso) => void} */
function sucede(s) {
  if (s.que === "golpe") {
    vista.chispa(s.golpe.donde, s.golpe.fuerza);
    golpea(s.golpe.fuerza);
  } else if (s.que === "marca" || s.que === "rompe") {
    siente(s.que);
    const como = ESTADOS[p.piezas[s.lado][s.lugar]];
    avisa(`${QUIEN[s.lado]} ${s.lugar}: ${como}`, ESPERA.aviso);
    marcador();
  } else if (s.que === "respingo" && !s.lado)
    avisa(s.bien ? "¡Respingo!" : "Respingo al aire", ESPERA.aviso);
}
function acaba() {
  const como = r.motivo === "rotura" ? "Se rompió" : "Se detuvo";
  const gane = r.gana === 0;
  anota(p, r);
  marcador();
  if (p.gana === null) avisa(`${como} ${gane ? "el suyo" : "el tuyo"}`);
  else avisa(`${gane ? "Ganaste" : "Perdiste"} la partida. Toca para volver`);
  ponFase(p.gana === null ? "acabo" : "fin");
  falta = ESPERA.ronda;
}
/** @type {(dt: number) => void} */
function juega(dt) {
  falta -= dt;
  if (falta <= 0) toca();
  for (sobra += dt; sobra >= DT && r.gana === null; sobra -= DT) {
    avanza(r, sucede);
    piensaEn -= DT;
    if (piensaEn > 0 || !r.lados[1].lanzado) continue;
    piensa(r, 1, suMano(), rand);
    piensaEn = PIENSA;
  }
  if (r.gana !== null) acaba();
}

// --- El cuadro --------------------------------------------------------------

/** @type {(t: number) => void} */
function ponModelos(t) {
  const arma = fase() === "arma";
  modelos.forEach((m, i) => {
    const l = r.lados[i];
    m.grupo.visible = arma ? !i : l.trompo.dentro;
    m.grupo.scale.setScalar(arma ? EN_TALLER.escala : 1);
    m.pon(l.trompo);
    if (!arma) return;
    const alto = EN_TALLER.alto + l.trompo.forma.cm * EN_TALLER.escala;
    m.grupo.position.set(0, alto, EN_TALLER.z);
    m.grupo.rotation.set(EN_TALLER.ladea, (t / MS) * EN_TALLER.gira, 0);
  });
}
let antes = performance.now();
/** @type {(t: number) => void} */
function cuadro(t) {
  const dt = Math.min(CUADRO, Math.max(0, t - antes) / MS);
  antes = t;
  const f = fase();
  if (f === "lanza" || f === "juega") juega(dt);
  else if (f === "acabo") {
    falta -= dt;
    if (falta <= 0) otraRonda();
  }
  ponModelos(t);
  const juntos = r.lados.every((l) => l.lanzado);
  const enMesa = r.lados.filter((l) => l.trompo.dentro);
  if (f !== "acabo" && f !== "fin")
    vista.sigue(juntos ? enMesa.map((l) => l.trompo.pos) : []);
  if (t > avisoHasta) avisa("");
  const { puede } = r.lados[0];
  $("h-respingo").classList.toggle("gastada", !puede.respingo);
  $("h-mano").classList.toggle("gastada", !puede.mano);
  vista.pinta(dt);
  requestAnimationFrame(cuadro);
}

// --- Entrada ----------------------------------------------------------------

escucha(lienzo, PISO.circulo, {
  apunta(m) {
    const puede =
      fase() === "lanza" || (fase() === "juega" && r.lados[0].puede.mano);
    vista.meta(puede ? m : null);
  },
  mantiene(si) {
    r.lados[0].aprieta = si && fase() === "juega";
  },
  toca() {
    if (fase() === "juega") respinga(r, 0);
    else if (fase() === "fin") {
      avisa("");
      ponFase("arma");
    }
  },
  sube(m, tiro) {
    if (fase() === "juega") recoge(r, 0, m.x, m.z);
    else if (fase() === "lanza" && tiro) lanzoYo(tiro);
  },
});
addEventListener("resize", vista.mide);
// Solo para mirar desde la consola y los recorridos.
Object.defineProperty(window, "__trompo", { get: () => ({ r, p }) });

taller();
alCambiar(() => {
  equipo[0] = mio();
  r = ronda(equipo[0], equipo[1]);
  viste();
});
$("otra-pinta").addEventListener("click", () => {
  pintas[0] = pinta(semilla());
  viste();
});
$("taller").addEventListener("submit", (e) => {
  e.preventDefault();
  const todos = armados();
  equipo[0] = mio();
  equipo[1] = todos[Math.floor(rand() * todos.length)];
  // Que no salgan los dos de los mismos colores.
  do pintas[1] = pinta(semilla());
  while (pintas[1].tintas[0] === pintas[0].tintas[0]);
  viste();
  p = partida(rand() < 1 / 2 ? 0 : 1);
  otraRonda();
});
vista.mide();
viste();
requestAnimationFrame(cuadro);
