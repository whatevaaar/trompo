// Mide el sonido sin oírlo (ADR 0023): lo renderiza en Chromium con
// OfflineAudioContext, guarda los WAV en artifacts/sonido/ y revisa que no
// sature, que se oiga en una bocina chica y que los avisos sobresalgan.
//   npm run sonido
import fs from "node:fs";
import * as esbuild from "esbuild";
import { chromium } from "playwright";
import { SONIDOS } from "../src/efectos/recetas.js";
import { final, sigueFinal, suenaEnFinal } from "../src/partida/final.js";
import { suenan, zumbidos } from "../src/sucesos.js";
import { juegan } from "./juega.js";

const HZ = 44100;
const SALE = "artifacts/sonido";
// Lo que se le pide (dBFS y proporciones).
export const PIDE = {
  // Lo más fuerte que puede sonar todo junto.
  pico: 0.95,
  // Parte de la energía por encima de 200 Hz.
  agudo: 0.6,
  // Lo más que un tono puede sobresalir, medio segundo seguido, del ruido que
  // lo rodea (dB). El ruido blanco da 6; el zumbido con nota que sonaba a avión,
  // 53.
  nota: 15,
  // Cuánto más fuerte que los dos raspando va un aviso del rival, en la
  // banda que reproduce un teléfono (dB).
  aviso: 9,
};
const BANDA = 200;
const CUADRO = 1 / 60;

/** Transformada rápida, en su lugar. */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let m = 2; m <= n; m *= 2)
    for (let k = 0; k < m / 2; k++) {
      const [c, s] = [
        Math.cos((-2 * Math.PI * k) / m),
        Math.sin((-2 * Math.PI * k) / m),
      ];
      for (let i = k; i < n; i += m) {
        const j = i + m / 2;
        const [a, b] = [re[j] * c - im[j] * s, re[j] * s + im[j] * c];
        [re[j], im[j]] = [re[i] - a, im[i] - b];
        re[i] += a;
        im[i] += b;
      }
    }
}
/** Pico, energía media (dBFS), la que reproduce un teléfono y qué parte es. */
export function mide(x, hz = HZ) {
  const n = 2 ** Math.ceil(Math.log2(x.length));
  const [re, im] = [new Float64Array(n), new Float64Array(n)];
  re.set(x);
  fft(re, im);
  let [todo, arriba, claro] = [0, 0, 0];
  for (let k = 1; k < n / 2; k++) {
    const e = (re[k] ** 2 + im[k] ** 2) * (2 / n);
    todo += e;
    if ((k * hz) / n > BANDA) arriba += e;
    // Una bocina chica no corta de tajo: lo de aquí para arriba sí es seguro.
    if ((k * hz) / n > 2 * BANDA) claro += e;
  }
  const pico = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const db = (e) => 10 * Math.log10(e / x.length + 1e-12);
  return {
    pico,
    rms: db(todo),
    telefono: db(arriba),
    agudo: arriba / todo,
    claro: claro / todo,
  };
}
/** Lo más fuerte que llega a ir, en ventanas de 50 ms (dB, banda de teléfono). */
export function fuerte(x, hz = HZ) {
  const n = Math.round(hz / 20);
  let mejor = -Infinity;
  for (let i = 0; i + n <= x.length; i += n >> 1)
    mejor = Math.max(mejor, mide(x.subarray(i, i + n), hz).telefono);
  return mejor;
}
const VENTANA = 4096;
/** La energía por frecuencia de un cachito. */
function espectro(x, i0) {
  const [re, im] = [new Float64Array(VENTANA), new Float64Array(VENTANA)];
  for (let i = 0; i < VENTANA; i++)
    re[i] =
      (x[i0 + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / VENTANA));
  fft(re, im);
  return re.subarray(0, VENTANA / 2).map((v, k) => v * v + im[k] * im[k]);
}
/** Lo que más sobresale un tono de sus vecinos, sostenido medio segundo (dB).
 * Un toque suelto no cuenta; una nota, sí. */
export function sobresale(x) {
  const [junta, medio] = [11, VENTANA / 2];
  const cuadros = [];
  for (let i = 0; i + VENTANA < x.length; i += medio)
    cuadros.push(espectro(x, i));
  let peor = 0;
  for (let j = 0; j + junta <= cuadros.length; j += 3) {
    const van = cuadros.slice(j, j + junta);
    const suma = van.reduce((s, c) => s + c.reduce((a, b) => a + b, 0), 0);
    if (suma / junta < 3e-3) continue;
    const m = Array.from({ length: medio }, (_, k) =>
      van.reduce((s, c) => s + (10 * Math.log10(c[k] + 1e-12)) / junta, 0),
    );
    for (let k = 6; k < 1100; k++) {
      const [de, a] = [Math.min(k * 0.84, k - 6), Math.max(k * 1.19, k + 6)];
      const vecinos = m
        .slice(Math.max(2, Math.floor(de)), Math.ceil(a) + 1)
        .filter((_, i) => Math.abs(i + Math.max(2, Math.floor(de)) - k) > 2)
        .sort((a, b) => a - b);
      peor = Math.max(peor, m[k] - vecinos[vecinos.length >> 1]);
    }
  }
  return peor;
}
/** Hacia dónde se va el centro de la energía (octavas por segundo). Solo es un
 * dato: en tramos cortos brinca, y los toques de madera lo bajan sin que nada
 * se deslice. Que el raspado no baje lo cuida test/tierra.test.js. */
export function desliza(x, hz = HZ) {
  const p = [];
  for (let i = 0; i + VENTANA * 2 < x.length; i += hz >> 2) {
    let [e, s] = [0, 0];
    espectro(x, i).forEach((v, k) => {
      if (k < 4) return;
      e += v;
      s += v * Math.log2((k * hz) / VENTANA);
    });
    if (e > 1e-3) p.push([i / hz, s / e]);
  }
  const [mx, my] = [0, 1].map((k) =>
    p.reduce((s, v) => s + v[k] / p.length, 0),
  );
  const arriba = p.reduce((s, [t, c]) => s + (t - mx) * (c - my), 0);
  return arriba / p.reduce((s, [t]) => s + (t - mx) ** 2, 0);
}
/** @type {(nombre: string, canales: Float32Array[]) => void} */
function guarda(nombre, canales) {
  const n = canales[0].length;
  const b = Buffer.alloc(44 + n * 4);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n * 4, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(2, 22);
  b.writeUInt32LE(HZ, 24);
  b.writeUInt32LE(HZ * 4, 28);
  b.writeUInt16LE(4, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++)
    canales.forEach((c, k) =>
      b.writeInt16LE(
        Math.round(Math.max(-1, Math.min(1, c[i])) * 32767),
        44 + i * 4 + k * 2,
      ),
    );
  fs.writeFileSync(`${SALE}/${nombre}.wav`, b);
}

const punto = (lado) => ({ que: "punto", como: lado ? "suyo" : "mio" });
const IGUAL = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
/** Lo que el juego le pediría a la consola, con su hora (s): la misma ronda de
 * siempre, con sus golpes, sus avisos y el final. */
export function guion(semilla, armados = [IGUAL, IGUAL], hz = 60) {
  const pide = [];
  let t = 0;
  const anota = (...que) => pide.push([t, ...que]);
  const oido = {
    suena: (s, pan) => anota("suena", s, pan),
    golpea: (...a) => anota("golpea", ...a),
    zumba: (...a) => anota("zumba", ...a),
  };
  const zumban = zumbidos(oido);
  const oye = suenan(oido);
  const cada = 1 / hz;
  let cuadro = 0;
  let puestos = [];
  const mira = (r) => {
    t = r.mundo.t;
    puestos = r.lados.map((l, i) => {
      if (l.lanzado && !puestos[i])
        anota("suena", { que: "jalon", como: l.zona });
      return l.lanzado;
    });
    if (t < cuadro) return;
    cuadro += cada;
    zumban(r, () => ({}));
  };
  // `juega` se queda los sucesos; aquí se oyen en su momento.
  const quienes = armados.map((armado) => ({ armado, mano: "experto" }));
  const j = juegan(quienes, {
    semilla,
    mira,
    pasa: (r, s) => {
      t = r.mundo.t;
      oye(r, s);
      if (s.que === "punto") oido.suena(punto(s.lado));
    },
  });
  const r = j.ronda;
  const f = final(r);
  const acaba = r.mundo.t;
  for (let s = 0; s < 4.5; s += cada) {
    t = acaba + s;
    const hora = sigueFinal(r, f, cada, false);
    if (hora === "tumba") oido.suena({ que: "tumba" });
    if (hora === "remate")
      oido.suena({ que: "remate", como: r.gana ? "perdida" : "ronda" });
    zumban(r, (r, i) => suenaEnFinal(r, f, i));
  }
  return { pide, dura: t + 0.3, acaba, motivo: r.motivo };
}

/** En la página: toca una lista de pedidos y devuelve las muestras. */
const EN_PAGINA = `
  import { consola } from "./src/efectos/mezcla.js";
  import { vozDe } from "./src/efectos/tonos.js";
  import { azar } from "./src/base/rng.js";
  const cinta = new Map();
  window.toca = async (pide, dura, hz) => {
    const ctx = new OfflineAudioContext(2, Math.ceil(dura * hz), hz);
    const mesa = consola(ctx, azar(1));
    mesa.volumen(1, 0);
    for (const [t, que, ...a] of pide) {
      if (que === "suena") {
        const v = vozDe(a[0]);
        if (v) mesa.toca(v, a[1] ?? 0, t);
      }
      else if (que === "golpea") mesa.golpea(a[0], a[1], a[2] ?? 0, t);
      else mesa.zumba(...a, t);
    }
    const b = await ctx.startRendering();
    return [0, 1].map((i) => {
      const x = new Int16Array(b.getChannelData(i).map((v) => v * 32767));
      let s = "";
      const u = new Uint8Array(x.buffer);
      for (let j = 0; j < u.length; j += 32768)
        s += String.fromCharCode(...u.subarray(j, j + 32768));
      return btoa(s);
    });
  };`;

/** @returns {Promise<{ toca: (pide: any[], dura: number) => Promise<Float32Array[]>, cierra: () => Promise<void> }>} */
export async function cabina() {
  const { outputFiles } = await esbuild.build({
    stdin: { contents: EN_PAGINA, resolveDir: "." },
    bundle: true,
    format: "iife",
    write: false,
  });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.addScriptTag({ content: outputFiles[0].text });
  return {
    async toca(pide, dura) {
      const canales = await page.evaluate(
        ([p, d, hz]) => window.toca(p, d, hz),
        [pide, dura, HZ],
      );
      return canales.map((c) => {
        const b = Buffer.from(c, "base64");
        return Float32Array.from(
          { length: b.length / 2 },
          (_, i) => b.readInt16LE(i * 2) / 32767,
        );
      });
    },
    cierra: () => browser.close(),
  };
}

/** Un trompo parejo, o como diga `va` a cada hora: `[giro, ladeo]`. */
const raspando = (quienes, punta, va, dura) =>
  Array.from({ length: Math.round(dura / CUADRO) }, (_, i) => {
    const [giro, ladeo] = va(i * CUADRO);
    const anda = { giro, ladeo, corre: 5, piso: true, fuerza: 1 };
    const quien = { de: { ...IGUAL, punta }, anda };
    return [i * CUADRO, "zumba", quienes.map((si) => (si ? quien : null))];
  });
/** Se le acaba el giro y se va ladeando. */
const seAcaba = (t) => [420 * (1 - t / 6) ** 1.4, 0.05 + 0.8 * (t / 6) ** 3];
/** Los sucesos, tal como los pide el juego. */
const PEDIDOS = {
  "jalon-corto": { que: "jalon", como: "corto" },
  "jalon-bueno": { que: "jalon", como: "bueno" },
  "jalon-con-madre": { que: "jalon", como: "madre" },
  "cae-en-la-tierra": { que: "cae" },
  "embestida-avisa-rival": { que: "embestida", como: "avisa", lado: 1 },
  "embestida-avisa-tuya": { que: "embestida", como: "avisa", lado: 0 },
  "embestida-sale": { que: "embestida", como: "sale", lado: 1 },
  "embestida-falla": { que: "embestida", como: "falla", lado: 1 },
  "embestida-rebota": { que: "embestida", como: "rebota", lado: 1 },
  plantarse: { que: "planta" },
  "picada-avisa-rival": { que: "picada", como: "avisa", lado: 1 },
  "picada-avisa-tuya": { que: "picada", como: "avisa", lado: 0 },
  "picada-vuela": { que: "picada", como: "sale", lado: 1 },
  "picada-acierta": { que: "picada", como: "acierta", lado: 1 },
  "picada-falla": { que: "picada", como: "falla", lado: 1 },
  "se-raja": { que: "marca", lado: 0 },
  "se-rompe": { que: "rompe", lado: 0 },
  "el-que-pierde-cae": { que: "tumba" },
  "se-va-al-vacio": { que: "caida", lado: 0 },
  "azota-alla-abajo": { que: "azota" },
  "gana-ronda": { que: "remate", como: "ronda" },
  "pierde-ronda": { que: "remate", como: "perdida" },
  "gana-partida": { que: "remate", como: "partida" },
  "pierde-partida": { que: "remate", como: "adios" },
  "gana-pieza": { que: "premio", como: "ganas" },
  "pierde-pieza": { que: "premio", como: "pierdes" },
  "sale-de-la-bolita": { que: "fuera", lado: 1 },
  "punto-tuyo": punto(0),
  "punto-suyo": punto(1),
};
const GOLPES = [500, 1500, 4000, 12000].flatMap((f) =>
  ["trompo", "punta", "bordo"].map((contra) => [
    `golpe-${contra}-${f}`,
    f,
    contra,
  ]),
);
const junta = ([a, b]) => a.map((v, i) => (v + b[i]) / 2);

async function mideTodo() {
  fs.mkdirSync(SALE, { recursive: true });
  const { toca, cierra } = await cabina();
  const mal = [];
  const pide = (bien, que) => bien || mal.push(que);
  const renglon = (nombre, m, mas = "") =>
    console.log(
      nombre.padEnd(24),
      m.pico.toFixed(2),
      `${m.rms.toFixed(1)} dB`.padStart(9),
      `${Math.round(m.agudo * 100)} %`.padStart(6),
      `${Math.round(m.claro * 100)} %`.padStart(6),
      mas,
    );
  console.log("sonido                   pico       rms   >200   >400 Hz");
  for (const punta of ["clavo", "bola", "chata"])
    for (const [como, va, dura] of [
      ["sano", () => [400, 0.05], 3],
      ["falla", () => [150, 0.75], 3],
      ["se-acaba", seAcaba, 6],
    ]) {
      const c = await toca(raspando([1, 0], punta, va, dura), dura);
      const nombre = `${punta}-${como}`;
      const x = junta(c).subarray(HZ / 2);
      const [nota, baja] = [sobresale(x), desliza(x)];
      guarda(nombre, c);
      renglon(
        nombre,
        mide(x),
        `nota ${nota.toFixed(1)} dB, centro ${baja.toFixed(2)} oct/s`,
      );
      pide(mide(x).agudo > PIDE.agudo, `${nombre} no se oye en un teléfono`);
      pide(nota < PIDE.nota, `${nombre} tiene una nota sostenida`);
    }
  const dos = junta(
    await toca(
      raspando([1, 1], "bola", () => [420, 0.05], 1.5),
      1.5,
    ),
  ).subarray(HZ / 2);
  const fondo = fuerte(dos);
  console.log(
    `los dos raspando: ${fondo.toFixed(1)} dB en la banda de teléfono`,
  );
  const tres = junta(
    await toca(
      raspando([1, 1, 1], "clavo", () => [150, 0.75], 2),
      2,
    ),
  ).subarray(HZ / 2);
  console.log(
    `los tres fallando: pico ${mide(tres).pico.toFixed(2)}, ${fuerte(tres).toFixed(1)} dB`,
  );
  pide(mide(tres).pico < PIDE.pico, "tres raspando saturan");
  const sueltos = [
    ...Object.entries(PEDIDOS).map(([n, s]) => [n, [[0.01, "suena", s, 0]]]),
    ...GOLPES.map(([n, f, contra]) => [n, [[0.01, "golpea", f, contra, 0]]]),
  ];
  for (const [nombre, p] of sueltos) {
    const c = await toca(p, 2.6);
    guarda(nombre, c);
    const x = junta(c);
    const sobre = fuerte(x) - fondo;
    renglon(nombre, mide(x), `${sobre.toFixed(1)} dB sobre el raspado`);
    pide(mide(x).agudo > PIDE.agudo, `${nombre} no se oye en un teléfono`);
    if (nombre.includes("avisa-rival")) {
      pide(sobre > PIDE.aviso, `${nombre} se pierde en el raspado`);
      // De entrada, no al final: es para reaccionar.
      // El limitador tarda 6 ms, y el pedido va a los 10.
      const entra = Math.round(HZ * 0.016);
      const pronto = fuerte(x.subarray(entra, entra + HZ * 0.06)) - fondo;
      console.log(`  en sus primeros 60 ms: ${pronto.toFixed(1)} dB`);
      pide(pronto > PIDE.aviso - 3, `${nombre} tarda en oírse`);
    }
  }
  const PUNTAS = ["clavo", "bola", "chata"];
  const BOLITA = PUNTAS.map((punta) => ({ ...IGUAL, punta }));
  for (const [semilla, armados, nombre] of [
    [3],
    [8],
    [21],
    [5, BOLITA, "bolita-5"],
    [9, BOLITA, "bolita-9"],
  ]) {
    const { pide: g, dura, acaba, motivo } = guion(semilla, armados);
    const c = await toca(g, dura);
    guarda(nombre ?? `ronda-${semilla}`, c);
    const m = c.map((x) => mide(x));
    const pico = Math.max(...m.map((q) => q.pico));
    renglon(
      nombre ?? `ronda-${semilla}`,
      { ...m[0], pico },
      `${acaba.toFixed(1)} s, ${motivo}, ${g.length} pedidos`,
    );
    pide(
      pico < PIDE.pico,
      `${nombre ?? "la ronda"} ${semilla} satura: ${pico}`,
    );
  }
  // Lo peor que puede pasar: todo a la vez.
  const todo = Object.values(PEDIDOS).map((s) => [0.01, "suena", s, 0]);
  const peor = await toca([...todo, [0.01, "golpea", 20000, "punta", 0]], 2);
  const pico = Math.max(...peor.map((x) => mide(x).pico));
  console.log(`todo a la vez: pico ${pico.toFixed(2)}`);
  pide(pico < PIDE.pico, "todo a la vez satura");
  console.log(
    `${SONIDOS.length} recetas. WAV en ${SALE}/. Nadie los ha escuchado.`,
  );
  await cierra();
  for (const q of mal) console.log(`MAL  ${q}`);
  process.exitCode = mal.length ? 1 : 0;
}
if (process.argv[1]?.endsWith("sonido.js")) await mideTodo();
