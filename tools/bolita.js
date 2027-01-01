// La bolita (ADR 0035): tres trompos, todos contra todos. Cuánto gana cada puesto
// y cada vecino, cuánto dura, a quién le cargan la mano y si conviene esconderse.
//
//   node tools/bolita.js           la tabla, por lugar. HILOS=4 usa solo cuatro
//   node tools/bolita.js ternas    los siete vecinos de tres en tres, por nivel
//
// Las rondas por cifra van al final: node tools/bolita.js ternas 300
import os from "node:os";
import {
  isMainThread,
  parentPort,
  Worker,
  workerData,
} from "node:worker_threads";
import { relieveDe } from "../src/fisica/relieve.js";
import { embiste } from "../src/partida/embestida.js";
import { MANAS, conMana } from "../src/partida/manas.js";
import { MANOS, piensa, tiroDe } from "../src/partida/manos.js";
import { distancia, otros, rival } from "../src/partida/rival.js";
import { juegan } from "./juega.js";

const COMUN = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const LADOS = 3;
const SEMILLA = 14e6;
const TANDA = 30;
// Más que esto (s) ya es una ronda eterna.
const ETERNA = 40;

// Quien se esconde: cae lejos de los demás, se planta y se quita como la mano
// experta, y nunca ataca.
const LEJOS = { orilla: 17, cerca: 10, seguido: 0.15, potencia: 0.3 };
const MANSO = { reflejo: 0, malicia: 0, pica: "nunca" };
/** Hacia dónde no hay nadie, visto desde el centro. */
function libre(r, i) {
  const hay = otros(r, i).filter((j) => r.lados[j].lanzado);
  const [x, z] = ["x", "z"].map((k) =>
    hay.reduce((s, j) => s - r.lados[j].trompo.pos[k], 0),
  );
  const d = Math.hypot(x, z);
  return d ? { x: x / d, z: z / d } : { x: 1, z: 0 };
}
const ESCONDIDOS = {
  // Se queda donde cayó.
  quieto: {
    tiro(r, i, m, rand) {
      const { x, z } = libre(r, i);
      const q = LEJOS.orilla;
      return { ...tiroDe(r, i, m, rand), x: q * x, z: q * z };
    },
  },
  // Además se avienta para el otro lado de quien se le acerca.
  corre: {
    piensa(r, i, m, rand) {
      piensa(r, i, m, rand);
      const l = r.lados[i];
      const j = rival(r, i);
      if (distancia(r, i, j) > LEJOS.cerca || rand() > LEJOS.seguido) return;
      const [a, b] = [l.trompo.pos, r.lados[j].trompo.pos];
      embiste(r, i, { x: a.x - b.x, z: a.z - b.z }, LEJOS.potencia);
    },
  },
};
ESCONDIDOS.corre.tiro = ESCONDIDOS.quieto.tiro;
// Ni se planta ni se quita: para saber cuánto de lo suyo es defenderse.
ESCONDIDOS.distraido = { tiro: ESCONDIDOS.quieto.tiro, mano: { ojo: 0 } };

/** Un lado por su nombre: «nivel», «nivel+vecino» o «nivel~escondido». */
function lado(id) {
  const [, nivel, signo, cual] = /^(\w+)(?:([+~])(\w+))?$/.exec(id);
  const mano = MANOS[nivel];
  if (signo === "+")
    return { armado: MANAS[cual].armado, mano: conMana(nivel, MANAS[cual]) };
  if (!signo) return { armado: COMUN, mano };
  return {
    armado: COMUN,
    ...ESCONDIDOS[cual],
    mano: { ...mano, ...MANSO, ...ESCONDIDOS[cual].mano },
  };
}

/** Una ronda. Se turnan quién abre y en qué puesto se para cada quien. Todo va
 * por quién es, en el orden del caso. */
function una(ids, k, donde = "patio") {
  const gira = Math.floor(k / LADOS) % LADOS;
  const abre = k % LADOS;
  // Quién está parado en el puesto p.
  const de = ids.map((_, p) => (p + gira) % LADOS);
  const ataques = [0, 0, 0];
  const j = juegan(
    de.map((q) => lado(ids[q])),
    {
      semilla: SEMILLA + k,
      abre,
      relieve: relieveDe(donde),
      pasa(r, s) {
        const ataca = s.que === "embestida" || s.que === "picada";
        if (ataca && s.como === "avisa") ataques[rival(r, s.lado)]++;
      },
    },
  );
  const [primero] = j.ronda.fuera;
  return {
    gana: de[j.gana],
    puesto: j.gana,
    // En qué turno lanzó quien ganó: 0, el que abrió.
    turno: (j.gana - abre + LADOS) % LADOS,
    ataques,
    abre,
    dura: j.dura,
    sigue: j.t - primero.t,
  };
}

const media = (l) => l.reduce((s, x) => s + x, 0) / l.length;
const mediana = (l) => l.toSorted((a, b) => a - b)[Math.floor(l.length / 2)];
const cada = (f) => Array.from({ length: LADOS }, (_, i) => f(i));
function resume(rondas) {
  const parte = (clave) =>
    cada((i) => media(rondas.map((r) => Number(r[clave] === i))));
  const recibe = (de) => {
    const suma = cada((i) =>
      rondas.reduce((s, r) => s + r.ataques[de(r, i)], 0),
    );
    const total = suma.reduce((s, x) => s + x, 0) || 1;
    return suma.map((x) => x / total);
  };
  return {
    gana: parte("gana"),
    puesto: parte("puesto"),
    turno: parte("turno"),
    ataquesPuesto: recibe((_, i) => i),
    ataquesTurno: recibe((r, i) => (r.abre + i) % LADOS),
    ataques: media(rondas.map((r) => r.ataques.reduce((s, x) => s + x, 0))),
    dura: mediana(rondas.map((r) => r.dura)),
    sigue: mediana(rondas.map((r) => r.sigue)),
    eternas: media(rondas.map((r) => Number(r.dura > ETERNA))),
  };
}

/** Cada terna, n rondas, en hilos. El resultado no depende de cuántos haya: cada
 * ronda tiene su semilla. @param {[string[], number, string?][]} casos */
export async function ternas(casos) {
  const tandas = casos.flatMap(([ids, n, donde], c) =>
    Array.from({ length: Math.ceil(n / TANDA) }, (_, i) => ({
      c,
      ids,
      donde,
      desde: i * TANDA,
      hasta: Math.min(n, (i + 1) * TANDA),
    })),
  );
  const hilos = Number(process.env.HILOS) || os.availableParallelism();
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
  const todas = trozos.flat();
  return casos.map((_, c) => resume(todas.filter((q) => q.c === c)));
}

/** Las 35 ternas de vecinos. */
export const TERNAS = Object.keys(MANAS).flatMap((a, i, l) =>
  l.slice(i + 1).flatMap((b, j) => l.slice(i + j + 2).map((c) => [a, b, c])),
);

const NIVELES = Object.keys(MANOS);
const PAREJO = ["experto", "experto", "experto"];
const MAESTRO = ["experto", "novato", "novato"];
const APRENDE = ["novato", "experto", "experto"];
const esconde = (como, nivel = "experto") => [`${nivel}~${como}`, nivel, nivel];
/** Lo que revisa la compuerta, en el Patio. Dos metas no se cumplen y no están
 * aquí, solo en la tabla: el novato contra dos expertos y quien se queda quieto
 * (ADR 0035). Un vecino se mide en sus 15 ternas. */
export async function mideBolita(n) {
  const casos = [
    [PAREJO, n.parejo],
    [MAESTRO, n.manos],
    [esconde("corre"), n.manos],
    ...TERNAS.map((t) => [t.map((id) => `experto+${id}`), n.terna]),
  ];
  const [parejo, maestro, corre, ...suyas] = await ternas(casos);
  const vecinos = Object.keys(MANAS).map((id) =>
    media(
      TERNAS.flatMap((t, i) =>
        t.includes(id) ? [suyas[i].gana[t.indexOf(id)]] : [],
      ),
    ),
  );
  const ataques = [...parejo.ataquesPuesto, ...parejo.ataquesTurno];
  return {
    "puesto-menos": Math.min(...parejo.puesto),
    "puesto-mas": Math.max(...parejo.puesto),
    abrir: parejo.turno[0],
    maestro: maestro.gana[0],
    dura: parejo.dura,
    eternas: Math.max(parejo.eternas, maestro.eternas),
    sigue: parejo.sigue,
    "ataques-menos": Math.min(...ataques),
    "ataques-mas": Math.max(...ataques),
    corre: corre.gana[0],
    vecino: Math.max(...vecinos),
  };
}

const pct = (l) =>
  l.map((x) => `${(100 * x).toFixed(1)}%`.padStart(7)).join("");
const ANCHO = 42;
async function main(que, n) {
  if (que === "ternas")
    for (const nivel of NIVELES) {
      const suyas = await ternas(
        TERNAS.map((t) => [t.map((id) => `${nivel}+${id}`), n]),
      );
      console.log(nivel);
      TERNAS.forEach((t, i) =>
        console.log(`  ${t.join(" / ")}`.padEnd(ANCHO) + pct(suyas[i].gana)),
      );
    }
  if (que) return;
  const casos = ["patio", "carpinteria", "azotea"].flatMap((donde) =>
    [
      ...NIVELES.map((q) => [q, q, q]),
      MAESTRO,
      APRENDE,
      ...Object.keys(ESCONDIDOS).map((como) => esconde(como)),
      esconde("quieto", "aprendiz"),
      esconde("corre", "aprendiz"),
    ].map((ids) => [ids, n, donde]),
  );
  const filas = await ternas(casos);
  console.log(
    "gana cada quien · por puesto · por turno al lanzar · ataques por puesto · " +
      "por turno\n  ataques por ronda, lo que dura y lo que sigue al salir el primero (s), eternas",
  );
  casos.forEach(([ids, , donde], i) => {
    const f = filas[i];
    const partes = [f.gana, f.puesto, f.turno, f.ataquesPuesto, f.ataquesTurno];
    const cifras = [f.ataques, f.dura, f.sigue].map((x) => x.toFixed(1));
    console.log(
      `${donde}: ${ids.join(" / ")}\n  ${partes.map(pct).join(" ·")}\n` +
        `  ${cifras.join("  ")} ${pct([f.eternas])}`,
    );
  });
}
const RONDAS = 900;
if (!isMainThread)
  parentPort.postMessage(
    workerData.flatMap(({ c, ids, donde, desde, hasta }) =>
      Array.from({ length: hasta - desde }, (_, i) => ({
        c,
        ...una(ids, desde + i, donde),
      })),
    ),
  );
else if (process.argv[1]?.endsWith("bolita.js"))
  await main(process.argv[2], Number(process.argv[3]) || RONDAS);
