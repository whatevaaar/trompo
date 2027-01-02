// Situaciones para medir una pieza (ADR 0037): sola, en una jugada contra el
// trompo común y en una ronda completa. Cada una da sus cifras con su semilla.
import { azar, rango } from "../src/base/rng.js";
import { vec } from "../src/base/vec.js";
import { giro, inclina, trompo } from "../src/fisica/cuerpo.js";
import { DT, alturaPiso, detenido, mundo, paso } from "../src/fisica/mundo.js";
import { armados, armar } from "../src/piezas/catalogo.js";
import { embiste } from "../src/partida/embestida.js";
import { giroNominal, lanza, puesto } from "../src/partida/lanzar.js";
import { MANOS } from "../src/partida/manos.js";
import { pica } from "../src/partida/picada.js";
import { avanza, ronda } from "../src/partida/ronda.js";
import { juega } from "./juega.js";

/** La de siempre en cada lugar: se cambia una sola y lo demás queda igual. */
export const COMUN = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const SEMILLA = { solo: 21e6, choque: 22e6, ronda: 23e6 };
// Desde qué inclinación (rad) se ve que se tambalea.
const LADEADO = 0.25;
// Lo que camina solo se mide en este rato (s): ya cayó y todavía le sobra giro.
const PASEA = [1, 9];
// Una jugada suelta: a qué distancia empiezan (cm), qué tan rápido van (cm/s), con
// qué parte de un buen giro, y el error al picar (cm).
const SUELTA = { lejos: [8, 14], van: [0, 12], queda: [0.6, 0.9], tino: 1 };
// Cuánto dura a lo más, y cuánto después del golpe se ve lo ladeado y lo corrido (s).
const MIDE = { tope: 2.2, ladea: 0.15, corre: 0.6 };
// En la ronda, a cuánto del golpe (s) se ve cuánto lo movió.
const MUEVE = 0.5;

/** Un buen jalón, solo en el ruedo: cuánto baila (s), cuánto camina (cm en 8 s) y
 * cuánto rato anda ladeado (s). */
export function solo(armado, k) {
  const rand = azar(SEMILLA.solo + k);
  const t = trompo(armar(armado));
  const [a, r] = [rand() * 2 * Math.PI, rand() * 12];
  const tiro = {
    x: r * Math.cos(a),
    z: r * Math.sin(a),
    fuerza: rango(rand, [0.5, 1]),
    jalon: rango(rand, [0.4, 0.7]),
    mano: 1,
    ladeo: rand() * 2 * Math.PI,
  };
  lanza(t, tiro, puesto(0, 1));
  const m = mundo([t]);
  let [camina, ladeado] = [0, 0];
  while (!detenido(t)) {
    const { x, z } = t.pos;
    paso(m);
    if (m.t > PASEA[0] && m.t < PASEA[1])
      camina += Math.hypot(t.pos.x - x, t.pos.z - z);
    if (inclina(t) > LADEADO) ladeado += DT;
  }
  return { baila: m.t, camina, ladeado };
}

function pon(l, x, rand) {
  const t = l.trompo;
  const [a, v] = [rand() * 2 * Math.PI, rango(rand, SUELTA.van)];
  t.pos = vec(x, alturaPiso(x, 0) + t.forma.cm, 0);
  t.vel = vec(v * Math.cos(a), 0, v * Math.sin(a));
  const queda = giroNominal(t) * rango(rand, SUELTA.queda);
  t.L = vec(0, queda * t.forma.giro, 0);
  t.dentro = l.lanzado = true;
}
const SUYAS = new Set(["embestida", "picada"]);
const TOCAN = new Set(["acierta", "rebota"]);
/** `a` le hace algo a `b`, que no contesta o ya está plantado. → null si no le dio. */
function choque(a, b, hace, clavado, k) {
  const rand = azar(SEMILLA.choque + k);
  const r = ronda(a, b);
  const x = -rango(rand, SUELTA.lejos) / 2;
  r.lados.forEach((l, i) => pon(l, i ? -x : x, rand));
  const [ta, tb] = r.lados.map((l) => l.trompo);
  r.lados[1].aprieta = clavado;
  const chueco = () => rango(rand, [-SUELTA.tino, SUELTA.tino]);
  if (hace === "embiste") embiste(r, 0, { x: -x, z: 0 }, 1);
  else pica(r, 0, -x + chueco(), chueco());
  let toco = null;
  const marcas = [0, 0];
  let [rapidez, ladea, sale] = [0, 0, 0];
  while (r.mundo.t < (toco ? toco.t + MIDE.corre : MIDE.tope)) {
    if (r.gana !== null) break;
    const va = { x: tb.pos.x, z: tb.pos.z, ang: inclina(tb), w: giro(tb) };
    avanza(r, (s) => {
      if (s.que === "marca" || s.que === "rompe") marcas[s.lado]++;
      if (s.que === "embestida" && s.como === "sale")
        rapidez = Math.hypot(ta.vel.x, ta.vel.z);
      if (SUYAS.has(s.que) && TOCAN.has(s.como))
        toco ??= { t: r.mundo.t, ...va };
    });
    if (toco && Math.abs(r.mundo.t - toco.t - MIDE.ladea) < DT / 2) {
      ladea = inclina(tb) - toco.ang;
      sale = inclina(ta);
    }
  }
  if (!toco) return null;
  return {
    rapidez,
    ladea,
    sale,
    corre: Math.hypot(tb.pos.x - toco.x, tb.pos.z - toco.z),
    queda: giro(tb) / toco.w,
    marca: marcas[1],
    semarca: marcas[0],
  };
}

/** Un ángulo entre -π y π. */
const vuelta = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Una ronda completa contra cualquiera de los 27, entre expertos: lo que alcanza
 * a ver quien la juega. Lo que pasa por golpe va como [suma, cuántos]. */
export function enRonda(armado, k, { mano = MANOS.experto, contra } = {}) {
  const todos = armados();
  const n = todos.length;
  const cuenta = { junto: 0, camina: 0, ladeado: 0, inclina: 0, cabecea: 0 };
  // Hacia dónde estaba ladeado en el paso anterior (rad).
  let rumbo = 0;
  const sale = [0, 0];
  const empuja = [0, 0];
  const mueven = [0, 0];
  const golpea = [0, 0];
  const golpean = [0, 0];
  let antes = [0, 0].map(() => ({ x: 0, z: 0 }));
  const marcas = [0, 0];
  let picadas = 0;
  const anota = (par, x) => {
    par[0] += x;
    par[1]++;
  };
  // Los golpes de los que falta ver a dónde fue a dar.
  let faltan = [];
  const j = juega(
    { armado, mano },
    { armado: contra ?? todos[k % n], mano: MANOS.experto },
    {
      semilla: SEMILLA.ronda + k,
      // Cada rival, abriendo los dos.
      abre: Math.floor(k / n) % 2,
      pasa(r, s) {
        if (s.que === "marca" || s.que === "rompe") marcas[s.lado]++;
        if (s.que === "picada" && s.como === "acierta" && s.a === 0) picadas++;
        if (s.que !== "embestida") return;
        if (s.como === "sale" && s.lado === 0) {
          const { vel } = r.lados[0].trompo;
          anota(sale, Math.hypot(vel.x, vel.z));
        }
        if (s.como !== "acierta") return;
        const t = r.lados[s.a].trompo;
        const par = s.lado === 0 ? empuja : mueven;
        const v = antes[s.a];
        anota(
          s.lado === 0 ? golpea : golpean,
          Math.hypot(t.vel.x - v.x, t.vel.z - v.z),
        );
        faltan.push({ t, par, x: t.pos.x, z: t.pos.z, ya: r.mundo.t + MUEVE });
      },
      mira(r) {
        antes = r.lados.map((l) => l.trompo.vel);
        const llegan = faltan.filter((f) => r.mundo.t >= f.ya);
        for (const { t, par, x, z } of llegan)
          anota(par, Math.hypot(t.pos.x - x, t.pos.z - z));
        if (llegan.length) faltan = faltan.filter((f) => !llegan.includes(f));
        if (!r.lados.every((l) => l.lanzado)) return;
        const { trompo: t, embiste, pica } = r.lados[0];
        cuenta.junto += DT;
        // Lo que camina solo: sin contar sus embestidas ni su picada.
        if (!embiste && !pica)
          cuenta.camina += Math.hypot(t.vel.x, t.vel.z) * DT;
        if (inclina(t) > LADEADO) cuenta.ladeado += DT;
        cuenta.inclina += inclina(t) * DT;
        const va = Math.atan2(t.eje.z, t.eje.x);
        if (inclina(t) > LADEADO)
          cuenta.cabecea += Math.abs(vuelta(va - rumbo)) / (2 * Math.PI);
        rumbo = va;
      },
    },
  );
  return {
    gana: [Number(j.gana === 0), 1],
    dura: [j.dura, 1],
    camina: [cuenta.camina, cuenta.junto],
    ladeado: [cuenta.ladeado, cuenta.junto],
    inclina: [cuenta.inclina, cuenta.junto],
    cabecea: [cuenta.cabecea, cuenta.ladeado],
    sale,
    empuja,
    mueven,
    golpea,
    golpean,
    da: [marcas[1], 1],
    recibe: [marcas[0], 1],
    pican: [picadas, 1],
  };
}

/** Todas, por su nombre: (armado, k, opciones) → cifras, o null si no salió. */
export const SITUACIONES = {
  solo,
  embiste: (a, k) => choque(a, COMUN, "embiste", false, k),
  recibe: (a, k) => choque(COMUN, a, "embiste", false, k),
  plantado: (a, k) => choque(COMUN, a, "embiste", true, k),
  pica: (a, k) => choque(a, COMUN, "pica", false, k),
  picado: (a, k) => choque(COMUN, a, "pica", false, k),
  clavado: (a, k) => choque(COMUN, a, "pica", true, k),
  ronda: enRonda,
};
