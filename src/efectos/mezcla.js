// La consola: el raspado de los trompos, los toques y el limitador, sobre cualquier
// contexto de audio (ADR 0023). Recibe la hora de cada cosa, así que también
// sirve sin bocinas, para medir.
import { entre } from "../base/num.js";
import { rango } from "../base/rng.js";
import { junta } from "./grano.js";
import { porTandas } from "./horno.js";
import { raspon } from "./raspon.js";
import { RECETAS, SONIDOS } from "./recetas.js";
import { raspador } from "./tierra.js";
import { golpe } from "./tonos.js";
/** @import { Armado } from "../piezas/catalogo.js" */
/** @import { Azar } from "../base/rng.js" */
/** @import { Sonido } from "./recetas.js" */
/** @import { Anda } from "./tierra.js" */
/** @import { Toque } from "./tonos.js" */

const CONSOLA = {
  // El volumen de los toques.
  toques: 1.35,
  // Lo que tarda en callarse o en regresar (s).
  rampa: 0.02,
  // A cuántos toques a la vez se deja de aceptar los leves, y cuáles lo son.
  lleno: 10,
  leve: 0.35,
  // Cuánto se van a su lado, según dónde andan.
  abre: 0.6,
};
const LIMITE = {
  freno: { threshold: -9, knee: 6, ratio: 14, attack: 0.002, release: 0.12 },
  // El freno del navegador sube solo lo que aprieta: aquí se regresa.
  salida: 0.62,
  // De aquí para arriba se redondea; nunca pasa del techo.
  dobla: 0.72,
  techo: 0.94,
  puntos: 2049,
};
const RASPA = {
  // De qué lado va cada quien: el tuyo, a la izquierda. Con tres, los otros dos se
  // reparten la derecha, como sus nombres en el marcador.
  lado: [-0.35, 0.35],
  tres: { lado: [-0.45, 0.6, 0.1], nivel: 0.82 },
  // Se arma de a pedazos (s), con esto de anticipación; el primero entra luego.
  pedazo: 0.05,
  antes: 0.03,
  entra: 0.005,
};
const DOS = { lado: RASPA.lado, nivel: 1 };
const AGACHA = {
  // Cómo se agacha el raspado con un toque, y cómo regresa (s).
  baja: 0.002,
  espera: 0.17,
  sube: 0.09,
};
// Un golpe rebota muchas veces: dentro de este rato (s) cuenta como uno, salvo
// que el que siga sea así de más fuerte.
const RACHA = { dura: 0.07, crece: 1.7 };
// Lo que cambia la nota de un golpe a otro.
const VARIA = [0.94, 1.06];
/** La curva que redondea lo que se pasa. @type {() => Float32Array<ArrayBuffer>} */
function curva() {
  const { dobla, techo, puntos } = LIMITE;
  const out = new Float32Array(puntos);
  for (let i = 0; i < puntos; i++) {
    const x = (2 * i) / (puntos - 1) - 1;
    const pasa = Math.max(0, Math.abs(x) - dobla);
    const cabe = techo - dobla;
    const y = Math.min(Math.abs(x), dobla) + cabe * Math.tanh(pasa / cabe);
    out[i] = Math.sign(x) * y;
  }
  return out;
}

/**
 * @typedef {{ de: Armado, anda: Anda }} Va  quién es y cómo va
 *
 * @typedef {object} Consola
 * @property {(t: Toque, pan?: number, cuando?: number) => void} toca  `pan`, de
 *   -1 a 1
 * @property {(fuerza: number, contra: "trompo" | "punta" | "bordo", pan?: number, cuando?: number) => void} golpea
 * @property {(van: (Va | null)[], cuando?: number) => void} zumba  se le dice
 *   seguido cómo va cada quien; el que no va, se acaba
 * @property {(rapidez: number, calor: number, cuando?: number) => void} raspa  el
 *   cerillo en la lija: se le dice en cada cuadro a cuánto va (cm/s)
 * @property {(v: number, cuando?: number) => void} volumen
 * @property {() => number} cuanto  a cuánto va ahora
 * @property {(ms: number) => boolean} prepara  hornea un rato → si falta
 */
/** @type {(ctx: BaseAudioContext, rand: Azar) => Consola} */
export function consola(ctx, rand) {
  /** @type {(v: number, a: AudioNode) => GainNode} */
  const perilla = (v, a) => {
    const g = ctx.createGain();
    g.gain.value = v;
    g.connect(a);
    return g;
  };
  const techo = ctx.createWaveShaper();
  techo.curve = curva();
  techo.connect(ctx.destination);
  const todo = perilla(0, techo);
  const salida = perilla(LIMITE.salida, todo);
  const freno = new DynamicsCompressorNode(ctx, LIMITE.freno);
  freno.connect(salida);
  const toques = perilla(CONSOLA.toques, freno);
  // El raspado no pasa por el freno: un golpe ya lo agacha.
  const zumbidos = perilla(1, todo);

  /** @type {Map<Sonido, AudioBuffer[]>} */
  const hechos = new Map();
  /** Lo que se está horneando. @type {Map<Sonido, Generator<void>>} */
  const enHorno = new Map();
  /** Todas las versiones de un sonido. @type {(cual: Sonido) => Generator<void>} */
  function* haz(cual) {
    /** @type {import("./recetas.js").Receta} */
    const receta = RECETAS[cual];
    const nuevos = [];
    for (let i = 0; i < (receta.varias ?? 1); i++) {
      const m = yield* porTandas(receta, ctx.sampleRate, rand);
      const b = ctx.createBuffer(1, m.length, ctx.sampleRate);
      b.copyToChannel(m, 0);
      nuevos.push(b);
    }
    hechos.set(cual, nuevos);
  }
  /** @type {(cual: Sonido) => Generator<void>} */
  function horno(cual) {
    const h = enHorno.get(cual) ?? haz(cual);
    enHorno.set(cual, h);
    return h;
  }
  /** Si lo piden antes de tiempo, se acaba en ese momento.
   * @type {(cual: Sonido) => AudioBuffer[]} */
  function hecho(cual) {
    if (!hechos.has(cual)) for (const _ of horno(cual));
    return hechos.get(cual) ?? [];
  }

  /** A qué hora acaba cada toque que suena. @type {number[]} */
  let vivos = [];
  /** Cuál versión sonó al último: la que sigue es otra. */
  let turno = 0;
  const racha = { hasta: -1, fuerza: 0 };

  /** @type {Consola["toca"]} */
  function toca(q, pan = 0, cuando = ctx.currentTime) {
    vivos = vivos.filter((fin) => fin > cuando);
    if (vivos.length >= CONSOLA.lleno && q.nivel < CONSOLA.leve) return;
    const buffers = hecho(q.cual);
    const s = ctx.createBufferSource();
    s.buffer = buffers[turno++ % buffers.length];
    const varia = buffers.length > 1 ? rango(rand, VARIA) : 1;
    s.playbackRate.value = (q.tono ?? 1) * varia;
    const lado = ctx.createStereoPanner();
    lado.pan.value = entre(pan * CONSOLA.abre, -1, 1);
    lado.connect(toques);
    const g = perilla(q.nivel, lado);
    let entra = /** @type {AudioNode} */ (g);
    if (q.brillo) {
      const f = ctx.createBiquadFilter();
      f.frequency.value = q.brillo;
      f.connect(g);
      entra = f;
    }
    s.connect(entra);
    s.onended = () => {
      for (const n of [s, entra, g, lado]) n.disconnect();
    };
    s.start(cuando);
    vivos.push(cuando + s.buffer.duration / s.playbackRate.value);
    if (!q.tapa) return;
    const { baja, espera, sube } = AGACHA;
    zumbidos.gain.cancelScheduledValues(cuando);
    zumbidos.gain.setTargetAtTime(1 - q.tapa, cuando, baja);
    zumbidos.gain.setTargetAtTime(1, cuando + espera, sube);
  }

  /** @type {(ReturnType<typeof raspador> | null)[]} */
  const voces = [];
  let hasta = 0;

  /** Suena un pedazo ya hecho. @type {(canales: Float32Array[], desde: number) => void} */
  function pega(canales, desde) {
    const b = ctx.createBuffer(
      canales.length,
      canales[0].length,
      ctx.sampleRate,
    );
    canales.forEach((c, i) => b.getChannelData(i).set(c));
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(zumbidos);
    s.onended = () => s.disconnect();
    s.start(desde);
  }
  const cerillo = raspon(rand);
  let raspado = 0;
  /** @type {Consola["raspa"]} */
  function raspa(rapidez, calor, cuando = ctx.currentTime) {
    if (!rapidez || raspado > cuando + RASPA.antes) return;
    const desde = Math.max(raspado, cuando + RASPA.entra);
    raspado = desde + RASPA.pedazo;
    const que = cerillo(rapidez, calor, desde, raspado);
    if (que.length) pega([junta(que, desde, ctx.sampleRate, rand)], desde);
  }

  /** Todos van en un solo pedazo: así cuestan un nodo cada tanto.
   * @type {Consola["zumba"]} */
  function zumba(van, cuando = ctx.currentTime) {
    van.forEach((v, i) => {
      if (!v) voces[i] = null;
      else voces[i] ??= raspador(v.de, rand);
    });
    if (hasta > cuando + RASPA.antes) return;
    const desde = Math.max(hasta, cuando + RASPA.entra);
    hasta = desde + RASPA.pedazo;
    const suenan = van.map((v, i) => {
      const que = v && voces[i]?.(v.anda, desde, hasta);
      return junta(que ?? [], desde, ctx.sampleRate, rand);
    });
    const n = Math.max(...suenan.map((m) => m.length));
    // Con una muestra, nadie dijo nada.
    if (n < 2) return;
    const canales = [new Float32Array(n), new Float32Array(n)];
    const { lado, nivel } = van.length > 2 ? RASPA.tres : DOS;
    suenan.forEach((m, i) => {
      const pan = ((lado[i] + 1) * Math.PI) / 4;
      [nivel * Math.cos(pan), nivel * Math.sin(pan)].forEach((g, k) => {
        const c = canales[k];
        for (let j = 0; j < m.length; j++) c[j] += m[j] * g;
      });
    });
    pega(canales, desde);
  }

  return {
    toca,
    zumba,
    raspa,
    golpea(fuerza, contra, pan = 0, cuando = ctx.currentTime) {
      if (cuando < racha.hasta && fuerza < racha.fuerza * RACHA.crece) return;
      const suena = golpe(fuerza, contra);
      if (!suena.length) return;
      Object.assign(racha, { hasta: cuando + RACHA.dura, fuerza });
      for (const q of suena) toca(q, pan, cuando);
    },
    volumen(v, cuando = ctx.currentTime) {
      todo.gain.cancelScheduledValues(cuando);
      todo.gain.setTargetAtTime(v, cuando, CONSOLA.rampa / 2);
    },
    cuanto: () => todo.gain.value,
    prepara(ms) {
      const hasta = performance.now() + ms;
      do {
        const falta = SONIDOS.find((s) => !hechos.has(s));
        if (!falta) return false;
        horno(falta).next();
      } while (performance.now() < hasta);
      return true;
    },
  };
}
