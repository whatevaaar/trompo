// La consola: los dos zumbidos, los toques y el limitador, sobre cualquier
// contexto de audio (ADR 0023). Recibe la hora de cada cosa, así que también
// sirve sin bocinas, para medir.
import { entre } from "../base/num.js";
import { rango } from "../base/rng.js";
import { porTandas } from "./horno.js";
import { RECETAS, SONIDOS } from "./recetas.js";
import { golpe } from "./tonos.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Sonido } from "./recetas.js" */
/** @import { Nota, Toque } from "./tonos.js" */

const CONSOLA = {
  // El volumen de los toques y el del zumbido de un trompo.
  toques: 1.35,
  zumbido: 0.042,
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
const ZUMBA = {
  // Cuánto pesa cada armónico. El tuyo, lleno; el del otro, hueco.
  armonicos: [
    [0.45, 1, 0.8, 0.62, 0.45, 0.34, 0.24, 0.18, 0.12, 0.08],
    [0.7, 0.35, 1, 0.22, 0.6, 0.14, 0.3, 0.08, 0.14],
  ],
  // Lo que resuena la madera: por eso se oye en una bocina chica.
  cuerpo: [
    { frequency: 340, Q: 1.1, gain: 9 },
    { frequency: 690, Q: 1.6, gain: 6 },
  ],
  // Por debajo de esto (Hz) solo se cansaría la bocina.
  piso: 170,
  // Qué tan rápido sigue al trompo (s), y cada cuánto se le pregunta.
  sigue: 0.035,
  cada: 0.03,
  // Un poco a su lado aunque los dos anden en el centro.
  aparta: [-0.16, 0.16],
};
const AGACHA = {
  // Cuánto se agacha el zumbido con un toque, y cómo regresa (s).
  hondo: 0.85,
  baja: 0.006,
  espera: 0.12,
  sube: 0.14,
};
// Un golpe rebota muchas veces: dentro de este rato (s) cuenta como uno, salvo
// que el que siga sea así de más fuerte.
const RACHA = { dura: 0.07, crece: 1.7 };
// Lo que cambia la nota de un golpe a otro.
const VARIA = [0.94, 1.06];
// Al soltarse baja así de rápido y, cuando ya no se oye, se corta (s).
const SALE = { baja: 0.02, corta: 0.2 };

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
 * @typedef {object} Consola
 * @property {(t: Toque, pan?: number, cuando?: number) => void} toca  `pan`, de
 *   -1 a 1
 * @property {(fuerza: number, contra: "trompo" | "punta" | "bordo", pan?: number, cuando?: number) => void} golpea
 * @property {(lado: number, n: Nota | null, pan?: number, cuando?: number) => void} zumba
 *   sin nota, se calla y se suelta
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
  const salida = perilla(LIMITE.salida, techo);
  const freno = new DynamicsCompressorNode(ctx, LIMITE.freno);
  freno.connect(salida);
  const todo = perilla(0, freno);
  const toques = perilla(CONSOLA.toques, todo);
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
    const { hondo, baja, espera, sube } = AGACHA;
    zumbidos.gain.cancelScheduledValues(cuando);
    zumbidos.gain.setTargetAtTime(1 - hondo * q.tapa, cuando, baja);
    zumbidos.gain.setTargetAtTime(1, cuando + espera, sube);
  }

  /** @param {number} lado */
  function voz(lado) {
    const o = ctx.createOscillator();
    const peso = ZUMBA.armonicos[lado];
    const seno = new Float32Array([0, ...peso]);
    o.setPeriodicWave(
      ctx.createPeriodicWave(new Float32Array(seno.length), seno),
    );
    const donde = ctx.createStereoPanner();
    donde.connect(zumbidos);
    const fuerza = perilla(0, donde);
    // El temblor multiplica: se monta sobre 1.
    const tiembla = perilla(1, fuerza);
    const brillo = ctx.createBiquadFilter();
    brillo.connect(tiembla);
    const piso = new BiquadFilterNode(ctx, {
      type: "highpass",
      frequency: ZUMBA.piso,
    });
    /** @type {AudioNode} */
    let sigue = brillo;
    const cuerpo = ZUMBA.cuerpo.map((c) => {
      const f = new BiquadFilterNode(ctx, { type: "peaking", ...c });
      f.connect(sigue);
      sigue = f;
      return f;
    });
    piso.connect(sigue);
    o.connect(piso);
    const lento = ctx.createOscillator();
    const hondo = perilla(0, tiembla);
    hondo.disconnect();
    hondo.connect(tiembla.gain);
    lento.connect(hondo);
    const nodos = [o, piso, ...cuerpo, brillo, tiembla, fuerza, donde];
    return {
      o,
      lento,
      hondo,
      brillo,
      fuerza,
      donde,
      nodos: [...nodos, lento, hondo],
      antes: -1,
      nuevo: true,
    };
  }
  /** @type {(ReturnType<typeof voz> | null)[]} */
  const voces = [null, null];

  /** @type {Consola["zumba"]} */
  function zumba(lado, n, pan = 0, cuando = ctx.currentTime) {
    let v = voces[lado];
    if (!n) {
      if (!v) return;
      voces[lado] = null;
      const { o, lento, fuerza, nodos } = v;
      fuerza.gain.setTargetAtTime(0, cuando, SALE.baja);

      const fin = cuando + SALE.corta;
      o.stop(fin);
      lento.stop(fin);
      o.onended = () => nodos.forEach((x) => x.disconnect());
      return;
    }
    if (!v) {
      v = voces[lado] = voz(lado);
      v.o.start(cuando);
      v.lento.start(cuando);
    }
    if (cuando - v.antes < ZUMBA.cada) return;
    v.antes = cuando;
    const en = entre(pan * CONSOLA.abre + ZUMBA.aparta[lado], -1, 1);
    /** @type {[AudioParam, number][]} */
    const pide = [
      [v.o.frequency, n.hz],
      [v.o.detune, n.desvia],
      [v.brillo.frequency, n.brillo],
      [v.hondo.gain, n.tiembla],
      [v.lento.frequency, n.ritmo],
      [v.donde.pan, en],
    ];
    for (const [p, x] of pide)
      if (v.nuevo) p.setValueAtTime(x, cuando);
      else p.setTargetAtTime(x, cuando, ZUMBA.sigue);
    v.nuevo = false;
    const g = n.fuerza * CONSOLA.zumbido;
    v.fuerza.gain.setTargetAtTime(g, cuando, ZUMBA.sigue);
  }

  return {
    toca,
    zumba,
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
