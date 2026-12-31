// El barranco (ADR 0026): cuántas rondas acaban en caída, por qué y a quién le
// toca, por nivel y zona de jalón; y qué tanto manda la posición al embestir.
//
//   node tools/barranco.js   la tabla completa
import os from "node:os";
import {
  isMainThread,
  parentPort,
  Worker,
  workerData,
} from "node:worker_threads";
import { azar, rango } from "../src/base/rng.js";
import { vec } from "../src/base/vec.js";
import { BARRANCO, alturaPiso } from "../src/fisica/relieve.js";
import { embiste } from "../src/partida/embestida.js";
import { giroNominal } from "../src/partida/lanzar.js";
import { MANOS } from "../src/partida/manos.js";
import { avanza, ronda } from "../src/partida/ronda.js";
import { juega } from "./juega.js";

const COMUN = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
export const NIVELES = ["novato", "aprendiz", "experto"];
/** Cómo jala: como suele, o siempre en la misma zona. */
export const ZONAS = {
  suya: {},
  corto: { jalon: [0.2, 0.05], madre: 0 },
  bueno: { jalon: [0.55, 0.05], madre: 0 },
  madre: { jalon: [0.86, 0.03], madre: 1 },
};
const SEMILLA = { ronda: 8e6, sitio: 9e6 };
// Una caída se le apunta a la última embestida si pasó a menos de esto (s).
const CAUSA = 1.6;
const TANDA = 50;

/** Una ronda → cómo acabó y por qué. */
function una(nivel, zona, k) {
  const lado = { armado: COMUN, mano: { ...MANOS[nivel], ...ZONAS[zona] } };
  const usos = [];
  const j = juega(lado, lado, {
    semilla: SEMILLA.ronda + k,
    abre: k % 2,
    relieve: BARRANCO,
    pasa(r, s) {
      if (s.que !== "embestida" && s.que !== "picada") return;
      if (s.como === "sale") usos.push({ t: r.mundo.t, ...s });
    },
  });
  const cae = j.motivo === "caida";
  const antes = usos.filter((u) => u.que === "embestida").at(-1);
  const fue = cae && antes && j.t - antes.t < CAUSA ? antes.lado : null;
  return {
    cae: Number(cae),
    sola: Number(cae && !usos.length),
    ataca: Number(fue === 1 - j.gana),
    recibe: Number(fue === j.gana),
    abre: Number(j.gana === k % 2),
    dura: j.dura,
  };
}

const media = (l) => l.reduce((s, x) => s + x, 0) / l.length;
/** Rondas de ese nivel con esa zona, en hilos. El resultado no depende de
 * cuántos haya: cada ronda tiene su semilla. */
export async function rondas(casos, n) {
  const tandas = casos.flatMap(([nivel, zona], c) =>
    Array.from({ length: Math.ceil(n / TANDA) }, (_, i) => ({
      c,
      nivel,
      zona,
      desde: i * TANDA,
      hasta: Math.min(n, (i + 1) * TANDA),
    })),
  );
  const hilos = Math.max(1, os.availableParallelism());
  const trozos = await Promise.all(
    Array.from(
      { length: hilos },
      (_, h) =>
        new Promise((ok, mal) => {
          const w = new Worker(new URL(import.meta.url), {
            workerData: tandas.filter((_, i) => i % hilos === h),
          });
          w.once("message", ok);
          w.once("error", mal);
        }),
    ),
  );
  return casos.map((_, c) => {
    const suyas = trozos.flat().filter((q) => q.c === c);
    const de = (k) => media(suyas.map((q) => q[k]));
    const dura = suyas.map((q) => q.dura).sort((a, b) => a - b);
    return {
      cae: de("cae"),
      sola: de("sola"),
      ataca: de("ataca"),
      recibe: de("recibe"),
      abre: de("abre"),
      dura: dura[Math.floor(dura.length / 2)],
    };
  });
}

// Dónde están los dos sobre una línea (cm, del centro); el rumbo va hacia +x. El
// rival no contesta. `lejos`: qué tan a un lado queda, para fallar.
const R = BARRANCO.filo.radio;
export const SITIOS = {
  orillado: { que: "el rival junto a la orilla", yo: R - 14, el: R - 4 },
  medio: { que: "el rival a medio camino", yo: R - 19, el: R - 9 },
  centro: { que: "los dos al centro", yo: -5, el: 5 },
  volteado: { que: "tú en la orilla, él adentro", yo: 4 - R, el: 14 - R },
  fallaLejos: {
    que: "fallar desde el otro lado",
    yo: 10 - R,
    el: 0,
    lejos: 12,
  },
  fallaCentro: { que: "fallar desde el centro", yo: 0, el: 0, lejos: 12 },
  fallaOrilla: { que: "fallar junto a la orilla", yo: R - 8, el: 0, lejos: 12 },
};
const VAN = [0, 12];
const QUEDA = [0.6, 1];
const YERRA = [-0.22, 0.22];
const MIRA = 2;
/** Una embestida con todo desde ahí → qué parte de las veces se cae cada quien. */
export function embestida(sitio, n) {
  const cae = [0, 0];
  for (let k = 0; k < n; k++) {
    const rand = azar(SEMILLA.sitio + k);
    const r = ronda(COMUN, COMUN, undefined, BARRANCO);
    r.lados.forEach((l, i) => {
      const { trompo: t } = l;
      const [x, z] = i ? [sitio.el, sitio.lejos ?? 0] : [sitio.yo, 0];
      const [a, v] = [rand() * 2 * Math.PI, rango(rand, VAN)];
      t.pos = vec(x, alturaPiso(x, z, BARRANCO) + t.forma.cm, z);
      t.vel = vec(v * Math.cos(a), 0, v * Math.sin(a));
      t.L = vec(0, giroNominal(t) * rango(rand, QUEDA) * t.forma.giro, 0);
      t.dentro = l.lanzado = true;
    });
    const a = rango(rand, YERRA);
    embiste(r, 0, { x: Math.cos(a), z: Math.sin(a) }, 1);
    while (r.gana === null && r.mundo.t < MIRA) avanza(r);
    if (r.motivo === "caida") cae[1 - r.gana] += 1 / n;
  }
  return { yo: cae[0], el: cae[1] };
}

const TABLA = { rondas: 1500, sitios: 500 };
async function main() {
  const pct = (x) => `${(100 * x).toFixed(1)}%`.padStart(7);
  const casos = NIVELES.flatMap((n) => Object.keys(ZONAS).map((z) => [n, z]));
  const filas = await rondas(casos, TABLA.rondas);
  console.log("nivel     jalón      cae   sola  ataca recibe   abre  dura (s)");
  casos.forEach(([n, z], i) => {
    const f = filas[i];
    const partes = [f.cae, f.sola, f.ataca, f.recibe, f.abre].map(pct);
    console.log(
      `${n.padEnd(9)} ${z.padEnd(6)}${partes.join("")}  ${f.dura.toFixed(1)}`,
    );
  });
  for (const s of Object.values(SITIOS)) {
    const { yo, el } = embestida(s, TABLA.sitios);
    console.log(
      `${s.que.padEnd(30)} cae él ${pct(el)}, cae quien embiste ${pct(yo)}`,
    );
  }
}
if (!isMainThread) {
  parentPort.postMessage(
    workerData.flatMap(({ c, nivel, zona, desde, hasta }) =>
      Array.from({ length: hasta - desde }, (_, i) => ({
        c,
        ...una(nivel, zona, desde + i),
      })),
    ),
  );
} else if (process.argv[1]?.endsWith("barranco.js")) await main();
