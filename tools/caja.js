// En cuántos finales de la bolita un trompo tapa lo que dice la caja (ADR 0036).
// Juega partidas completas, sin forzar nada, y mira desde donde queda la cámara.
//
//   node tools/caja.js        200 partidas por lugar
//   node tools/caja.js 20     las que se digan
//
// En la mitad se toca para adelantar en cuanto se puede: la caja cae antes.
import {
  isMainThread,
  parentPort,
  Worker,
  workerData,
} from "node:worker_threads";
import { arriba, entreVarios } from "../src/dibujo/remate.js";
import { seLee, seVe } from "../src/dibujo/hueco.js";
import { DT } from "../src/fisica/mundo.js";
import { relieveDe } from "../src/fisica/relieve.js";
import { FINAL, adelanta, final, sigueFinal } from "../src/partida/final.js";
import { MANAS, conMana } from "../src/partida/manas.js";
import { PAREJAS } from "../src/partida/parejas.js";
import { anota, partidaDe } from "../src/partida/partida.js";
import { comoAcabaron } from "../src/puntaje.js";
import { VECINOS } from "../src/piezas/trofeos.js";
import { juegan } from "./juega.js";

const PANTALLAS = { "360x640": 360 / 640, "390x844": 390 / 844 };
const NIVELES = ["novato", "aprendiz", "experto"];
const MIO = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const PARTIDAS = 200;
const SEMILLA = 36e6;
// El contorno de tinta (cm), y cuánto se mira después de que cae (s).
const TINTA = 0.4;
const MIRA = 4.5;
const CADA = 0.25;

/** La caja de esta ronda → por pantalla, si se tapa o se sale algo escrito. */
function mira(r, p, quien, cobros, rel, toca) {
  const f = final(r);
  const todo = p.gana !== null;
  let hora = null;
  while (hora !== "remate") {
    if (toca && f.t >= FINAL.atiende) adelanta(f);
    hora = sigueFinal(r, f, DT * 4, todo);
  }
  const mio = r.lados[0].fuera ? r.gana : 0;
  const trompos = r.lados.map((l) => l.trompo).filter((t) => t.dentro);
  const dice = comoAcabaron(r, p, quien, cobros);
  const cajas = Object.values(PANTALLAS).map((aspecto) => {
    const c = entreVarios({
      mio: arriba(r.lados[mio].trompo.pos, rel),
      dice,
      trompos,
      aspecto,
      rel,
    });
    const puesta = c.puesta(c.en());
    const oculta = !seVe(puesta, r.lados[mio].trompo);
    return { puesta, oculta, tapa: 0, sale: 0 };
  });
  for (let t = 0; t < (todo ? MIRA : 1.75); t += CADA) {
    for (const c of cajas) {
      const { tapados, fuera } = seLee(c.puesta, dice, trompos, TINTA);
      c.tapa = Math.max(c.tapa, tapados);
      c.sale = Math.max(c.sale, fuera);
    }
    for (let s = 0; s < CADA; s += DT * 4) sigueFinal(r, f, DT * 4, todo);
  }
  return cajas.map(({ oculta, tapa, sale }) => ({ todo, oculta, tapa, sale }));
}
function una(donde, k) {
  const par = PAREJAS[donde][k % PAREJAS[donde].length];
  const nivel = NIVELES[k % 3];
  const quien = (i) => VECINOS[par[i - 1]];
  const lados = [
    { armado: MIO, mano: nivel },
    ...par.map((q) => ({
      armado: MANAS[q].armado,
      mano: conMana(nivel, MANAS[q], 3),
    })),
  ];
  const p = partidaDe(3, k % 3);
  const rel = relieveDe(donde);
  const out = [];
  while (p.gana === null) {
    const antes = [...p.marcador];
    const { ronda } = juegan(lados, {
      semilla: SEMILLA + k * 10 + out.length,
      abre: p.abre,
      piezas: p.piezas,
      marcador: p.marcador,
      relieve: rel,
    });
    anota(p, ronda);
    const cobros = ronda.marcador.map((n, i) => n - antes[i]);
    out.push(mira(ronda, p, quien, cobros, rel, (k + out.length) % 2));
  }
  return out;
}

if (isMainThread) {
  const n = Number(process.argv[2] ?? PARTIDAS);
  const lugares = Object.keys(PAREJAS).filter((l) => PAREJAS[l].length);
  await Promise.all(
    lugares.map(
      (donde) =>
        new Promise((ok, mal) => {
          const w = new Worker(new URL(import.meta.url), {
            workerData: { donde, n },
          });
          w.on("error", mal);
          w.on("message", (texto) => ok(console.log(texto)));
        }),
    ),
  );
} else {
  const { donde, n } = workerData;
  const finales = Array.from({ length: n }, (_, k) => una(donde, k)).flat();
  const renglones = Object.keys(PANTALLAS).map((pantalla, i) => {
    const de = (todo) => {
      const suyos = finales.map((f) => f[i]).filter((f) => f.todo === todo);
      const parte = (que) => {
        const van = suyos.filter((f) => f[que]).length;
        return `${van} de ${suyos.length} (${((100 * van) / suyos.length).toFixed(1)} %)`;
      };
      return `tapa ${parte("tapa")}, se sale ${parte("sale")}, sin ver el tuyo ${parte("oculta")}`;
    };
    return `${donde} ${pantalla} · partida: ${de(true)} · ronda: ${de(false)}`;
  });
  parentPort.postMessage(renglones.join("\n"));
}
