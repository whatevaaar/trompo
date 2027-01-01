// La bolita (ADR 0035): tres trompos, todos contra todos. Cuánto gana cada puesto
// y cada vecino, cuánto dura, a quién le cargan la mano y si conviene esconderse.
//
//   node tools/bolita.js           la tabla, por lugar. HILOS=4 usa solo cuatro
//   node tools/bolita.js parejas   las del juego, contra una mano sin maña
//   node tools/bolita.js ternas    los siete vecinos de tres en tres, por nivel
//
// Las partidas por cifra van al final: node tools/bolita.js ternas 300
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
import { anota, partidaDe } from "../src/partida/partida.js";
import { PAREJAS } from "../src/partida/parejas.js";
import { distancia, otros, rival } from "../src/partida/rival.js";
import { juegan } from "./juega.js";

const COMUN = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const LADOS = 3;
const SEMILLA = 14e6;
const TANDA = 12;
// Semillas que aparta cada partida: con tres, más de siete rondas no hay.
const JUNTAS = 8;
const CASI = 0.95;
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
export function lado(id) {
  const [, nivel, signo, cual] = /^(\w+)(?:([+~])(\w+))?$/.exec(id);
  const mano = MANOS[nivel];
  if (signo === "+")
    return {
      armado: MANAS[cual].armado,
      mano: conMana(nivel, MANAS[cual], LADOS),
    };
  if (!signo) return { armado: COMUN, mano };
  return {
    armado: COMUN,
    ...ESCONDIDOS[cual],
    mano: { ...mano, ...MANSO, ...ESCONDIDOS[cual].mano },
  };
}

/** Una partida por puntos. Se turnan quién abre la primera y en qué puesto se para
 * cada quien. Todo va por quién es, en el orden del caso. */
function una(ids, k, donde = "patio") {
  const gira = Math.floor(k / LADOS) % LADOS;
  const abre = k % LADOS;
  // Quién está parado en el puesto p.
  const de = ids.map((_, p) => (p + gira) % LADOS);
  const lados = de.map((q) => lado(ids[q]));
  const ataques = [0, 0, 0];
  const p = partidaDe(LADOS, abre);
  const rondas = [];
  while (p.gana === null) {
    const j = juegan(lados, {
      semilla: SEMILLA + k * JUNTAS + rondas.length,
      abre: p.abre,
      piezas: p.piezas,
      marcador: p.marcador,
      relieve: relieveDe(donde),
      pasa(r, s) {
        const ataca = s.que === "embestida" || s.que === "picada";
        if (ataca && s.como === "avisa") ataques[rival(r, s.lado)]++;
      },
    });
    anota(p, j.ronda);
    const { fuera, campeon } = j.ronda;
    rondas.push({
      dura: j.dura,
      // Lo que siguió al salir el primero, si no se acabó ahí todo.
      sigue: fuera.length > 1 ? j.t - fuera[0].t : null,
      salen: fuera.length,
      sacan: fuera.filter((f) => f.saco !== null).length,
      cortada: Number(campeon !== null && fuera.length < LADOS - 1),
    });
  }
  return { gana: de[p.gana], puesto: p.gana, abre, ataques, rondas };
}

const suma = (l) => l.reduce((s, x) => s + x, 0);
const media = (l) => suma(l) / l.length;
const parteDe = (l, q) => l.toSorted((a, b) => a - b)[Math.floor(l.length * q)];
const cada = (f) => Array.from({ length: LADOS }, (_, i) => f(i));
function resume(todas) {
  const parte = (clave) =>
    cada((i) => media(todas.map((p) => Number(p[clave] === i))));
  const rondas = todas.flatMap((p) => p.rondas);
  const largo = todas.map((p) => p.rondas.length);
  const recibe = cada((i) => suma(todas.map((p) => p.ataques[i])));
  return {
    gana: parte("gana"),
    puesto: parte("puesto"),
    abre: media(todas.map((p) => Number(p.puesto === p.abre))),
    ataques: recibe.map((x) => x / (suma(recibe) || 1)),
    saca: suma(rondas.map((r) => r.sacan)) / suma(rondas.map((r) => r.salen)),
    rondas: parteDe(largo, 1 / 2),
    // En cuántas rondas caben 95 de cada 100 partidas.
    largas: parteDe(largo, CASI),
    cortada: media(todas.map((p) => suma(p.rondas.map((r) => r.cortada)))),
    dura: parteDe(
      rondas.map((r) => r.dura),
      1 / 2,
    ),
    sigue: parteDe(
      rondas.flatMap((r) => (r.sigue === null ? [] : [r.sigue])),
      1 / 2,
    ),
    eternas: media(rondas.map((r) => Number(r.dura > ETERNA))),
  };
}

/** Cada terna, n partidas, en hilos. El resultado no depende de cuántos haya: cada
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
const parejo = (nivel) => [nivel, nivel, nivel];
const MAESTRO = ["experto", "novato", "novato"];
const APRENDE = ["novato", "experto", "experto"];
const esconde = (como, nivel = "experto") => [`${nivel}~${como}`, nivel, nivel];
/** Las del juego en todos los niveles: la mano sin maña contra cada pareja. */
const delJuego = (n) =>
  Object.entries(PAREJAS).flatMap(([donde, parejas]) =>
    parejas.flatMap((par) =>
      NIVELES.map((q) => [[q, ...par.map((id) => `${q}+${id}`)], n, donde]),
    ),
  );

/** Lo que revisa la compuerta. Cada pareja por separado no cabe aquí: va en la
 * tabla, y aquí lo que gana la mano sin maña por nivel y cada vecino en promedio
 * de las suyas (ADR 0035). */
export async function mideBolita(n) {
  const casos = {
    experto: [parejo("experto"), n.parejo],
    aprendiz: [parejo("aprendiz"), n.abre],
    novato: [parejo("novato"), n.abre],
    quieto: [esconde("quieto"), n.filo],
    corre: [esconde("corre"), n.manos],
    aprende: [APRENDE, n.manos],
    maestro: [MAESTRO, n.maestro],
  };
  const parejas = delJuego(n.pareja);
  const filas = await ternas([...Object.values(casos), ...parejas]);
  const f = Object.fromEntries(Object.keys(casos).map((k, i) => [k, filas[i]]));
  const suyas = filas.slice(Object.keys(casos).length);
  /** Lo que gana en promedio, de las parejas donde está. */
  const promedio = (quien) =>
    media(
      parejas.flatMap(([ids], i) => {
        const q = ids.findIndex(quien);
        return q < 0 ? [] : [suyas[i].gana[q]];
      }),
    );
  const sueltas = NIVELES.map((q) => promedio((id) => id === q));
  const vecinos = [...new Set(Object.values(PAREJAS).flat(2))].map((cual) =>
    promedio((id) => id.endsWith(`+${cual}`)),
  );
  const { puesto, ataques, saca, rondas, largas, dura, sigue, eternas } =
    f.experto;
  return {
    "puesto-menos": Math.min(...puesto),
    "puesto-mas": Math.max(...puesto),
    "abre-experto": f.experto.abre,
    "abre-aprendiz": f.aprendiz.abre,
    "abre-novato": f.novato.abre,
    quieto: f.quieto.gana[0],
    corre: f.corre.gana[0],
    novato: f.aprende.gana[0],
    maestro: f.maestro.gana[0],
    saca,
    rondas,
    largas,
    "rondas-novato": f.novato.rondas,
    "largas-novato": f.novato.largas,
    dura,
    sigue,
    eternas,
    "ataques-menos": Math.min(...ataques),
    "ataques-mas": Math.max(...ataques),
    "pareja-menos": Math.min(...sueltas),
    "pareja-mas": Math.max(...sueltas),
    "pareja-vecino": Math.max(...vecinos),
  };
}

const pct = (l) =>
  l.map((x) => `${(100 * x).toFixed(1)}%`.padStart(7)).join("");
const ANCHO = { terna: 42, caso: 50 };
async function tablaTernas(n) {
  for (const nivel of NIVELES) {
    const suyas = await ternas(
      TERNAS.map((t) => [t.map((id) => `${nivel}+${id}`), n]),
    );
    console.log(nivel);
    TERNAS.forEach((t, i) =>
      console.log(
        `  ${t.join(" / ")}`.padEnd(ANCHO.terna) + pct(suyas[i].gana),
      ),
    );
  }
}
async function tablaParejas(n) {
  const casos = delJuego(n);
  const filas = await ternas(casos);
  console.log("la mano sin maña y cada vecino · rondas por partida");
  casos.forEach(([ids, , donde], i) => {
    const { gana, rondas, largas } = filas[i];
    console.log(
      `${donde}: ${ids.join(" / ")}`.padEnd(ANCHO.caso) +
        `${pct(gana)} ·  ${rondas} ${largas}`,
    );
  });
}
async function tablaManos(n) {
  const casos = ["patio", "carpinteria", "azotea"].flatMap((donde) =>
    [
      ...NIVELES.map(parejo),
      MAESTRO,
      APRENDE,
      ...Object.keys(ESCONDIDOS).map((como) => esconde(como)),
      esconde("quieto", "aprendiz"),
      esconde("corre", "aprendiz"),
    ].map((ids) => [ids, n, donde]),
  );
  const filas = await ternas(casos);
  console.log(
    "gana cada quien · cada puesto · quien abre la primera · salidas con dueño ·\n" +
      "rondas por partida (mediana y 95 %) · dura y sigue (s) · eternas · a media ronda",
  );
  casos.forEach(([ids, , donde], i) => {
    const f = filas[i];
    const partes = [f.gana, f.puesto, [f.abre], [f.saca]].map(pct).join(" ·");
    const cifras = [f.dura, f.sigue].map((x) => x.toFixed(1)).join("  ");
    console.log(
      `${donde}: ${ids.join(" / ")}`.padEnd(ANCHO.caso) +
        `${partes} ·  ${f.rondas} ${f.largas} ·  ${cifras} ·` +
        pct([f.eternas, f.cortada]),
    );
  });
}
const PARTIDAS = 300;
if (!isMainThread)
  parentPort.postMessage(
    workerData.flatMap(({ c, ids, donde, desde, hasta }) =>
      Array.from({ length: hasta - desde }, (_, i) => ({
        c,
        ...una(ids, desde + i, donde),
      })),
    ),
  );
else if (process.argv[1]?.endsWith("bolita.js")) {
  const TABLAS = { ternas: tablaTernas, parejas: tablaParejas };
  const tabla = TABLAS[process.argv[2]] ?? tablaManos;
  await tabla(Number(process.argv[3]) || PARTIDAS);
}
