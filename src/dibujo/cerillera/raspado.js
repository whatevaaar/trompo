// El cerillo que se raspa para jugar: enseña cómo, sigue al dedo a jalones,
// suelta chispas, deja su raya y prende por ganas (ADR 0025).
import * as THREE from "three";
import { entre, mezcla, rampa } from "../../base/num.js";
import { chispas } from "./chispas.js";
import { fogonazo } from "./fogonazo.js";
import { llama } from "./fosforo.js";
import { CALOR, friccion, ganas as conGanas } from "./friccion.js";
import { cabezaEn, palillo } from "./palillo.js";
import { raya } from "./raya.js";

// Dónde descansa la mano, desde el centro de la lija y en partes de su medio
// tamaño, y a qué altura puede raspar.
const REPOSO = { x: 0.86, y: -0.84 };
const MANO = { y: [-0.92, -0.7], ladea: -1.9, orilla: 0.75 };
const DEDO = {
  // A dónde llega la cabeza con el dedo en la orilla derecha (cm desde ella).
  orilla: 1,
  // Lo que tarda en brincar al dedo (cm por segundo) y lo que se alza.
  vuela: 150,
  alza: 1.1,
  salta: 0.25,
};
// De paseo y a todo (cm/s), para qué tan marcada queda la raya.
const RAYA = [7, 42];
// Lo que se arquea por cada cm que se atrasa, y cuánto tiembla corriendo.
const CEDE = { arco: 0.34, tiembla: 0.11 };
const VUELVE = { dura: 0.3, alza: 1 };
// Se raspa solo: a cuántos cm por segundo, cuántos, y lo que empieza despegado.
const SOLO = { v: 62, cm: 9.5 };
// La seña: raspa tantito, despacio, y regresa por el aire.
const SENA = { luego: 1.5, cada: 2.6, v: 15, cm: 6.4 };
const TIEMBLA = { cada: 3.4, dura: 0.5, ritmo: 40, a: 0.16 };
const TOQUE = {
  chispas: 7,
  vuela: 26,
  k: 0.8,
  sube: 1.5,
  dura: 0.32,
  sena: 0.5,
};
const CHASCA = { desde: 11 };
const LLAMA = {
  alto: 3.4,
  crece: 9,
  lame: [31, 0.1, 23, 0.14],
  tam: [0.95, 1.6],
  brota: [0.9, 7],
  alza: 0.35,
  z: 1.2,
  chispas: [10, 26],
  vuela: [24, 46],
};
const MS = 1000;
const { smoothstep } = THREE.MathUtils;

/** @typedef {"quieto" | "mano" | "solo" | "sena"} Modo */
/** Lo que pasó en el último cuadro, para que se oiga y se sienta.
 * @typedef {{ rapidez: number, calor: number, corrio: number, saltos: number }} Roce */

/** @param {boolean} calma */
export function raspado(calma) {
  const rand = Math.random;
  const grupo = new THREE.Group();
  const palo = palillo();
  const [suelta, marca, luz] = [chispas(rand), raya(rand), fogonazo()];
  const fuego = llama(LLAMA.alto);
  fuego.traverse((o) => (o.renderOrder = 7));
  grupo.add(palo.grupo, suelta.grupo, marca.grupo, luz.malla, fuego);
  // La de verdad y la de la seña, que no calienta nada.
  const [suya, muestra] = [friccion(rand, calma), friccion(rand, calma)];

  /** @type {Modo} */
  let modo = "quieto";
  /** Medio ancho y medio alto de la lija (cm). */
  let [w, h] = [7, 3];
  /** Donde va la mano, de dónde viene y cuánto le falta para llegar (s). */
  const mano = { x: 0, y: 0, deX: 0, deY: 0, falta: 0, dura: 1, alza: 0 };
  /** A dónde lleva la cabeza quien la mueva. */
  let quiere = 0;
  /** Ya no hay dedo, y la cabeza acaba de llegar. */
  let suelto = false;
  let hacia = -1;
  let prendido = 0;
  let sabe = false;
  let espera = SENA.luego;
  /** Hace cuánto lo tocaron (s). */
  let toque = Infinity;
  let cabeza = 0;
  /** @type {Roce} */
  let roce = { rapidez: 0, calor: 0, corrio: 0, saltos: 0 };
  let alPrender = () => {};

  // Lo que sale hasta que prende se dibuja un cuadro, chiquito, con el menú: si no,
  // su primera vez sube a la tarjeta de video a media llama.
  /** @type {THREE.Object3D[]} */
  const estrenan = [];
  grupo.traverse((o) => {
    if (!o.visible) estrenan.push(o);
  });
  let estrenados = false;
  function estrena() {
    if (!estrenan.length) return;
    for (const o of estrenan) {
      o.visible = !estrenados;
      o.scale.setScalar(estrenados ? 1 : 1 / MS);
    }
    if (estrenados) estrenan.length = 0;
    estrenados = true;
  }

  const reposo = () => ({ x: w * REPOSO.x, y: h * REPOSO.y });
  const tope = () => w - MANO.orilla;
  /** @type {(x: number, y: number, dura: number, alza: number) => void} */
  function ve(x, y, dura, alza) {
    const { x: deX, y: deY } = donde();
    Object.assign(mano, { x, y, deX, deY, dura, alza, falta: dura });
  }
  /** Dónde va la mano ahora. */
  function donde() {
    const k = mano.falta > 0 ? 1 - mano.falta / mano.dura : 1;
    const s = smoothstep(k, 0, 1);
    return {
      x: mezcla(mano.deX, mano.x, s),
      y: mezcla(mano.deY, mano.y, s),
      alza: mano.falta > 0 ? Math.sin(k * Math.PI) * mano.alza : 0,
    };
  }
  function regresa() {
    modo = "quieto";
    suelto = false;
    const { x, y } = reposo();
    ve(x, y, calma ? 0 : VUELVE.dura, VUELVE.alza);
    marca.corta();
    espera = sabe ? TIEMBLA.cada : SENA.cada;
  }
  /** Acabó el intento. */
  function acaba() {
    suya.levanta();
    mano.x = suya.x() - MANO.ladea;
    regresa();
  }
  /** Empieza a raspar solo, desde donde está. @type {(m: Modo) => void} */
  function solo(m) {
    modo = m;
    // El toque que lo pide llega junto con el dedo que se alza.
    suelto = false;
    const f = m === "sena" ? muestra : suya;
    quiere = entre(donde().x + MANO.ladea, -tope(), tope());
    hacia = quiere > 0 ? -1 : 1;
    f.apoya(quiere);
    mano.falta = 0;
    marca.corta();
  }
  function prende() {
    if (prendido) return;
    prendido = 1 / MS;
    fuego.visible = true;
    const k = suya.ganas();
    palo.quema(true);
    if (!calma) {
      const { chispas: n, vuela } = LLAMA;
      const y = cabezaEn(mano.y, MANO.ladea);
      suelta.truena(
        cabeza,
        y,
        mezcla(n[0], n[1], k),
        mezcla(vuela[0], vuela[1], k),
      );
      suelta.chasca(1);
    }
    alPrender();
  }
  /** @type {(dt: number, seg: number) => void} */
  function arde(dt, seg) {
    prendido += dt;
    const k = suya.ganas();
    const [va, dx, vb, dy] = LLAMA.lame;
    const [brota, baja] = LLAMA.brota;
    const crece = Math.min(1, prendido * LLAMA.crece);
    const golpe = calma ? 0 : brota * k * Math.exp(-prendido * baja);
    const tam = crece * mezcla(LLAMA.tam[0], LLAMA.tam[1], k) + golpe * crece;
    fuego.scale.set(
      tam * (1 + dx * Math.sin(seg * va)),
      tam * (1 + dy * Math.sin(seg * vb)),
      1,
    );
    if (!calma) luz.pon(prendido, k);
  }
  /** Lo que se mueve sin dedo. @type {(dt: number) => void} */
  function anda(dt) {
    if (modo === "quieto") {
      espera -= dt;
      if (!sabe && !calma && espera <= 0 && mano.falta <= 0) solo("sena");
      return;
    }
    if (modo === "mano") return;
    const { v, cm } = modo === "solo" ? SOLO : SENA;
    const de = w * REPOSO.x + MANO.ladea;
    quiere = entre(quiere + hacia * v * dt, -tope(), tope());
    const corrio = Math.abs(quiere - de);
    if (Math.abs(quiere) < tope() && corrio < cm) return;
    if (modo === "sena") return regresa();
    // Solo, prende siempre.
    suya.fuerza();
    prende();
  }
  return {
    grupo,
    fuego,
    prendido: () => prendido,
    ganas: () => suya.ganas(),
    roce: () => roce,
    /** Lo pone en esa lija: lo que mide (cm). @type {(ancho: number, alto: number) => void} */
    en(ancho, alto) {
      if (w === ancho / 2 && h === alto / 2) return;
      [w, h] = [ancho / 2, alto / 2];
      Object.assign(mano, reposo(), { falta: 0 });
    },
    /** El dedo lo agarra, en partes de la lija: de 0 a 1.
     * @type {(u: number, v: number) => void} */
    toma(u, v) {
      if (prendido || modo === "solo") return;
      if (suelto) acaba();
      modo = "mano";
      this.lleva(u, v);
      const x = quiere - MANO.ladea;
      const y = entre((1 - 2 * v) * h, MANO.y[0] * h, MANO.y[1] * h);
      const lejos = Math.abs(x - donde().x);
      const alza = Math.min(DEDO.alza, lejos * DEDO.salta);
      ve(x, y, calma ? 0 : lejos / DEDO.vuela, alza);
      suya.apoya(quiere);
      marca.corta();
    },
    /** @type {(u: number, v: number) => void} */
    lleva(u, v) {
      if (modo !== "mano" || suelto) return;
      quiere = mezcla(-tope(), w - DEDO.orilla, entre(u, 0, 1));
      suya.lleva(quiere);
      if (mano.falta > 0) mano.x = quiere - MANO.ladea;
      else mano.y = entre((1 - 2 * v) * h, MANO.y[0] * h, MANO.y[1] * h);
    },
    /** Lo que le faltaba por raspar lo acaba con el vuelo que traía. `duro`: lo que
     * estuvo el dedo (ms). @type {(duro?: number) => void} */
    suelta(duro = 0) {
      if (modo !== "mano" || prendido || suelto) return;
      suelto = true;
      suya.avienta(tope(), duro / MS);
      quiere = suya.meta();
      if (mano.falta > 0) mano.x = quiere - MANO.ladea;
    },
    /** Lo tocaron sin raspar: brinca, chispea y enseña cómo. */
    brinca() {
      if (prendido || modo === "solo") return;
      toque = 0;
      const y = cabezaEn(mano.y, MANO.ladea);
      suelta.truena(mano.x + MANO.ladea, y, TOQUE.chispas, TOQUE.vuela);
      suelta.chasca(TOQUE.k);
      espera = TOQUE.sena;
      if (!calma) return;
      // Quieto, la seña es la raya ya hecha.
      for (let i = 0; i <= SENA.cm; i++)
        marca.pasa(mano.x + MANO.ladea - i, y, 0);
      marca.corta();
    },
    /** Se raspa solo, y prende. */
    prende() {
      if (prendido || modo === "solo") return;
      const { x, y } = reposo();
      Object.assign(mano, { x, y, falta: 0 });
      solo("solo");
    },
    apaga() {
      prendido = 0;
      roce = { rapidez: 0, calor: 0, corrio: 0, saltos: 0 };
      fuego.visible = false;
      suya.apaga();
      luz.apaga();
      palo.quema(false);
      regresa();
      mano.falta = 0;
    },
    /** Si ya lo raspó alguna vez: entonces ya no se le enseña.
     * @type {(si: boolean) => void} */
    sabe(si) {
      sabe = si;
    },
    /** @type {(f: () => void) => void} */
    alPrender(f) {
      alPrender = f;
    },
    /** Lo que jala a la caja (cm). */
    jala: () => (calma || prendido || modo !== "mano" ? 0 : suya.atras()),
    /** @type {(dt: number, seg: number) => void} */
    avanza(dt, seg) {
      const quietos = prendido > 0;
      mano.falta = Math.max(0, mano.falta - dt);
      if (!quietos) anda(dt);
      if (suelto && !quietos && mano.falta <= 0 && suya.llego()) acaba();
      const f = modo === "sena" ? muestra : suya;
      const raspa = !quietos && modo !== "quieto" && mano.falta <= 0;
      if (raspa) f.lleva(quiere);
      const paso = f.avanza(dt, raspa);
      if (f !== suya) suya.avanza(dt, false);
      const rapidez = f.rapidez();
      if (raspa) mano.x = quiere - MANO.ladea;
      const { x, y, alza } = donde();
      let brinco = alza;
      if (raspa) {
        cabeza = f.x();
        if (!calma)
          cabeza += (rand() - 1 / 2) * CEDE.tiembla * conGanas(rapidez) * 2;
      } else if (!quietos) {
        cabeza = x + MANO.ladea;
        toque += dt;
        if (!calma && toque < TOQUE.dura)
          brinco += Math.sin((toque / TOQUE.dura) * Math.PI) * TOQUE.sube;
        const calmado = sabe && !calma && modo === "quieto" && mano.falta <= 0;
        if (calmado && seg % TIEMBLA.cada < TIEMBLA.dura)
          cabeza += Math.sin(seg * TIEMBLA.ritmo) * TIEMBLA.a;
      }
      const alto = cabezaEn(y, cabeza - x);
      const arco = raspa && !calma ? f.atras() * CEDE.arco : 0;
      palo.pon(x, y, cabeza, quietos ? LLAMA.alza : brinco, arco);
      const calor = suya.calor();
      palo.calienta(quietos ? 1 : calor);
      if (raspa) {
        marca.pasa(cabeza, alto, rampa(rapidez, RAYA[0], RAYA[1]));
        suelta.raspa(cabeza, alto, paso.corrio, rapidez);
        if (paso.saltos && rapidez > CHASCA.desde)
          suelta.chasca(conGanas(rapidez));
      }
      const humea = quietos ? 0 : rampa(calor, CALOR.humo, 1);
      suelta.avanza(dt, cabeza, alto, humea);
      marca.avanza(dt);
      fuego.position.set(cabeza, alto, LLAMA.z);
      luz.malla.position.set(cabeza, alto, 1);
      roce = {
        rapidez: raspa ? rapidez : 0,
        calor: quietos ? 0 : calor,
        corrio: Math.abs(paso.corrio),
        saltos: paso.saltos,
      };
      if (paso.prendio && modo !== "sena") prende();
      if (prendido) arde(dt, seg);
      else estrena();
    },
  };
}
