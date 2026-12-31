// Mide el sonido sin oírlo (ADR 0023): lo renderiza en Chromium con
// OfflineAudioContext, guarda los WAV en artifacts/sonido/ y revisa que no
// sature, que se oiga en una bocina chica y que los avisos sobresalgan.
//   npm run sonido
import fs from "node:fs";
import * as esbuild from "esbuild";
import { chromium } from "playwright";
import { SONIDOS } from "../src/efectos/recetas.js";
import { final, sigueFinal, zumbaEnFinal } from "../src/partida/final.js";
import { suenan, zumbidos } from "../src/sucesos.js";
import { juega } from "./juega.js";

const HZ = 44100;
const SALE = "artifacts/sonido";
// Lo que se le pide (dBFS y proporciones).
export const PIDE = {
  // Lo más fuerte que puede sonar todo junto.
  pico: 0.95,
  // Parte de la energía por encima de 200 Hz.
  agudo: 0.6,
  // Cuánto más fuerte que los dos zumbidos juntos va un aviso del rival, en la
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
/** La nota, por autocorrelación (Hz). */
export function tono(x, hz = HZ, [grave, agudo] = [30, 400]) {
  const n = Math.min(x.length >> 1, hz >> 2);
  let [mejor, en] = [-1, 0];
  const puntos = [];
  for (let d = Math.floor(hz / agudo); d < hz / grave; d++) {
    let [s, p, q] = [0, 0, 0];
    for (let i = 0; i < n; i += 2) {
      s += x[i] * x[i + d];
      p += x[i] ** 2;
      q += x[i + d] ** 2;
    }
    const c = s / Math.sqrt(p * q || 1);
    puntos.push([d, c]);
    if (c > mejor) [mejor, en] = [c, d];
  }
  // El primer pico casi tan bueno como el mejor: si no, sale una octava abajo.
  const i = puntos.findIndex(
    ([, c], i) =>
      c > mejor * 0.93 &&
      c >= (puntos[i - 1]?.[1] ?? 1) &&
      c >= (puntos[i + 1]?.[1] ?? 1),
  );
  return hz / (puntos[i]?.[0] ?? en);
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

/** Lo que el juego le pediría a la consola, con su hora (s): la misma ronda de
 * siempre, con sus golpes, sus avisos y el final. */
export function guion(semilla, manos = ["experto", "experto"]) {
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
  const armado = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
  let cuadro = 0;
  let puestos = [false, false];
  const mira = (r) => {
    t = r.mundo.t;
    puestos = r.lados.map((l, i) => {
      if (l.lanzado && !puestos[i])
        anota("suena", { que: "jalon", como: l.zona });
      return l.lanzado;
    });
    if (t < cuadro) return;
    cuadro += CUADRO;
    zumban(r, () => 1);
  };
  // `juega` se queda los sucesos; aquí se oyen en su momento.
  const j = juega(
    { armado, mano: manos[0] },
    { armado, mano: manos[1] },
    {
      semilla,
      mira,
      pasa: (r, s) => {
        t = r.mundo.t;
        oye(r, s);
      },
    },
  );
  const r = j.ronda;
  const f = final(r);
  const acaba = r.mundo.t;
  for (let s = 0; s < 4.5; s += CUADRO) {
    t = acaba + s;
    const hora = sigueFinal(r, f, CUADRO, false);
    if (hora === "tumba") oido.suena({ que: "tumba" });
    if (hora === "remate")
      oido.suena({ que: "remate", como: r.gana ? "perdida" : "ronda" });
    zumban(r, (r, i) => zumbaEnFinal(r, f, i));
  }
  return { pide, dura: t + 0.3, acaba, motivo: r.motivo };
}

/** En la página: toca una lista de pedidos y devuelve las muestras. */
const EN_PAGINA = `
  import { consola } from "./src/efectos/mezcla.js";
  import { nota, vozDe } from "./src/efectos/tonos.js";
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
      else {
        const [lado, g, pan, k = 1] = a;
        const n = g && nota(g, lado);
        mesa.zumba(lado, n && { ...n, fuerza: n.fuerza * k }, pan ?? 0, t);
      }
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

const anda = (giro, ladeo = 0.04) => ({ giro, ladeo, cabeceo: 0, planta: 0 });
/** Un trompo zumbando parejo, o como diga `g` a cada hora. */
const zumbando = (lado, g, dura) =>
  Array.from({ length: Math.round(dura / CUADRO) }, (_, i) => [
    i * CUADRO,
    "zumba",
    lado,
    g(i * CUADRO),
    0,
  ]);
const bamboleo = (t) => ({
  ...anda(140, 0.55),
  cabeceo: Math.sin(2 * Math.PI * 1.4 * t),
});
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
  "gana-ronda": { que: "remate", como: "ronda" },
  "pierde-ronda": { que: "remate", como: "perdida" },
  "gana-partida": { que: "remate", como: "partida" },
  "pierde-partida": { que: "remate", como: "adios" },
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
  const zumbidos = {};
  const casos = [600, 400, 250, 120, 60];
  for (const lado of [0, 1])
    for (const giro of casos) {
      const c = await toca(
        zumbando(lado, () => anda(giro), 1.5),
        1.5,
      );
      const x = junta(c).subarray(HZ / 2);
      const m = mide(x);
      zumbidos[`${lado}-${giro}`] = { ...m, tono: tono(x) };
      const quien = lado ? "suyo" : "tuyo";
      guarda(`zumbido-${quien}-${giro}`, c);
      renglon(`zumbido-${quien}-${giro}`, m, `${tono(x).toFixed(0)} Hz`);
      pide(
        m.agudo > PIDE.agudo,
        `el zumbido ${quien} a ${giro} no se oye en un teléfono`,
      );
    }
  for (const lado of [0, 1]) {
    const t = casos.map((g) => zumbidos[`${lado}-${g}`].tono);
    pide(
      t.every((v, i) => !i || v < t[i - 1]),
      `el tono no baja con el giro: ${t}`,
    );
  }
  const chueco = await toca(zumbando(0, bamboleo, 3), 3);
  guarda("zumbido-bambolea", chueco);
  renglon("zumbido-bambolea", mide(junta(chueco)));
  const muere = await toca(
    zumbando(
      0,
      (t) => anda(420 * (1 - t / 6) ** 1.4, 0.05 + 0.6 * (t / 6) ** 3),
      6,
    ),
    6.4,
  );
  guarda("zumbido-se-acaba", muere);
  renglon("zumbido-se-acaba", mide(junta(muere)));

  const dos = junta(
    await toca(
      [
        ...zumbando(0, () => anda(420), 1.5),
        ...zumbando(1, () => anda(420), 1.5),
      ].sort((a, b) => a[0] - b[0]),
      1.5,
    ),
  ).subarray(HZ / 2);
  const fondo = fuerte(dos);
  console.log(
    `los dos zumbidos juntos: ${fondo.toFixed(1)} dB en la banda de teléfono`,
  );
  const sueltos = [
    ...Object.entries(PEDIDOS).map(([n, s]) => [n, [[0.01, "suena", s, 0]]]),
    ...GOLPES.map(([n, f, contra]) => [n, [[0.01, "golpea", f, contra, 0]]]),
  ];
  for (const [nombre, p] of sueltos) {
    const c = await toca(p, 2.6);
    guarda(nombre, c);
    const x = junta(c);
    const sobre = fuerte(x) - fondo;
    renglon(nombre, mide(x), `${sobre.toFixed(1)} dB sobre el zumbido`);
    pide(mide(x).agudo > PIDE.agudo, `${nombre} no se oye en un teléfono`);
    if (nombre.includes("avisa-rival")) {
      pide(sobre > PIDE.aviso, `${nombre} se pierde en el zumbido`);
      // De entrada, no al final: es para reaccionar.
      // El limitador tarda 6 ms, y el pedido va a los 10.
      const entra = Math.round(HZ * 0.016);
      const pronto = fuerte(x.subarray(entra, entra + HZ * 0.06)) - fondo;
      console.log(`  en sus primeros 60 ms: ${pronto.toFixed(1)} dB`);
      pide(pronto > PIDE.aviso - 3, `${nombre} tarda en oírse`);
    }
  }
  for (const semilla of [3, 8, 21]) {
    const { pide: g, dura, acaba, motivo } = guion(semilla);
    const c = await toca(g, dura);
    guarda(`ronda-${semilla}`, c);
    const m = c.map((x) => mide(x));
    const pico = Math.max(...m.map((q) => q.pico));
    renglon(
      `ronda-${semilla}`,
      { ...m[0], pico },
      `${acaba.toFixed(1)} s, ${motivo}, ${g.length} pedidos`,
    );
    pide(pico < PIDE.pico, `la ronda ${semilla} satura: ${pico}`);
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
await mideTodo();
