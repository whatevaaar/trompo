// El cerillo que se raspa para jugar: enseña cómo, sigue al dedo a jalones,
// suelta chispas, deja su raya y prende por ganas (ADR 0025). Es uno solo y se va a
// la lija de la pantalla que se ve (ADR 0041).
import { entre, mezcla, rampa } from "../../base/num.js";
import { chispas } from "./chispas.js";
import { CALOR, friccion, ganas as conGanas } from "./friccion.js";
import { cabezaEn, llama, palillo } from "./pincel.js";
/** @import { G } from "../lienzo.js" */

// Lo que mide la lija a lo ancho (cm), y lo que el dibujo se sale de ella (px).
const LIJA = { cm: 14.5, sale: { arriba: 170, abajo: 30, lados: 12 } };
const NITIDEZ = 2;
// Dónde va la cabeza, en partes del medio alto de la lija: al descansar se asoma, y
// raspando va entre estas dos. `x`: dónde descansa la mano.
const REPOSO = { x: 0.9, cabeza: 0.75 };
const MANO = { cabeza: [-0.1, 0.45], ladea: -1.5, orilla: 0.75 };
const DEDO = {
  // A dónde llega la cabeza con el dedo en la orilla derecha (cm desde ella).
  orilla: 1,
  // Lo que tarda en brincar al dedo (cm por segundo) y lo que se alza.
  vuela: 150,
  baja: 0.03,
  alza: 0.5,
  salta: 0.25,
};
// De paseo y a todo (cm/s), para qué tan marcada queda la raya.
const RAYA = [7, 42];
// Lo que se arquea por cada cm que se atrasa, y cuánto tiembla corriendo.
const CEDE = { arco: 0.2, tiembla: 0.11 };
const VUELVE = { dura: 0.3, alza: 0.5 };
// Se raspa solo: a cuántos cm por segundo, cuántos, y lo que empieza despegado.
const SOLO = { v: 62, cm: 9.5 };
// La seña: raspa tantito, despacio, y regresa por el aire.
const SENA = { luego: 1.5, cada: 2.6, v: 15, cm: 6.4 };
// Lo que tarda en bajar a la lija cuando se raspa solo (s).
const BAJA = { dura: 0.16 };
// Lo más que la cabeza se aparta de la mano (cm).
const ALCANCE = 3;
const TIEMBLA = { cada: 3.4, dura: 0.5, ritmo: 40, a: 0.16 };
const TOQUE = {
  chispas: 7,
  vuela: 26,
  k: 0.8,
  sube: 0.9,
  dura: 0.32,
  sena: 0.5,
};
const CHASCA = { desde: 11 };
const LLAMA = {
  alto: 3,
  crece: 9,
  lame: [31, 0.1, 23, 0.14],
  tam: [0.95, 1.6],
  brota: [0.9, 7],
  alza: 0.2,
  chispas: [10, 26],
  vuela: [24, 46],
};
const MS = 1000;
/** @type {(k: number) => number} */
const suave = (k) => (1 - Math.cos(Math.PI * k)) / 2;

/** @typedef {"quieto" | "mano" | "solo" | "sena"} Modo */
/** Lo que pasó en el último cuadro, para que se oiga y se sienta.
 * @typedef {{ rapidez: number, calor: number, corrio: number, saltos: number }} Roce */
/** @type {Roce} */
const NADA = { rapidez: 0, calor: 0, corrio: 0, saltos: 0 };

/** @param {boolean} calma */
export function cerillo(calma) {
  const rand = Math.random;
  const lienzo = document.createElement("canvas");
  lienzo.className = "cerillo";
  const g = /** @type {G} */ (lienzo.getContext("2d"));
  const suelta = chispas(rand);
  // La de verdad y la de la seña, que no calienta nada.
  const [suya, muestra] = [friccion(rand, calma), friccion(rand, calma)];
  /** La lija donde está. @type {HTMLElement | null} */
  let lija = null;
  /** Lo que mide (px), cuántos por cm y su medio ancho y medio alto (cm). */
  let [ancho, alto, px] = [0, 0, 1];
  let [w, h] = [LIJA.cm / 2, 1];

  /** @type {Modo} */
  let modo = "quieto";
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
  let roce = NADA;
  /** Si falta dibujar cómo quedó. */
  let sucio = true;
  let alPrender = () => {};

  /** La mano, para que la cabeza quede a esa altura. @type {(k: number) => number} */
  const manoEn = (k) => k * h - cabezaEn(0, MANO.ladea);
  const reposo = () => ({ x: w * REPOSO.x, y: manoEn(REPOSO.cabeza) });
  /** A la altura del dedo, `v` de 0 a 1 desde arriba. @type {(v: number) => number} */
  const conDedo = (v) =>
    manoEn(entre(1 - 2 * v, MANO.cabeza[0], MANO.cabeza[1]));
  const raspando = () => manoEn((MANO.cabeza[0] + MANO.cabeza[1]) / 2);
  const tope = () => w - MANO.orilla;
  /** @type {(x: number, y: number, dura: number, alza: number) => void} */
  function ve(x, y, dura, alza) {
    const { x: deX, y: deY } = donde();
    Object.assign(mano, { x, y, deX, deY, dura, alza, falta: dura });
  }
  /** Dónde va la mano ahora. */
  function donde() {
    const k = mano.falta > 0 ? 1 - mano.falta / mano.dura : 1;
    return {
      x: mezcla(mano.deX, mano.x, suave(k)),
      y: mezcla(mano.deY, mano.y, suave(k)),
      alza: mano.falta > 0 ? Math.sin(k * Math.PI) * mano.alza : 0,
    };
  }
  function regresa() {
    modo = "quieto";
    suelto = false;
    const { x, y } = reposo();
    ve(x, y, calma ? 0 : VUELVE.dura, VUELVE.alza);
    suelta.corta();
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
    const x = quiere - MANO.ladea;
    ve(x, raspando(), calma ? 0 : BAJA.dura, 0);
    suelta.corta();
  }
  function prende() {
    if (prendido) return;
    prendido = 1 / MS;
    const k = suya.ganas();
    if (!calma) {
      const { chispas: n, vuela } = LLAMA;
      const y = cabezaEn(mano.y, MANO.ladea);
      const cuantas = mezcla(n[0], n[1], k);
      suelta.truena(cabeza, y, cuantas, mezcla(vuela[0], vuela[1], k));
      suelta.chasca(1);
    }
    alPrender();
  }
  /** Lo que se mueve sin dedo. @type {(dt: number) => void} */
  function anda(dt) {
    if (modo === "quieto") {
      espera -= dt;
      if (!sabe && !calma && espera <= 0 && mano.falta <= 0) solo("sena");
      return;
    }
    if (modo === "mano" || mano.falta > 0) return;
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
  /** Lo que se alza sin raspar: el brinco de un toque. Y, si ya sabe, tiembla.
   * @type {(dt: number, seg: number, alza: number) => number} */
  function inquieto(dt, seg, alza) {
    toque += dt;
    const calmado = sabe && !calma && modo === "quieto" && mano.falta <= 0;
    if (calmado && seg % TIEMBLA.cada < TIEMBLA.dura) {
      cabeza += Math.sin(seg * TIEMBLA.ritmo) * TIEMBLA.a;
      sucio = true;
    }
    if (calma || toque >= TOQUE.dura) return alza;
    return alza + Math.sin((toque / TOQUE.dura) * Math.PI) * TOQUE.sube;
  }
  /** @type {(seg: number, y: number) => void} */
  function arde(seg, y) {
    const k = suya.ganas();
    const [va, dx, vb, dy] = LLAMA.lame;
    const [brota, baja] = LLAMA.brota;
    const crece = Math.min(1, prendido * LLAMA.crece);
    const golpe = calma ? 0 : brota * k * Math.exp(-prendido * baja);
    const tam = crece * (mezcla(LLAMA.tam[0], LLAMA.tam[1], k) + golpe);
    const suyo = tam * LLAMA.alto;
    llama(
      g,
      cabeza,
      y,
      suyo * (1 + dx * Math.sin(seg * va)),
      suyo * (1 + dy * Math.sin(seg * vb)),
    );
  }
  /** Se ajusta a su lija. */
  function mide() {
    if (!lija) return;
    const { offsetWidth, offsetHeight } = lija;
    if (!offsetWidth || (offsetWidth === ancho && offsetHeight === alto))
      return;
    [ancho, alto] = [offsetWidth, offsetHeight];
    px = ancho / LIJA.cm;
    h = alto / px / 2;
    const { arriba, abajo, lados } = LIJA.sale;
    const n = Math.min(NITIDEZ, devicePixelRatio);
    lienzo.width = (ancho + 2 * lados) * n;
    lienzo.height = (alto + arriba + abajo) * n;
    Object.assign(mano, reposo(), { falta: 0 });
    sucio = true;
  }
  /** @type {(seg: number, arco: number, alza: number) => void} */
  function dibuja(seg, arco, alza) {
    const { arriba, lados } = LIJA.sale;
    const k = (px * lienzo.width) / (ancho + 2 * lados);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, lienzo.width, lienzo.height);
    const medio = ((arriba + alto / 2) * k) / px;
    g.setTransform(k, 0, 0, -k, lienzo.width / 2, medio);
    g.lineJoin = "round";
    g.save();
    g.beginPath();
    g.rect(-w, -h, 2 * w, 2 * h);
    g.clip();
    suelta.atras(g);
    g.restore();
    const { x, y } = donde();
    const quemado = prendido > 0;
    const calor = quemado ? 1 : suya.calor();
    const suAlza = quemado ? LLAMA.alza : alza;
    palillo(g, { x, y, cabeza, alza: suAlza, arco, calor, quemado });
    const alta = cabezaEn(y, cabeza - x);
    if (quemado) arde(seg, alta);
    suelta.encima(g, cabeza, alta);
  }
  return {
    /** Se muda a esa lija. @type {(otra: HTMLElement) => void} */
    en(otra) {
      if (otra === lija) return;
      lija = otra;
      lija.append(lienzo);
      suelta.limpia();
      ancho = 0;
      mide();
    },
    ganas: () => suya.ganas(),
    roce: () => roce,
    /** Dónde se ve la llama (px de la pantalla). */
    llama() {
      if (!lija) return null;
      const { left, top } = lija.getBoundingClientRect();
      const y = cabezaEn(donde().y, MANO.ladea);
      return { x: left + (cabeza + w) * px, y: top + (h - y) * px, w: 0, h: 0 };
    },
    /** El dedo lo agarra, en partes de la lija: de 0 a 1.
     * @type {(u: number, v: number) => void} */
    toma(u, v) {
      if (prendido || modo === "solo") return;
      if (suelto) acaba();
      modo = "mano";
      this.lleva(u, v);
      const x = quiere - MANO.ladea;
      const lejos = Math.abs(x - donde().x);
      const alza = Math.min(DEDO.alza, lejos * DEDO.salta);
      const dura = Math.max(DEDO.baja, lejos / DEDO.vuela);
      ve(x, conDedo(v), calma ? 0 : dura, alza);
      suya.apoya(quiere);
      suelta.corta();
    },
    /** @type {(u: number, v: number) => void} */
    lleva(u, v) {
      if (modo !== "mano" || suelto) return;
      quiere = mezcla(-tope(), w - DEDO.orilla, entre(u, 0, 1));
      suya.lleva(quiere);
      if (mano.falta > 0) mano.x = quiere - MANO.ladea;
      else mano.y = conDedo(v);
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
      const baja = cabezaEn(raspando(), MANO.ladea);
      for (let i = 0; i <= SENA.cm; i++)
        suelta.marca(w * REPOSO.x + MANO.ladea - i, baja, 0);
      suelta.corta();
    },
    /** Se raspa solo, y prende. */
    prende() {
      if (prendido || modo === "solo") return;
      Object.assign(mano, reposo(), { falta: 0 });
      solo("solo");
    },
    apaga() {
      prendido = 0;
      roce = NADA;
      suya.apaga();
      regresa();
      mano.falta = 0;
      sucio = true;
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
    /** @type {(dt: number, seg: number) => void} */
    avanza(dt, seg) {
      if (!lija?.offsetParent) return;
      mide();
      const quemado = prendido > 0;
      const movia = mano.falta > 0;
      mano.falta = Math.max(0, mano.falta - dt);
      if (quemado) prendido += dt;
      else anda(dt);
      if (suelto && !quemado && mano.falta <= 0 && suya.llego()) acaba();
      const f = modo === "sena" ? muestra : suya;
      const raspa = !quemado && modo !== "quieto" && mano.falta <= 0;
      if (raspa) f.lleva(quiere);
      const paso = f.avanza(dt, raspa);
      if (f !== suya) suya.avanza(dt, false);
      const rapidez = f.rapidez();
      if (raspa) mano.x = quiere - MANO.ladea;
      const { x, y, alza: sube } = donde();
      let alza = sube;
      let arco = 0;
      if (raspa) {
        cabeza = f.x();
        const tiembla = (rand() - 1 / 2) * CEDE.tiembla * conGanas(rapidez) * 2;
        if (!calma) {
          cabeza += tiembla;
          arco = f.atras() * CEDE.arco;
        }
        // Lo más que da el palo.
        cabeza = entre(cabeza, x - ALCANCE, x + ALCANCE);
        const alta = cabezaEn(y, cabeza - x);
        suelta.marca(cabeza, alta, rampa(rapidez, RAYA[0], RAYA[1]));
        suelta.raspa(cabeza, alta, paso.corrio, rapidez);
        if (paso.saltos && rapidez > CHASCA.desde)
          suelta.chasca(conGanas(rapidez));
      } else if (!quemado) {
        cabeza = x + MANO.ladea;
        alza = inquieto(dt, seg, sube);
      }
      const calor = suya.calor();
      const humea = quemado ? 0 : rampa(calor, CALOR.humo, 1);
      suelta.avanza(dt, cabeza, cabezaEn(y, cabeza - x), humea);
      roce = {
        rapidez: raspa ? rapidez : 0,
        calor: quemado ? 0 : calor,
        corrio: Math.abs(paso.corrio),
        saltos: paso.saltos,
      };
      if (paso.prendio && modo !== "sena") prende();
      const vivo =
        movia || raspa || quemado || toque < TOQUE.dura || suelta.vivas();
      // Quieto no se vuelve a dibujar: no cuesta.
      if (vivo || sucio) dibuja(seg, arco, alza);
      sucio = vivo;
    },
  };
}
/** @typedef {ReturnType<typeof cerillo>} Cerillo */
