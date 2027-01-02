// La campaña medida con manos simuladas (ADR 0038): cuánto le gana a cada paso
// quien trae lo que ya ganó, y otras mesas.
//
//   node tools/campana.js          los niveles propuestos (cerca de un minuto)
//   node tools/campana.js todos    cada paso en los tres niveles: unos seis minutos.
//                                  Con PASO=4, solo ese
//   node tools/campana.js rapida   la partida rápida: cada lugar en los tres niveles
//   node tools/campana.js mesas    la Azotea de a tres y la mesa de cuatro
//   node tools/campana.js parejas  Paloma con cada vecino, en la Azotea
//
// Al final, cuánto medir contra lo normal: node tools/campana.js todos 2. Cada
// parte corre en su proceso; usa un cuarto de los núcleos, o los que diga HILOS.
import { fork } from "node:child_process";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { relieveDe } from "../src/fisica/relieve.js";
import { MANAS, conMana } from "../src/partida/manas.js";
import { VIVEN } from "../src/partida/cuadra.js";
import { MANOS } from "../src/partida/manos.js";
import { anota, partidaDe } from "../src/partida/partida.js";
import { CAMPANAS, CUADRA } from "../src/piezas/campanas.js";
import { lado as enMesa } from "./bolita.js";
import { juegan } from "./juega.js";

const SEMILLA = 21e6;
// Semillas que aparta cada partida: con cuatro, más de tantas rondas no hay.
const JUNTAS = 12;
const TANDA = 10;
const MS = 1000;
const SIEMPRE = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const NIVELES = Object.keys(MANOS);
const { pasos } = CAMPANAS[CUADRA];
/** Cuántas partidas por cifra. */
const CUANTAS = { duelo: 40, junta: 24, mesa: 60, pareja: 24 };

/** Lo que trae quien llega a ese paso: lo último que ganó de cada lugar. */
export const loGanado = (paso) =>
  pasos
    .slice(0, paso)
    .reduce(
      (a, { premio: p }) =>
        p.que === "pieza" ? { ...a, [p.lugar]: p.modelo } : a,
      SIEMPRE,
    );

/** Jala como un aprendiz y ya no hace nada (ADR 0047). */
const QUIETO = {
  ...MANOS.aprendiz,
  embiste: "nunca",
  planta: "nunca",
  pica: "nunca",
};
/** Un caso: quiénes se paran. «yo:nivel:paso» es la mano sin maña con lo que ganó;
 * «yo:nivel:paso:cuerpo», con otro cuerpo;
 * lo demás, como en tools/bolita.js: «nivel», «nivel+vecino» o «nivel~escondido». */
function lado(id, n, mano) {
  if (id.startsWith("yo:")) {
    const [, nivel, paso, cuerpo] = id.split(":");
    const armado = loGanado(Number(paso));
    if (cuerpo) armado.cuerpo = cuerpo;
    return { armado, mano: nivel === "quieto" ? QUIETO : MANOS[nivel] };
  }
  const [nivel, cual] = id.split("+");
  return cual
    ? { armado: MANAS[cual].armado, mano: conMana(nivel, MANAS[cual], n, mano) }
    : enMesa(id);
}

/** Una partida completa. Se turnan el puesto y quién abre. */
function una({ ids, donde, mano }, k) {
  const n = ids.length;
  const gira = Math.floor(k / n) % n;
  const de = ids.map((_, p) => (p + gira) % n);
  const lados = de.map((q) => lado(ids[q], n, mano));
  const p = partidaDe(n, k % n);
  let [rondas, dura, tarda] = [0, 0, 0];
  while (p.gana === null) {
    const antes = performance.now();
    const j = juegan(lados, {
      semilla: SEMILLA + k * JUNTAS + rondas,
      abre: p.abre,
      piezas: p.piezas,
      marcador: p.marcador,
      relieve: relieveDe(donde),
    });
    tarda += performance.now() - antes;
    anota(p, j.ronda);
    rondas++;
    dura += j.t;
  }
  return { gana: de[p.gana], puesto: p.gana, rondas, dura, tarda };
}

const media = (l) => l.reduce((s, x) => s + x, 0) / l.length;
const parteDe = (l, q) => l.toSorted((a, b) => a - b)[Math.floor(l.length * q)];
const CASI = 0.95;
function resume({ ids }, todas) {
  const parte = (clave) =>
    ids.map((_, i) => media(todas.map((p) => Number(p[clave] === i))));
  const de = (clave) => todas.map((p) => p[clave]);
  return {
    gana: parte("gana"),
    puesto: parte("puesto"),
    rondas: parteDe(de("rondas"), 1 / 2),
    largas: parteDe(de("rondas"), CASI),
    // Lo que dura una partida (s) y lo que cuesta simular un segundo (ms).
    dura: media(de("dura")),
    cuesta: media(de("tarda")) / media(de("dura")),
  };
}

/** Cada caso, n partidas, en procesos. El resultado no depende de cuántos haya. */
export async function mide(casos) {
  const tandas = casos.flatMap((caso, c) =>
    Array.from({ length: Math.ceil(caso.n / TANDA) }, (_, i) => ({
      c,
      ...caso,
      desde: i * TANDA,
      hasta: Math.min(caso.n, (i + 1) * TANDA),
    })),
  );
  const cuarto = Math.floor(os.availableParallelism() / 4);
  const hilos = Number(process.env.HILOS) || Math.max(1, cuarto);
  const trozos = await Promise.all(
    Array.from(
      { length: hilos },
      (_, h) =>
        new Promise((ok, mal) => {
          const hijo = fork(fileURLToPath(import.meta.url), ["hijo"]);
          hijo.once("message", ok);
          hijo.once("error", mal);
          hijo.once("exit", (codigo) =>
            mal(new Error(`Un proceso acabó sin contestar (${codigo}).`)),
          );
          hijo.send(tandas.filter((_, i) => i % hilos === h));
        }),
    ),
  );
  const todas = trozos.flat();
  return casos.map((caso, c) =>
    resume(
      caso,
      todas.filter((q) => q.c === c),
    ),
  );
}

const pct = (x) => `${(100 * x).toFixed(0)}%`.padStart(6);
/** El error de una cifra así, en puntos. */
const error = (n) => `± ${(100 * Math.sqrt(1 / 4 / n)).toFixed(0)}`;

async function niveles(veces, quienes = ["novato", "aprendiz"], cuales) {
  const solo = Number(process.env.PASO);
  const filas = pasos.flatMap((paso, i) =>
    solo && solo !== i + 1
      ? []
      : (cuales ?? [paso.nivel]).map((nivel) => ({ paso, i, nivel })),
  );
  const casos = filas.flatMap(({ paso, i, nivel }) =>
    quienes.map((q) => ({
      ids: [`yo:${q}:${i}`, ...paso.contra.map((v) => `${nivel}+${v}`)],
      donde: paso.donde,
      // Lo que afina el paso es para su nivel.
      mano: nivel === paso.nivel ? paso.mano : undefined,
      n: veces * (paso.contra.length > 1 ? CUANTAS.junta : CUANTAS.duelo),
    })),
  );
  const cifras = await mide(casos);
  console.log(
    "Partidas que gana la mano sin maña con lo ganado hasta ahí.\n" +
      `Error: ${error(veces * CUANTAS.duelo)} puntos; en las juntas, ${error(veces * CUANTAS.junta)}.\n\n` +
      "paso".padEnd(40) +
      quienes.map((q) => q.padStart(10)).join(""),
  );
  filas.forEach(({ paso, i, nivel }, f) => {
    const de = quienes.map((_, q) => cifras[f * quienes.length + q].gana[0]);
    const quien = `${i + 1} ${paso.contra.join(" y ")}, ${paso.donde}, ${nivel}`;
    console.log(quien.padEnd(40) + de.map((x) => pct(x).padStart(10)).join(""));
  });
}

/** La rápida contra uno: lo que se gana en cada lugar y nivel, en promedio de quienes
 * viven ahí; y en la Azotea, con cada cuerpo. */
async function rapidas(veces) {
  const n = veces * CUANTAS.duelo;
  const quienes = ["novato", "aprendiz"];
  const filas = Object.entries(VIVEN).flatMap(([donde, viven]) =>
    (donde === "azotea" ? ["panzon", "alto", "ancho"] : ["panzon"]).flatMap(
      (cuerpo) => quienes.map((yo) => ({ donde, viven, cuerpo, yo })),
    ),
  );
  const casos = filas.flatMap(({ donde, viven, cuerpo, yo }) =>
    NIVELES.flatMap((nivel) =>
      viven.map((v) => ({
        ids: [`yo:${yo}:0:${cuerpo}`, `${nivel}+${v}`],
        donde,
        n: Math.ceil(n / viven.length),
      })),
    ),
  );
  const cifras = await mide(casos);
  console.log(
    `Partidas que ganas contra uno. Error: ${error(n)} puntos.\n\n` +
      "".padEnd(40) +
      NIVELES.map((q) => q.padStart(10)).join(""),
  );
  let va = 0;
  for (const { donde, viven, cuerpo, yo } of filas) {
    const ganas = NIVELES.map((_, i) =>
      media(viven.map((_, v) => cifras[va + i * viven.length + v].gana[0])),
    );
    va += NIVELES.length * viven.length;
    console.log(
      `${donde}, mano ${yo}, ${cuerpo}`.padEnd(40) +
        ganas.map((x) => pct(x).padStart(10)).join(""),
    );
  }
}

/** Lo que revisa la compuerta: del paso 2 en adelante, cuánto gana quien no hace
 * nada, donde más gana y en promedio, y cuánto más gana el mismo si pelea. */
export async function mideQuieto(n) {
  const van = pasos.map((paso, i) => ({ paso, i })).slice(1);
  const casos = ["quieto", "aprendiz"].flatMap((q) =>
    van.map(({ paso, i }) => ({
      ids: [`yo:${q}:${i}`, ...paso.contra.map((v) => `${paso.nivel}+${v}`)],
      donde: paso.donde,
      mano: paso.mano,
      n,
    })),
  );
  const gana = (await mide(casos)).map((c) => c.gana[0]);
  const [quieto, pelea] = [gana.slice(0, van.length), gana.slice(van.length)];
  return {
    quieto: Math.max(...quieto),
    promedio: media(quieto),
    pelear: media(pelea) - media(quieto),
  };
}

const parejo = (nivel, n) => Array.from({ length: n }, () => nivel);
async function mesas(veces) {
  const n = veces * CUANTAS.mesa;
  const casos = [
    ["patio", 3],
    ["azotea", 3],
    ["patio", 4],
  ].flatMap(([donde, cuantos]) =>
    [
      parejo("experto", cuantos),
      parejo("novato", cuantos),
      ["experto~quieto", ...parejo("experto", cuantos - 1)],
      ["novato", ...parejo("experto", cuantos - 1)],
    ].map((ids) => ({ ids, donde, n })),
  );
  const cifras = await mide(casos);
  console.log(
    `Error: ${error(n)} puntos.\n` +
      "gana el primero · gana cada puesto · rondas (mediana y 95 %) ·\n" +
      "segundos por partida · ms que cuesta simular un segundo\n",
  );
  casos.forEach(({ ids, donde }, i) => {
    const f = cifras[i];
    console.log(
      `${donde}: ${ids.join(" / ")}`.padEnd(54) +
        `${pct(f.gana[0])} · ${f.puesto.map((x) => pct(x)).join("")} · ${f.rondas} ${f.largas} ·` +
        ` ${f.dura.toFixed(0)} · ${f.cuesta.toFixed(1)}`,
    );
  });
}

async function parejas(veces) {
  const casos = Object.keys(MANAS)
    .filter((v) => v !== "paloma")
    .flatMap((v) =>
      NIVELES.map((q) => ({
        ids: [q, `${q}+paloma`, `${q}+${v}`],
        donde: "azotea",
        n: veces * CUANTAS.pareja,
      })),
    );
  const cifras = await mide(casos);
  console.log(`Error: ${error(veces * CUANTAS.pareja)} puntos.`);
  casos.forEach(({ ids }, i) =>
    console.log(
      ids.join(" / ").padEnd(50) + cifras[i].gana.map((x) => pct(x)).join(""),
    ),
  );
}

const [, yo, que, cuanto] = process.argv;
if (que === "hijo" && process.send) {
  process.once("message", (tandas) => {
    const hechas = tandas.flatMap(({ c, desde, hasta, ...caso }) =>
      Array.from({ length: hasta - desde }, (_, i) => ({
        c,
        ...una(caso, desde + i),
      })),
    );
    process.send(hechas, () => process.exit());
  });
} else if (yo?.endsWith("campana.js")) {
  const TABLAS = {
    todos: (v) => niveles(v, NIVELES, NIVELES),
    rapida: rapidas,
    mesas,
    parejas,
  };
  const empieza = performance.now();
  const tabla = TABLAS[que] ?? ((v) => niveles(v));
  await tabla(Number(cuanto ?? que) || 1);
  const s = (performance.now() - empieza) / MS;
  console.log(`\n${s.toFixed(0)} s`);
}
