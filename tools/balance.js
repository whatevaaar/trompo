// Compuerta de diseño (ADR 0009): juega rondas con la física real y falla si
// el juego deja de premiar la habilidad o si una pieza se vuelve obligada.
//
//   npm run balance                  todo
//   npm run balance -- --parte a       una parte (tools/ci-partes.json)
//   npm run balance -- --campo 1/3     una parte de las parejas del campo, a
//                                      artifacts/campo/; --campo junta las une
import { fork } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { azar } from "../src/base/rng.js";
import { trompo } from "../src/fisica/cuerpo.js";
import { detenido, mundo, paso } from "../src/fisica/mundo.js";
import { CABEZAS, armados, armar } from "../src/piezas/catalogo.js";
import { GANA, anota, partida } from "../src/partida/partida.js";
import { lanza, puesto } from "../src/partida/lanzar.js";
import { MANOS, tiroDe } from "../src/partida/manos.js";
import { ronda } from "../src/partida/ronda.js";
import { SITIOS, embestida, rondas } from "./barranco.js";
import { juegaCampo, resume } from "./campo.js";
import { mideBolita } from "./bolita.js";
import { mideQuieto } from "./campana.js";
import { mideCaracter } from "./piezas.js";
import { contra } from "./contras.js";
import { juega } from "./juega.js";
import { mideMontones } from "./monticulos.js";
import { mideManas, peorDeNovato } from "./manas.js";

// Una pieza de cada una: el trompo de los duelos entre manos.
const COMUN = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const EXPERTO = MANOS.experto;
// Lo que no se mide lo hacen igual los dos.
const QUIETO = {
  ...EXPERTO,
  embiste: "nunca",
  planta: "nunca",
  pica: "nunca",
};
const AZAR = { ...QUIETO, embiste: "azar" };
const MANSO = { ...EXPERTO, embiste: "nunca" };
const TERCO = { ...EXPERTO, embiste: "siempre" };
const BUENO = { ...EXPERTO, madre: 0 };
const MADRE = { ...EXPERTO, madre: 1 };
const DISTRAIDO = { ...EXPERTO, planta: "nunca" };
const CLAVADO = { ...EXPERTO, planta: "siempre" };
// Ni con la suya contesta.
const SIN_PICAR = { ...EXPERTO, pica: "nunca", choca: 0 };
const HUYE = { ...EXPERTO, pica: "huye" };
const SEMILLAS = {
  duelo: 1e6,
  solo: 2e6,
  partida: 3e6,
  ritmo: 4e6,
  contra: 6e6,
};

const media = (l) => l.reduce((s, x) => s + x, 0) / l.length;
const mediana = (l) => l.toSorted((a, b) => a - b)[Math.floor(l.length / 2)];
const serie = (n, f) => Array.from({ length: n }, (_, k) => f(k));
// a contra b con el mismo trompo; se alterna quién abre.
const gana = (n, a, b) =>
  media(
    serie(n, (k) => {
      const [x, y] = [a, b].map((mano) => ({ armado: COMUN, mano }));
      const j = juega(x, y, { semilla: SEMILLAS.duelo + k, abre: k % 2 });
      return Number(j.gana === 0);
    }),
  );
// Qué parte de las veces gana quien ataca, en esa situación.
const ataca = (hace, contesta) =>
  media(
    serie(N.contra, (k) =>
      Number(contra(COMUN, hace, contesta, SEMILLAS.contra + k)),
    ),
  );
// Rondas entre expertos, para medir el ritmo: cuánto se tocan y cuánto dura el
// final en que ya no pasa nada.
const ritmo = (n) =>
  serie(n, (k) => {
    const lado = { armado: COMUN, mano: EXPERTO };
    return juega(lado, lado, { semilla: SEMILLAS.ritmo + k, abre: k % 2 });
  });
// Cuánto baila (s) un trompo solo, lanzado por esta mano.
function solo(mano, armado, semilla) {
  const rand = azar(semilla);
  const t = trompo(armar(armado));
  lanza(t, tiroDe(ronda(armado, armado), 0, mano, rand), puesto(0, 1));
  const m = mundo([t]);
  while (!detenido(t)) paso(m);
  return m.t;
}
// Partidas entre expertos que llegan con una pieza en ese estado: qué parte de
// las rondas acaba en rotura.
function roturas(n, llega) {
  const motivos = serie(n, (k) => {
    const p = partida(k % 2);
    const out = [];
    for (const piezas of p.piezas)
      piezas[(k >> 1) % 2 ? "cabeza" : "cuerpo"] = llega;
    for (let i = 0; p.gana === null; i++) {
      const lado = { armado: COMUN, mano: EXPERTO };
      const semilla = SEMILLAS.partida + k * (2 * GANA) + i;
      const j = juega(lado, lado, { semilla, abre: p.abre, piezas: p.piezas });
      anota(p, j.ronda);
      out.push(Number(j.motivo === "rotura"));
    }
    return out;
  });
  return media(motivos.flat());
}

export const N = {
  duelos: 3000,
  ritmo: 1500,
  solo: 40,
  partidas: 1200,
  contra: 1000,
  barranco: 2500,
  manas: 600,
  novato: 400,
  monticulos: 1500,
  extremos: 1500,
  bolita: {
    parejo: 220,
    abre: 120,
    filo: 420,
    maestro: 250,
    manos: 130,
    pareja: 16,
  },
  caracter: 980,
  cuadra: 100,
  campo: 100,
};
const MS = 1000;
// Lo mínimo que debe bailar el tiro de un novato (s).
const BAILA = 8;

// Cada control: qué mide, su rango, y `hoy` y `error` (ADR 0003).
export const BLOQUES = {
  piso: async () => {
    const tiempos = armados().flatMap((a, i) =>
      serie(N.solo, (k) =>
        solo(MANOS.novato, a, SEMILLAS.solo + i * N.solo + k),
      ),
    );
    return { bailan: media(tiempos.map((t) => Number(t >= BAILA))) };
  },
  duelos: async () => ({
    maestria: gana(N.duelos, EXPERTO, MANOS.novato),
    escalon: gana(N.duelos, MANOS.aprendiz, MANOS.novato),
    veterania: gana(N.duelos, EXPERTO, MANOS.aprendiz),
    aporrear: gana(N.duelos, AZAR, QUIETO),
  }),
  embestida: async () => {
    const rondas = ritmo(N.ritmo);
    return {
      embestir: gana(N.duelos, EXPERTO, MANSO),
      terquear: gana(N.duelos, TERCO, EXPERTO),
      madre: gana(N.duelos, MADRE, BUENO),
      encuentros: media(rondas.map((j) => j.encuentros)),
      cola: mediana(rondas.map((j) => j.cola)),
      dura: mediana(rondas.map((j) => j.dura)),
    };
  },
  // Lo que aportan las otras dos acciones, bien y mal usadas.
  acciones: async () => ({
    plantarse: gana(N.duelos, EXPERTO, DISTRAIDO),
    clavarse: gana(N.duelos, CLAVADO, EXPERTO),
    picar: gana(N.duelos, EXPERTO, SIN_PICAR),
    huir: gana(N.duelos, HUYE, SIN_PICAR),
  }),
  // Quién le gana a quién.
  contras: async () => ({
    distraido: ataca("embiste", "nada"),
    plantado: ataca("embiste", "clavado"),
    tarde: ataca("embiste", "planta"),
    picado: ataca("pica", "clavado"),
    esquiva: ataca("pica", "quita"),
  }),
  mesa: async () => ({
    abrir: media(
      serie(N.duelos, (k) => {
        // Se turnan: el lado 1 ve antes los avisos, y eso no es abrir.
        const abre = k % 2;
        const lado = { armado: COMUN, mano: EXPERTO };
        const j = juega(lado, lado, { semilla: SEMILLAS.duelo + k, abre });
        return Number(j.gana === abre);
      }),
    ),
    sanas: roturas(N.partidas, 0),
    rajadas: roturas(N.partidas, 2),
  }),
  // La azotea sin bordo (ADR 0026). La tabla completa: node tools/barranco.js
  barranco: async () => {
    const casos = ["experto", "aprendiz"].map((nivel) => [nivel, "suya"]);
    const [experto, aprendiz] = await rondas(casos, N.barranco);
    const [orilla, centro] = [SITIOS.orillado, SITIOS.centro].map((s) =>
      embestida(s, N.contra),
    );
    return {
      experto: experto.cae,
      aprendiz: aprendiz.cae,
      solas: Math.max(experto.sola, aprendiz.sola),
      ataca: experto.ataca / (experto.ataca + experto.recibe),
      orilla: orilla.el,
      centro: centro.el,
      abrir: experto.abre,
      dura: experto.dura,
    };
  },
  // Las de los vecinos (ADR 0029). La tabla completa: node tools/manas.js
  manas: async () => ({
    ...(await mideManas(N.manas)),
    novato: await peorDeNovato(N.novato),
  }),
  // La Carpintería con montones (ADR 0033).
  monticulos: () => mideMontones(N.monticulos, N.extremos),
  // Tres, todos contra todos (ADR 0035). Las tablas: node tools/bolita.js
  bolita: () => mideBolita(N.bolita),
  // Que las piezas se sientan distintas (ADR 0037). La tabla: node tools/piezas.js
  caracter: () => mideCaracter(N.caracter),
  // Que no hacer nada no gane la campaña (ADR 0045).
  cuadra: () => mideQuieto(N.cuadra),
  campo: async () => {
    const c = resume(await juegaCampo(N.campo, {}));
    return extremos(c);
  },
};
function extremos(c) {
  const mejor = c.armados[0];
  const peor = c.armados.at(-1);
  console.log(`  arriba ${mejor[0]}, abajo ${peor[0]}`);
  return { mejor: mejor[1], peor: peor[1], adorno: adorno(c) };
}
/** La cabeza es de adorno (ADR 0037): lo que gana, en promedio, la que más le saca
 * a la que menos. */
function adorno({ armados: todos }) {
  const gana = Object.keys(CABEZAS).map((cabeza) =>
    media(todos.filter(([id]) => id.endsWith(`-${cabeza}`)).map(([, g]) => g)),
  );
  return Math.max(...gana) - Math.min(...gana);
}
export const CONTROLES = JSON.parse(
  fs.readFileSync(new URL("./balance-controles.json", import.meta.url), "utf8"),
);

// Las cifras son partes de cien, o llevan su unidad.
const escribe = (x, unidad) =>
  unidad ? `${x.toFixed(2)} ${unidad}` : `${(100 * x).toFixed(1)}%`;

function revisa(id, cifras) {
  let mal = 0;
  for (const [nombre, v] of Object.entries(cifras)) {
    const { min, max, que, unidad } = CONTROLES[id][nombre];
    const bien = v >= min && v <= max;
    if (!bien) mal++;
    console.log(
      `${bien ? "ok  " : "MAL "} ${id}/${nombre}: ${escribe(v, unidad)} ` +
        `(de ${escribe(min, unidad)} a ${escribe(max, unidad)}) · ${que}`,
    );
  }
  return mal;
}

// El campo en partes: cada trabajo del CI juega las suyas y otro las junta.
const CAMPO = "artifacts/campo";
async function porPartes(cual) {
  if (cual === "junta") {
    const juegos = fs
      .readdirSync(CAMPO)
      .flatMap((f) => JSON.parse(fs.readFileSync(`${CAMPO}/${f}`, "utf8")));
    return revisa("campo", extremos(resume(juegos)));
  }
  const [n, partes] = cual.split("/").map(Number);
  if (!(n >= 1 && n <= partes)) throw new Error(`Parte inválida: ${cual}`);
  const juegos = await juegaCampo(N.campo, { parte: n - 1, partes });
  fs.mkdirSync(CAMPO, { recursive: true });
  fs.writeFileSync(`${CAMPO}/${n}.json`, JSON.stringify(juegos));
  console.log(`${juegos.length} parejas`);
  return 0;
}

async function main(argv) {
  const valor = (clave) => argv[argv.indexOf(clave) + 1];
  // Lo llama `aparte`.
  if (argv.includes("--bloque")) {
    process.send(await mide(valor("--bloque")));
    return 0;
  }
  if (argv.includes("--campo")) return porPartes(valor("--campo"));
  const partes = JSON.parse(
    fs.readFileSync(new URL("./ci-partes.json", import.meta.url), "utf8"),
  ).balance;
  const ids = argv.includes("--parte")
    ? partes[valor("--parte")]
    : Object.keys(BLOQUES);
  if (!ids) throw new Error(`No hay parte «${valor("--parte")}».`);
  // Todos a la vez: cada bloque tiene sus semillas y no depende de los demás.
  const listos = await Promise.all(ids.map(aparte));
  return listos.reduce((mal, { id, cifras, tarda }) => {
    const suyos = revisa(id, cifras);
    console.log(`  ${id}: ${tarda.toFixed(1)} s`);
    return mal + suyos;
  }, 0);
}
/** Mide un bloque en su propio proceso. No en un hilo: campo.js y barranco.js
 * reparten lo suyo en hilos, y dentro de uno creerían que les toca jugar. */
const aparte = (id) =>
  new Promise((ok, mal) => {
    const hijo = fork(fileURLToPath(import.meta.url), ["--bloque", id]);
    hijo.once("message", ok);
    hijo.once("error", mal);
    // Llega después de los mensajes: si ya contestó, no cambia nada.
    hijo.once("disconnect", () => mal(new Error(`${id} acabó sin cifras.`)));
  });
async function mide(id) {
  const ini = performance.now();
  const cifras = await BLOQUES[id]();
  return { id, cifras, tarda: (performance.now() - ini) / MS };
}

if (process.argv[1]?.endsWith("balance.js"))
  process.exitCode = (await main(process.argv.slice(2))) ? 1 : 0;
