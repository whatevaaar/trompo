// Las mañas de los vecinos (ADR 0029): cuánto gana cada una contra la mano de
// su nivel, cuánto le gana quien ya sabe cómo, y en qué se le nota.
//
//   node tools/manas.js [rondas]   la tabla completa. HILOS=4 usa solo cuatro
import os from "node:os";
import {
  isMainThread,
  parentPort,
  Worker,
  workerData,
} from "node:worker_threads";
import { enElAire } from "../src/fisica/mundo.js";
import { loma, relieveDe } from "../src/fisica/relieve.js";
import { ROTA, sanas } from "../src/partida/dano.js";
import { aPunto, haciaFuera } from "../src/partida/estilo.js";
import { MANAS, conMana } from "../src/partida/manas.js";
import { MANOS } from "../src/partida/manos.js";
import { plantado } from "../src/partida/plantarse.js";
import { juega } from "./juega.js";

const COMUN = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const SEMILLA = 12e6;
const TANDA = 25;
/** Quien ya sabe cómo ganarle: la mano de su nivel, más esto. */
export const CONTRAS = {
  // Se planta en cuanto viene, y al que ya se tambalea va por él.
  cuete: { espera: 18, ojo: 1, madre: 0, reflejo: 0.06 },
  // Espera a verlo clavado, y ahí le cae.
  clavo: { guarda: 0.05, malicia: 1, madre: 0, reflejo: 0.03 },
  // Aguanta plantado mientras trae con qué.
  chispa: { espera: 16, ojo: 1, madre: 0 },
  // Está pendiente de la marca y se mueve luego luego.
  aguja: { lee: 0.1, quita: 1, madre: 0 },
  // Tira al centro y la espera plantado: que se vaya ella sola.
  paloma: { centro: 1, espera: 16, ojo: 1, madre: 0 },
};
/** El triángulo de estilos (ADR 0009): cada uno le ganaría al que sigue. El
 * tercero no sale: se mide en la tabla y no en la compuerta. */
export const TRIANGULO = {
  picador: ["aguja", "clavo"],
  dormilon: ["clavo", "cuete"],
  andariego: ["cuete", "aguja"],
};

/** Los lados del triángulo que sí se ven. */
const CIERTOS = ["picador", "dormilon"];

/** Una mano por su nombre: «nivel», «nivel+maña» o «nivel-contra de». Con «!»
 * al final, trae la cabeza rajada. */
export function quien(id) {
  const [, nivel, signo, cual, raja] = /^(\w+)(?:([+-])(\w+))?(!?)$/.exec(id);
  const mano = MANOS[nivel];
  const piezas = { ...sanas(), cabeza: raja ? ROTA - 1 : 0 };
  if (signo === "+") {
    const mana = MANAS[cual];
    return { armado: mana.armado, mano: conMana(nivel, mana), piezas };
  }
  const sabe = signo ? CONTRAS[cual] : {};
  return { armado: COMUN, mano: { ...mano, ...sabe }, piezas };
}

/** Si anda sobre un montón (ADR 0033). */
function encima({ dentro, pos, ...t }, { montones, ...rel }) {
  if (!montones || !dentro || !loma(pos.x, pos.z, montones).alto) return false;
  return !enElAire({ pos, ...t }, { montones, ...rel });
}
// Cada cuántos pasos se fija en qué pisan.
const MIRA = 8;

/** Una ronda → si ganó el primero y qué hizo. Un lado es su nombre, o directo lo
 * que trae. Se turnan quién abre y también de qué lado juegan: en `juega`, el
 * lado 1 piensa después y alcanza a ver antes el aviso del otro. */
function una([a, b, donde], k) {
  const yo = (k >> 1) % 2;
  const lados = (yo ? [b, a] : [a, b]).map((q) =>
    typeof q === "string" ? quien(q) : q,
  );
  const hizo = {
    embiste: 0,
    afuera: 0,
    topa: 0,
    pica: 0,
    aPunto: 0,
    atina: 0,
  };
  let [clavado, pasos, arriba] = [0, 0, 0];
  const relieve = relieveDe(donde);
  const j = juega(...lados, {
    semilla: SEMILLA + k,
    abre: k % 2,
    piezas: lados.map((l) => l.piezas ?? sanas()),
    relieve,
    pasa(r, s) {
      if (s.lado !== yo) return;
      const el = r.lados[1 - yo];
      if (s.que === "embestida" && s.como === "avisa") {
        hizo.embiste++;
        hizo.afuera += Number(
          haciaFuera(r.lados[yo].trompo.pos, el.trompo.pos),
        );
      }
      if (s.que === "embestida" && s.como === "rebota") hizo.topa++;
      if (s.que === "picada" && s.como === "avisa") {
        hizo.pica++;
        hizo.aPunto += Number(aPunto(el));
      }
      if (s.que === "picada" && s.como === "acierta") hizo.atina++;
    },
    mira(r) {
      if (!r.lados[yo].lanzado) return;
      pasos++;
      clavado += Number(plantado(r.lados[yo]));
      if (pasos % MIRA === 0 && r.lados.every((l) => l.lanzado))
        arriba += Number(r.lados.some((l) => encima(l.trompo, relieve)));
    },
  });
  const { zona } = j.ronda.lados[yo];
  const cae = j.motivo === "caida";
  return {
    gana: Number(j.gana === yo),
    ...hizo,
    todo: Number(!!hizo.embiste && !!hizo.pica && !!clavado),
    planta: clavado / pasos,
    corto: Number(zona === "corto"),
    madre: Number(zona === "madre"),
    cae: Number(cae && j.gana !== yo),
    tira: Number(cae && j.gana === yo),
    dura: j.dura,
    abre: Number(j.gana === k % 2),
    encuentros: j.encuentros,
    pisa: Number(arriba > 0),
    arriba: (arriba * MIRA) / pasos,
  };
}

const mediana = (l) => l.toSorted((a, b) => a - b)[Math.floor(l.length / 2)];
const media = (l) => l.reduce((s, x) => s + x, 0) / l.length;
/** Cada pareja [uno, otro, dónde], n rondas, en hilos. El resultado no depende
 * de cuántos haya: cada ronda tiene su semilla. */
export async function parejas(casos, n) {
  const tandas = casos.flatMap((caso, c) =>
    Array.from({ length: Math.ceil(n / TANDA) }, (_, i) => ({
      c,
      caso,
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
  return casos.map((_, c) => {
    const suyas = todas.filter((q) => q.c === c);
    const junta = Object.keys(suyas[0]).map((k) => [
      k,
      media(suyas.map((q) => q[k])),
    ]);
    return {
      ...Object.fromEntries(junta),
      mediana: mediana(suyas.map((q) => q.dura)),
    };
  });
}
/** Dónde juega cada quien. */
const dondeJuega = (id) => (id === "paloma" ? "azotea" : "patio");
const DECENA = 10;
/** En qué se le nota a cada quien: una cifra de lo que hace. */
export const RASGOS = {
  chicharo: (f) => (DECENA * f.embiste) / f.dura,
  cuete: (f) => (DECENA * f.embiste) / f.dura,
  clavo: (f) => f.planta,
  chispa: (f) => f.madre,
  aguja: (f) => f.pica,
  paloma: (f) => f.afuera / f.embiste,
  seno: (f) => f.todo,
};
/** Lo que revisa la compuerta: cuánto gana cada maña, cuánto más le gana su
 * contra que una mano cualquiera, su rasgo y el triángulo. */
export async function mideManas(n, nivel = "experto") {
  const ids = Object.keys(MANAS);
  const contras = Object.keys(CONTRAS);
  const lados = CIERTOS.map((id) => [id, TRIANGULO[id]]);
  const con = (id) => `${nivel}+${id}`;
  const filas = await parejas(
    [
      ...ids.map((id) => [con(id), nivel, dondeJuega(id)]),
      ...contras.map((id) => [`${nivel}-${id}`, con(id), dondeJuega(id)]),
      ...lados.map(([, [a, b]]) => [con(a), con(b), "patio"]),
      // La maña de Doña Aguja se ve con quien ya viene rajado.
      ...[`${nivel}!`, `${nivel}-aguja!`].map((q) => [
        q,
        con("aguja"),
        "patio",
      ]),
    ],
    n,
  );
  const suya = Object.fromEntries(ids.map((id, i) => [id, filas[i]]));
  const sabe = filas.slice(ids.length);
  const tri = sabe.slice(contras.length);
  const [rajado, rajadoSabe] = tri.slice(lados.length);
  const junta = (l, clave, f) =>
    Object.fromEntries(l.map((id, i) => [clave(id), f(id, i)]));
  return {
    ...junta(
      ids,
      (id) => id,
      (id) => suya[id].gana,
    ),
    ...junta(
      contras,
      (id) => `contra-${id}`,
      (id, i) => sabe[i].gana - (1 - suya[id].gana),
    ),
    "contra-aguja-rajado": rajadoSabe.gana - rajado.gana,
    ...junta(
      Object.keys(RASGOS),
      (id) => `rasgo-${id}`,
      (id) => RASGOS[id](suya[id]),
    ),
    ...junta(
      lados,
      ([id]) => id,
      (_, i) => tri[i].gana,
    ),
  };
}

/** La bienvenida: lo que más le gana alguna de las siete a la mano novata. */
export async function peorDeNovato(n) {
  const filas = await parejas(
    Object.keys(MANAS).map((id) => [`novato+${id}`, "novato", dondeJuega(id)]),
    n,
  );
  return Math.max(...filas.map((f) => f.gana));
}

const COLUMNAS = ["gana", "todo", "planta", "corto", "madre", "cae", "tira"];
const CUENTAS = ["embiste", "afuera", "topa", "pica", "aPunto", "atina"];
const ANCHO = { nombre: 34, cifra: 8 };
async function main(n) {
  const ids = Object.keys(MANAS);
  const casos = [
    ["experto", "experto", "patio"],
    ["experto", "experto", "azotea"],
    ...Object.keys(MANOS).flatMap((nivel) =>
      ids.map((id) => [`${nivel}+${id}`, nivel, dondeJuega(id)]),
    ),
    ...Object.keys(CONTRAS).map((id) => [
      `experto-${id}`,
      `experto+${id}`,
      dondeJuega(id),
    ]),
    ...Object.values(TRIANGULO).map(([a, b]) => [
      `experto+${a}`,
      `experto+${b}`,
      "patio",
    ]),
    ["experto", "experto+clavo", "patio"],
    ["experto", "experto!", "patio"],
    ["experto+aguja", "experto!", "patio"],
    ["experto-aguja!", "experto+aguja", "patio"],
  ];
  const filas = await parejas(casos, n);
  const pon = (l) => l.map((x) => String(x).padStart(ANCHO.cifra)).join("");
  console.log("".padEnd(ANCHO.nombre) + pon([...COLUMNAS, ...CUENTAS, "dura"]));
  casos.forEach(([a, b, donde], i) => {
    const f = filas[i];
    const cifras = [
      ...COLUMNAS.map((c) => `${(100 * f[c]).toFixed(1)}%`),
      ...CUENTAS.map((c) => f[c].toFixed(2)),
      f.dura.toFixed(1),
    ];
    const alla = donde === "azotea" ? " (azotea)" : "";
    console.log(`${a} / ${b}${alla}`.padEnd(ANCHO.nombre) + pon(cifras));
  });
}
const RONDAS = 400;
if (!isMainThread)
  parentPort.postMessage(
    workerData.flatMap(({ c, caso, desde, hasta }) =>
      Array.from({ length: hasta - desde }, (_, i) => ({
        c,
        ...una(caso, desde + i),
      })),
    ),
  );
else if (process.argv[1]?.endsWith("manas.js"))
  await main(Number(process.argv[2]) || RONDAS);
