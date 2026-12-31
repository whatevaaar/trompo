// Todos los armados contra todos, repartidos en hilos. El resultado no
// depende de cuántos hilos haya: cada pareja tiene su propia semilla.
import os from "node:os";
import {
  isMainThread,
  parentPort,
  Worker,
  workerData,
} from "node:worker_threads";
import { armados, LUGARES, nombre } from "../src/piezas/catalogo.js";
import { duelo } from "./juega.js";

const SEMILLA = 70000;
// Más que las rondas de una pareja, para que no compartan semilla.
const TRAMO = 1000;

function parejas() {
  const n = armados().length;
  const out = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) out.push([i, j]);
  return out;
}
function juegaParejas({ hilo, hilos, rondas, serie, parte, partes }) {
  const todos = armados();
  return parejas().flatMap(([i, j], k) => {
    if (k % partes !== parte) return [];
    if (Math.floor(k / partes) % hilos !== hilo) return [];
    const [a, b] = [i, j].map((q) => ({ armado: todos[q], mano: "experto" }));
    const semilla = SEMILLA + (serie * parejas().length + k) * TRAMO;
    return [[i, j, duelo(a, b, rondas, semilla).gana]];
  });
}

// Los resultados de una parte de las parejas: [[i, j, parte que gana i]].
export async function juegaCampo(rondas, { serie = 0, parte = 0, partes = 1 }) {
  const hilos = Math.max(1, os.availableParallelism());
  const trozos = await Promise.all(
    Array.from(
      { length: hilos },
      (_, hilo) =>
        new Promise((ok, mal) => {
          const w = new Worker(new URL(import.meta.url), {
            workerData: { hilo, hilos, rondas, serie, parte, partes },
          });
          w.once("message", ok);
          w.once("error", mal);
        }),
    ),
  );
  return trozos.flat();
}

// → { armados: [[nombre, parte que gana]], cruces: { punta: { a: { b } } } }
export function resume(juegos) {
  const todos = armados();
  const hechas = new Set(juegos.map(([i, j]) => `${i}-${j}`));
  if (hechas.size !== parejas().length || juegos.length !== hechas.size)
    throw new Error(`Faltan o sobran parejas: ${juegos.length} jugadas.`);
  const gana = todos.map(() => 0);
  const suma = Object.fromEntries(LUGARES.map((l) => [l, {}]));
  const anota = (i, j, g) => {
    gana[i] += g / (todos.length - 1);
    for (const l of LUGARES) {
      const celda = ((suma[l][todos[i][l]] ??= {})[todos[j][l]] ??= [0, 0]);
      celda[0] += g;
      celda[1]++;
    }
  };
  for (const [i, j, g] of juegos) {
    anota(i, j, g);
    anota(j, i, 1 - g);
  }
  const cruces = structuredClone(suma);
  for (const l of LUGARES)
    for (const a of Object.keys(suma[l]))
      for (const [b, [g, n]] of Object.entries(suma[l][a]))
        cruces[l][a][b] = g / n;
  return {
    armados: todos
      .map((a, i) => [nombre(a), gana[i]])
      .sort((a, b) => b[1] - a[1]),
    cruces,
  };
}

// También lo importan los hilos de balance.js, que no traen parejas.
if (!isMainThread && workerData.hilos)
  parentPort.postMessage(juegaParejas(workerData));
