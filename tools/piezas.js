// Que cada pieza se sienta distinta (ADR 0037): se cambia una sola sobre el trompo
// común, con las mismas semillas, y se ve si quien juega lo nota.
//
//   node tools/piezas.js                la pelea: rondas completas
//   node tools/piezas.js jugadas        una jugada suelta, sin contestar
//   node tools/piezas.js datos          las cifras de src/piezas/caracter.js
//   ... --de punta                        solo ese lugar
//   ... --n 300                           otra cantidad por pieza
//   ... --con archivo.json                con otros valores, para tantear:
//       { "PUNTAS": { "clavo": { "masa": 4 } }, "EMBESTIDA": { "cuesta": 0.1 } }
//   ... --json archivo.json               guarda las cifras. HILOS=4 usa cuatro
import fs from "node:fs";
import os from "node:os";
import v8 from "node:v8";
import {
  isMainThread,
  parentPort,
  Worker,
  workerData,
} from "node:worker_threads";
import { AGUANTE } from "../src/partida/dano.js";
import { EMBESTIDA } from "../src/partida/embestida.js";
import { PICADA } from "../src/partida/picada.js";
import { PLANTARSE } from "../src/partida/plantarse.js";
import { CABEZAS, CUERPOS, LUGARES, PUNTAS } from "../src/piezas/catalogo.js";
import { MEDIDAS } from "../src/piezas/caracter.js";
import { COMUN, SITUACIONES } from "./jugadas.js";

const DE = { punta: PUNTAS, cuerpo: CUERPOS, cabeza: CABEZAS };
const TABLAS = {
  PUNTAS,
  CUERPOS,
  CABEZAS,
  EMBESTIDA,
  PICADA,
  PLANTARSE,
  AGUANTE,
};
// Cuántas por pieza, y de cuántas en cuántas se reparten.
const N = { ronda: 1400, jugada: 300, solo: 150 };
const TANDA = 25;
/** Las rondas que juega alguien en tres partidas (ADR 0007). Con ésas se compara. */
export const PARTIDAS = 7;
/** Se nota si, jugando eso con cada una, las ordena bien 9 de cada 10 veces y
 * además difieren en una quinta parte. */
export const NOTA = { orden: 0.9, parte: 0.2 };

export function ajusta(con) {
  for (const [tabla, filas] of Object.entries(con ?? {}))
    for (const [id, valor] of Object.entries(filas))
      if (valor && typeof valor === "object" && !Array.isArray(valor))
        Object.assign(TABLAS[tabla][id], valor);
      else TABLAS[tabla][id] = valor;
}

// --- En hilos ---------------------------------------------------------------

/** Corre los casos { que, armado, n } en hilos. El resultado no depende de cuántos
 * haya. → las muestras de cada caso, en el orden de sus semillas. */
export async function corre(casos, con) {
  const tandas = casos.flatMap(({ n, ...c }, caso) =>
    Array.from({ length: Math.ceil(n / TANDA) }, (_, i) => ({
      ...c,
      caso,
      desde: i * TANDA,
      hasta: Math.min(n, (i + 1) * TANDA),
    })),
  );
  const hilos = Number(process.env.HILOS) || os.availableParallelism();
  // Con la memoria de corto plazo en el caché, varios hilos no se estorban: rinden
  // más del doble.
  v8.setFlagsFromString("--max-semi-space-size=1");
  v8.setFlagsFromString("--min-semi-space-size=1");
  const trozos = await Promise.all(
    Array.from(
      { length: hilos },
      (_, h) =>
        new Promise((ok, mal) => {
          const w = new Worker(new URL(import.meta.url), {
            workerData: {
              con,
              tandas: tandas.filter((_, i) => i % hilos === h),
            },
          });
          w.once("message", ok);
          w.once("error", mal);
        }),
    ),
  );
  const todas = trozos.flat();
  return casos.map((_, c) =>
    todas
      .filter((t) => t.caso === c)
      .toSorted((a, b) => a.desde - b.desde)
      .flatMap((t) => t.salen)
      .filter(Boolean),
  );
}

// --- Cuentas ----------------------------------------------------------------

const suma = (l) => l.reduce((s, x) => s + x, 0);
const entre = ([a, b]) => (b ? a / b : null);
const junta = (pares) => entre([0, 1].map((k) => suma(pares.map((p) => p[k]))));
/** Lo que se ve en cada tanda de `PARTIDAS` rondas. null si no pasó nunca. */
function porPartidas(pares) {
  const cuantas = Math.floor(pares.length / PARTIDAS);
  return Array.from({ length: cuantas }, (_, i) =>
    junta(pares.slice(i * PARTIDAS, (i + 1) * PARTIDAS)),
  );
}
/** Qué tan seguido una muestra de `a` sale arriba de una de `b`; lo que no se vio
 * o salió igual es un volado. */
function arriba(a, b) {
  const uno = (x, y) => {
    if (x === null || y === null || x === y) return 1 / 2;
    return Number(x > y);
  };
  return (
    suma(a.map((x) => suma(b.map((y) => uno(x, y))))) / (a.length * b.length)
  );
}
/** Dos piezas en una medida: cuántas veces de cien se ordenan bien con lo que se
 * alcanza a jugar, y en qué parte difieren. */
export function compara(a, b) {
  const [ma, mb] = [junta(a), junta(b)];
  const [x, y] = [porPartidas(a), porPartidas(b)];
  const gana = arriba(x, y);
  const orden = ma > mb ? gana : 1 - gana;
  const parte = Math.abs(ma - mb) / (Math.max(Math.abs(ma), Math.abs(mb)) || 1);
  const nota = orden >= NOTA.orden && parte >= NOTA.parte;
  return { orden, parte, nota };
}

// --- La compuerta -----------------------------------------------------------

/** En qué se distingue cada pareja de piezas. Se escoge de antemano y no la que
 * mejor salga: así no se confunde la suerte con el carácter. */
export const SENAS = [
  ["punta", "clavo", "bola", "inclina"],
  ["punta", "clavo", "chata", "inclina"],
  ["punta", "bola", "chata", "cabecea"],
  ["cuerpo", "panzon", "alto", "sale"],
  ["cuerpo", "panzon", "ancho", "sale"],
  ["cuerpo", "alto", "ancho", "sale"],
];
/** n rondas con cada pieza de punta y de cuerpo. El trompo común se juega una vez.
 * → lo medido, por lugar y pieza. */
export async function juegan(n, con) {
  const suyas = modelos(["punta", "cuerpo"]);
  const unicas = suyas.filter(
    ({ lugar, id }) => lugar === "punta" || id !== COMUN[lugar],
  );
  const salen = await corre(
    unicas.map(({ armado }) => ({ que: "ronda", armado, n })),
    con,
  );
  const comun = salen[unicas.findIndex((m) => m.id === COMUN.punta)];
  return Object.fromEntries(
    suyas.map((m) => [`${m.lugar} ${m.id}`, salen[unicas.indexOf(m)] ?? comun]),
  );
}
const pares = (rondas, que) => rondas.map((r) => r[que]);
/** De las tres parejas de cada lugar, la que menos se distingue; y cuánto se
 * aparta lo que dice el taller de lo medido. */
export function juzga(salen) {
  const van = SENAS.map(([lugar, a, b, que]) => ({
    lugar,
    ...compara(
      pares(salen[`${lugar} ${a}`], que),
      pares(salen[`${lugar} ${b}`], que),
    ),
  }));
  const peor = (lugar, cifra) =>
    Math.min(...van.filter((v) => v.lugar === lugar).map((v) => v[cifra]));
  return {
    "punta-orden": peor("punta", "orden"),
    "punta-parte": peor("punta", "parte"),
    "cuerpo-orden": peor("cuerpo", "orden"),
    "cuerpo-parte": peor("cuerpo", "parte"),
    dichos: Math.max(
      ...losDatos(salen).map(({ dice, mide }) => Math.abs(dice / mide - 1)),
    ),
  };
}
/** Cada cifra del taller, junto a la medida. */
function losDatos(salen) {
  return Object.entries(MEDIDAS).flatMap(([lugar, medidas]) =>
    Object.entries(medidas).flatMap(([que, { de }]) =>
      Object.entries(de).map(([id, dice]) => {
        const mide = junta(pares(salen[`${lugar} ${id}`], que));
        const grados = que === "inclina" ? 180 / Math.PI : 1;
        return { lugar, id, que, dice, mide: mide * grados };
      }),
    ),
  );
}
export const mideCaracter = async (n) => juzga(await juegan(n));

// --- La tabla ---------------------------------------------------------------

const modelos = (lugares = LUGARES) =>
  lugares.flatMap((lugar) =>
    Object.keys(DE[lugar]).map((id) => ({
      lugar,
      id,
      armado: { ...COMUN, [lugar]: id },
    })),
  );
/** Las tres parejas de piezas de un lugar. */
const parejas = (ids) =>
  ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b]));

const EN_RONDA = {
  gana: "gana",
  dura: "dura la ronda (s)",
  camina: "camina (cm/s)",
  ladeado: "parte que anda ladeado",
  inclina: "inclinación (rad)",
  cabecea: "cabecea (vueltas/s)",
  sale: "embiste: sale a (cm/s)",
  golpea: "embiste: lo empuja (cm/s)",
  golpean: "lo embisten: sale a (cm/s)",
  empuja: "embiste: lo mueve (cm)",
  mueven: "lo embisten: se va (cm)",
  da: "marcas que deja",
  recibe: "marcas que recibe",
  pican: "picadas que le caen",
};
const EN_JUGADA = {
  "solo.baila": "dura solo (s)",
  "solo.camina": "camina en 8 s (cm)",
  "solo.ladeado": "anda ladeado (s)",
  "embiste.rapidez": "embiste: sale a (cm/s)",
  "embiste.corre": "embiste: lo avienta (cm)",
  "embiste.ladea": "embiste: lo ladea (rad)",
  "embiste.sale": "embiste: queda ladeado (rad)",
  "recibe.corre": "lo embisten: se va (cm)",
  "recibe.ladea": "lo embisten: se ladea (rad)",
  "plantado.corre": "plantado: lo mueven (cm)",
  "plantado.sale": "plantado: ladea al otro (rad)",
  "pica.ladea": "pica: lo ladea (rad)",
  "pica.marca": "pica: marcas que deja",
  "picado.ladea": "lo pican: se ladea (rad)",
  "picado.queda": "lo pican: giro que le queda",
  "picado.marca": "lo pican: marcas",
  "picado.sale": "lo pican: ladea al otro (rad)",
  "clavado.ladea": "picado y plantado: se ladea",
};
const ANCHO = { rotulo: 30, cifra: 9, par: 22 };
const pct = (x) => `${(100 * x).toFixed(0)}%`;
function tabla(suyas, renglones, de) {
  const filas = [];
  for (const lugar of LUGARES) {
    const suyos = suyas.filter((m) => m.lugar === lugar);
    if (!suyos.length) continue;
    const pares = parejas(suyos.map((m) => m.id));
    console.log(
      `\n${lugar.padEnd(ANCHO.rotulo)}` +
        suyos.map((m) => m.id.padStart(ANCHO.cifra)).join("") +
        pares.map((p) => p.join("/").padStart(ANCHO.par)).join(""),
    );
    for (const [que, rotulo] of Object.entries(renglones)) {
      const muestra = Object.fromEntries(suyos.map((m) => [m.id, de(m, que)]));
      const medias = suyos.map((m) => junta(muestra[m.id]));
      const van = pares.map(([a, b]) => compara(muestra[a], muestra[b]));
      console.log(
        rotulo.padEnd(ANCHO.rotulo) +
          medias.map((x) => x.toFixed(2).padStart(ANCHO.cifra)).join("") +
          van
            .map(({ orden, parte, nota }) =>
              `${nota ? "SÍ " : ""}${pct(orden)} difieren ${pct(parte)}`.padStart(
                ANCHO.par,
              ),
            )
            .join(""),
      );
      filas.push({
        lugar,
        que,
        medias: Object.fromEntries(suyos.map((m, i) => [m.id, medias[i]])),
        pares: Object.fromEntries(pares.map((p, i) => [p.join("-"), van[i]])),
      });
    }
  }
  return filas;
}
async function enJugadas(con, suyas, n) {
  const casos = suyas.flatMap(({ armado }) =>
    Object.keys(SITUACIONES)
      .filter((q) => q !== "ronda")
      .map((que) => ({ que, armado, n: n || N[que] || N.jugada })),
  );
  const salen = await corre(casos, con);
  return tabla(suyas, EN_JUGADA, (m, que) => {
    const [situacion, cual] = que.split(".");
    const i = casos.findIndex(
      (c) => c.armado === m.armado && c.que === situacion,
    );
    return salen[i].map((q) => [q[cual], 1]);
  });
}
async function enPelea(con, suyas, n) {
  const casos = suyas.map(({ armado }) => ({
    que: "ronda",
    armado,
    n: n || N.ronda,
  }));
  const salen = await corre(casos, con);
  return tabla(suyas, EN_RONDA, (m, que) =>
    salen[suyas.indexOf(m)].map((s) => s[que]),
  );
}
async function datos(con, n) {
  const salen = await juegan(n || N.ronda, con);
  for (const { lugar, id, que, dice, mide } of losDatos(salen))
    console.log(
      `${lugar} ${id} ${que}`.padEnd(ANCHO.rotulo) +
        `${mide.toFixed(3)} (dice ${dice})`,
    );
  console.log(juzga(salen));
}
async function main(argv) {
  const valor = (c) => (argv.includes(c) ? argv[argv.indexOf(c) + 1] : null);
  const con = valor("--con") && JSON.parse(fs.readFileSync(valor("--con")));
  if (argv[0] === "datos") return datos(con, Number(valor("--n")));
  const suyas = modelos(valor("--de") ? [valor("--de")] : LUGARES);
  const que = argv[0] === "jugadas" ? enJugadas : enPelea;
  const filas = await que(con, suyas, Number(valor("--n")));
  if (valor("--json"))
    fs.writeFileSync(valor("--json"), JSON.stringify(filas, null, 1));
}
if (workerData?.tandas) {
  const { con, tandas } = workerData;
  ajusta(con);
  parentPort.postMessage(
    tandas.map(({ que, armado, caso, desde, hasta, ...como }) => ({
      caso,
      desde,
      salen: Array.from({ length: hasta - desde }, (_, i) =>
        SITUACIONES[que](armado, desde + i, como),
      ),
    })),
  );
} else if (isMainThread && process.argv[1]?.endsWith("piezas.js"))
  await main(process.argv.slice(2));
