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
function juegaParejas({ hilo, hilos, rondas, serie }) {
  const todos = armados();
  return parejas().flatMap(([i, j], k) => {
    if (k % hilos !== hilo) return [];
    const [a, b] = [i, j].map((q) => ({ armado: todos[q], mano: "experto" }));
    const semilla = SEMILLA + (serie * parejas().length + k) * TRAMO;
    return [[i, j, duelo(a, b, rondas, semilla).gana]];
  });
}

// → { armados: [[nombre, parte que gana]], cruces: { punta: { a: { b } } } }
export async function campo(rondas, serie = 0) {
  const hilos = Math.max(1, os.availableParallelism());
  const partes = await Promise.all(
    Array.from(
      { length: hilos },
      (_, hilo) =>
        new Promise((ok, mal) => {
          const w = new Worker(new URL(import.meta.url), {
            workerData: { hilo, hilos, rondas, serie },
          });
          w.once("message", ok);
          w.once("error", mal);
        }),
    ),
  );
  return resume(partes.flat());
}

function resume(juegos) {
  const todos = armados();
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

if (!isMainThread) parentPort.postMessage(juegaParejas(workerData));
