// La bolita en la pantalla (ADR 0036): quiénes se juntan, los tres colores, lo que
// se dice, lo que falta por ver y que el duelo no se entere.
import assert from "node:assert/strict";
import test from "node:test";
import { conocido } from "../src/dibujo/rivales/vecinos.js";
import { alPasar, mueca } from "../src/dibujo/rivales/reacciones.js";
import { MANAS, conMana } from "../src/partida/manas.js";
import { partidaDe } from "../src/partida/partida.js";
import { PAREJAS } from "../src/partida/parejas.js";
import { teTocan } from "../src/partida/cuadra.js";
import { pelea } from "../src/pelea.js";
import { COLORES, contrarias, pinta } from "../src/piezas/pinta.js";
import { TINTAS } from "../src/piezas/tintas.js";
import { comoAcabaron, comoSalio, puntaje } from "../src/puntaje.js";
import { seLee } from "../src/dibujo/hueco.js";
import { entreVarios } from "../src/dibujo/remate.js";
import { trompo } from "../src/fisica/cuerpo.js";
import { relieveDe } from "../src/fisica/relieve.js";
import { armar } from "../src/piezas/catalogo.js";
import { aLaVista } from "../src/trompos.js";
import { azar } from "../src/base/rng.js";
import { estorba } from "../src/partida/rapida.js";
import { final, sigueFinal } from "../src/partida/final.js";
import { juegan } from "../tools/juega.js";

const QUIEN = ["Tú", "Chispa", "El Cuete"];
const quien = (i) => QUIEN[i];

test("las parejas son de vecinos que se pueden parar enfrente, y se turnan", () => {
  for (const mana of Object.values(PAREJAS).flat(2))
    assert.equal(conocido(mana)?.mana, mana);
  for (const [i, par] of [...PAREJAS.cancha, PAREJAS.cancha[0]].entries())
    assert.deepEqual(teTocan("cancha", 2, i), par);
  assert.deepEqual(teTocan("azotea", 2, 0), ["paloma", "seno"]);
});
test("donde no hay pareja, sale uno", (t) => {
  const { azotea } = PAREJAS;
  t.after(() => (PAREJAS.azotea = azotea));
  PAREJAS.azotea = [];
  assert.deepEqual(teTocan("azotea", 2, 0), ["paloma"]);
  const r = { enemigos: 2, nivel: "novato", donde: "azotea" };
  assert.equal(estorba(r), "sin-pareja");
  assert.equal(estorba({ ...r, enemigos: 1 }), null);
});

// --- Los colores ------------------------------------------------------------
const lineal = (hex) =>
  [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
const por = (m, v) => m.map((f) => f.reduce((s, k, i) => s + k * v[i], 0));
/** Cómo los ve cada quien (Machado, Oliveira y Fernandes, 2009). */
const VISTAS = {
  normal: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};
const oklab = (rgb) => {
  const lms = por(
    [
      [0.4122214708, 0.5363325363, 0.0514459929],
      [0.2119034982, 0.6806995451, 0.1073969566],
      [0.0883024619, 0.2817188376, 0.6299787005],
    ],
    rgb.map((v) => Math.max(0, v)),
  ).map(Math.cbrt);
  return por(
    [
      [0.2104542553, 0.793617785, -0.0040720468],
      [1.9779984951, -2.428592205, 0.4505937099],
      [0.0259040371, 0.7827717662, -0.808675766],
    ],
    lms,
  );
};
const lejos = (a, b, m) => {
  const [p, q] = [a, b].map((c) => oklab(por(m, lineal(TINTAS[c]))));
  return Math.hypot(...p.map((v, i) => v - q[i]));
};
test("tres colores distintos, también para quien no distingue algunos", () => {
  const r = azar(5);
  const semilla = () => Math.floor(r() * 1e9);
  for (const colores of COLORES)
    for (let k = 0; k < 40; k++) {
      const mia = { ...pinta(1), colores };
      const bases = [mia, ...contrarias(mia, semilla)].map(
        (p) => p.colores.base,
      );
      for (const [como, m] of Object.entries(VISTAS))
        for (const [i, j] of [
          [0, 1],
          [0, 2],
          [1, 2],
        ]) {
          const d = lejos(bases[i], bases[j], m);
          assert.ok(d > 0.17, `${bases[i]} y ${bases[j]}, ${como}: ${d}`);
        }
    }
});

// --- Lo que se dice ---------------------------------------------------------
test("cada salida dice quién sacó a quién", () => {
  const dice = (lado, saco, motivo = "detenido") =>
    comoSalio({ lado, saco, motivo }, quien);
  assert.equal(dice(1, 0), "¡Sacaste a Chispa!");
  assert.equal(dice(2, 1), "Chispa sacó a El Cuete");
  assert.equal(dice(2, null), "El Cuete se paró solo");
  assert.equal(dice(0, 1), "Te sacó Chispa");
  assert.equal(dice(0, null), "Te paraste solo");
});
test("la caja dice quién quedó girando y quién cobró", () => {
  const caja = (gana, cobros, p = partidaDe(3, 0)) =>
    comoAcabaron({ gana }, p, quien, cobros);
  const mia = caja(0, [2, 0, 0]);
  assert.ok(mia.gano && !mia.todo);
  assert.deepEqual(mia.pie, ["Tú +2"]);
  const mirona = caja(2, [0, 1, 0]);
  assert.ok(!mirona.gano);
  assert.deepEqual(mirona.pie, [
    "El Cuete quedó girando",
    "pero no sacó a nadie",
    "Chispa +1",
  ]);
  const yo = caja(0, [0, 1, 0]);
  assert.ok(!yo.gano, "quedar girando sin sacar no prende el cerillo");
  assert.deepEqual(yo.pie, ["Pero no sacaste a nadie", "Chispa +1"]);
  // Quien ganó la partida pudo haber salido ya de la ronda.
  const p = { ...partidaDe(3, 0), gana: 1, marcador: [1, 3, 2] };
  const fin = caja(2, [0, 1, 0], p);
  assert.ok(fin.todo && !fin.gano);
  assert.deepEqual(fin.pie, ["Chispa 3", "El Cuete 2 · Tú 1"]);
});
test("de 0 a 3 en una ronda es barrida, y se dice de quién", () => {
  const caja = (gana, marcador, cobros) =>
    comoAcabaron(
      { gana },
      { ...partidaDe(3, 0), gana, marcador },
      quien,
      cobros,
    );
  const mia = caja(0, [3, 0, 1], [3, 0, 0]);
  assert.deepEqual(mia.titulo, ["¡Barrida!"]);
  assert.deepEqual(mia.pie, ["Tú 3", "El Cuete 1 · Chispa 0"]);
  const suya = caja(1, [1, 3, 0], [0, 3, 0]);
  assert.deepEqual(suya.titulo, ["Será a", "la otra"]);
  assert.deepEqual(suya.pie, ["Chispa barrió", "Tú 1 · El Cuete 0"]);
  assert.deepEqual(caja(0, [3, 0, 0], [2, 0, 0]).titulo, [
    "¡Te la",
    "llevaste!",
  ]);
});
test("cada punto prende su cerillo una vez, y el de quedar espera", () => {
  const [dichos, puestos, suenan] = [[], [], []];
  const s = puntaje({
    oido: { suena: (q) => suenan.push(q.como) },
    quien,
    avisa: (texto, _, ademas) => dichos.push([texto, ademas]),
    pon: (lleva) => puestos.push([...lleva]),
  });
  const r = { mundo: { t: 5 } };
  s.empieza([1, 0, 0]);
  s.oye(r, { que: "fuera", lado: 1, motivo: "detenido", saco: 0 });
  assert.ok(s.habla(r), "nadie le quita la palabra");
  s.oye(r, { que: "punto", lado: 0, motivo: "saca", a: 1, lleva: 2 });
  assert.deepEqual(dichos.at(-1), ["¡Sacaste a Chispa!", "Llevas 2 de 3."]);
  assert.deepEqual(puestos.at(-1), [2, 0, 0]);
  s.oye(r, { que: "punto", lado: 0, motivo: "queda", a: null, lleva: 3 });
  assert.deepEqual(puestos.at(-1), [2, 0, 0]);
  s.cierra();
  s.cierra(true);
  assert.deepEqual(puestos.at(-1), [3, 0, 0]);
  assert.deepEqual(suenan, ["mio", "mio"]);
  assert.deepEqual(s.cobros(), [2, 0, 0]);
});
test("el sacado pone cara de perder; quien lo sacó, de ganar", () => {
  const s = { que: "fuera", lado: 1, saco: 2 };
  assert.equal(alPasar(s, 2).cual, "gana");
  assert.equal(alPasar(s, 1), null);
  assert.equal(mueca(0, null, undefined, false, 1, true), "pierde");
  assert.equal(mueca(0, 2, undefined, false, 2), "gana");
  const ajeno = { que: "golpe", golpe: { a: 0, b: 1, fuerza: 9000 } };
  assert.equal(alPasar(ajeno, 2), null, "lo de otros no le duele");
});

// --- La pelea de tres -------------------------------------------------------
const nada = () =>
  new Proxy(() => nada(), {
    get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nada()),
  });
const armado = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
function unaPelea(semilla, on) {
  const cobros = [];
  const par = ["chispa", "cuete"];
  const fases = [];
  const reto = pelea({
    vista: nada(),
    oido: nada(),
    tablero: nada(),
    rival: quien,
    rand: azar(semilla),
    equipo: [armado, ...par.map((q) => MANAS[q].armado)],
    suMano: (i) => conMana("aprendiz", MANAS[par[i - 1]], 3),
    zurda: () => false,
    relieve: () => undefined,
    escribe: () => {},
    avisa: () => {},
    ponFase: (f) => fases.push(f),
    raja: () => {},
    cobra: () => cobros.push("cobra"),
    anotada: () => cobros.push("anota"),
    luego: () => fases.push("luego"),
    ...on,
  });
  return { reto, cobros, fases };
}
/** Juega sola hasta que acabe la ronda. → cuánto tardó lo que faltaba sin ti (s) */
function corre(reto, aprisa) {
  let espera = 0;
  for (let i = 0; i < 60 * 90 && reto.ronda().gana === null; i++) {
    reto.avanza("juega", 1 / 60);
    if (reto.meSacaron()) espera += 1 / 60;
    if (aprisa) reto.apura();
  }
  return espera;
}
const jala = { jalon: 0.1, fuerza: 0.5 };
/** Lo que queda de una ronda. */
const deja = (reto) => {
  const { gana, fuera, marcador, mundo } = reto.ronda();
  return { gana, fuera, marcador, t: mundo.t };
};
test("apurar lo que falta no cambia en qué acaba", () => {
  let vistas = 0;
  for (let s = 0; s < 16; s++) {
    const [normal, aprisa] = [false, true].map((si) => {
      const { reto } = unaPelea(s);
      reto.otraVez({ abre: 0 });
      reto.lanzoYo(jala);
      return { espera: corre(reto, si), queda: deja(reto) };
    });
    assert.deepEqual(aprisa.queda, normal.queda, `semilla ${s}`);
    if (normal.espera < 2) continue;
    vistas++;
    assert.ok(aprisa.espera < 0.6 + normal.espera / 2, `${s}`);
  }
  assert.ok(vistas > 1, `solo ${vistas} con algo que apurar`);
});
test("con tres también se anota cada ronda y se cobra una vez, al decidirse", () => {
  const { reto, cobros, fases } = unaPelea(3);
  reto.otraVez();
  for (let i = 0; i < 60 * 400 && reto.partida().gana === null; i++) {
    if (fases.at(-1) === "lanza") reto.lanzoYo(jala);
    reto.avanza(fases.at(-1), 1 / 30);
  }
  assert.notEqual(reto.partida().gana, null);
  assert.equal(Math.max(...reto.partida().marcador), 3);
  for (let i = 0; i < 90; i++) reto.avanza("acabo", 1 / 30);
  assert.ok(fases.includes("luego"));
  assert.equal(cobros.at(-1), "cobra");
  assert.ok(cobros.slice(0, -1).every((q) => q === "anota"));
});
test("abre cualquiera de los tres y lanzan todos, en orden", () => {
  for (const abre of [0, 1, 2]) {
    const { reto } = unaPelea(1);
    reto.otraVez({ abre });
    const orden = [];
    if (!abre) reto.lanzoYo(jala);
    for (let i = 0; i < 60 * 12 && orden.length < 3; i++) {
      reto.ronda().lados.forEach((l, k) => {
        if (l.lanzado && !orden.includes(k)) orden.push(k);
      });
      reto.avanza("juega", 1 / 60);
    }
    assert.deepEqual(
      orden,
      [0, 1, 2].map((k) => (abre + k) % 3),
    );
  }
});
test("la cámara suelta poco a poco a quien salió", () => {
  const lado = (x, fuera = null) => ({
    lanzado: true,
    pica: null,
    fuera,
    trompo: { pos: { x, y: 2, z: 0 } },
  });
  const donde = { x: 20, y: 0, z: 0 };
  const r = { lados: [lado(-4), lado(4), lado(20, { donde })] };
  const orilla = (s) => Math.max(...aLaVista(r, [0, 0, s]).map((p) => p.x));
  assert.equal(orilla(0), 20, "no brinca al salir");
  let antes = 20;
  for (let s = 0.05; s < 1.3; s += 0.05) {
    const x = orilla(s);
    assert.ok(x <= antes && antes - x < 2.5, `${s}: ${antes} → ${x}`);
    antes = x;
  }
  assert.equal(antes, 4);
  r.lados[1].lanzado = false;
  assert.deepEqual(aLaVista(r, [0, 0, 0]), [], "faltan: se ve todo el ruedo");
});

// --- La caja ----------------------------------------------------------------
/** Un trompo ahí; acostado, hacia ese lado. */
function parado([x, z], lado = null) {
  const t = trompo(armar(armado));
  t.pos = { x, y: 2 + (x * x + z * z) / 200, z };
  if (lado !== null) t.eje = { x: Math.cos(lado), y: 0.1, z: Math.sin(lado) };
  return t;
}
const DICE = comoAcabaron({ gana: 2 }, partidaDe(3, 0), quien, [0, 1, 0]);
test("ningún trompo tapa lo que dice la caja, caigan donde caigan", () => {
  const r = azar(8);
  for (const lugar of ["patio", "carpinteria"])
    for (const aspecto of [360 / 640, 390 / 844, 844 / 390])
      for (let k = 0; k < 12; k++) {
        const trompos = [null, r() * 6, r() * 6].map((lado) => {
          const [a, q] = [r() * 2 * Math.PI, 24 * Math.sqrt(r())];
          return parado([q * Math.cos(a), q * Math.sin(a)], lado);
        });
        const mio = trompos[0].pos;
        const rel = relieveDe(lugar);
        const c = entreVarios({ mio, dice: DICE, trompos, aspecto, rel });
        const ve = seLee(c.puesta(c.en()), DICE, trompos);
        const donde = `${lugar} ${aspecto} ${k}`;
        assert.deepEqual(ve, { tapados: 0, fuera: 0 }, donde);
      }
});
test("sí se nota cuando uno queda enfrente", () => {
  const trompos = [parado([0, 0]), parado([12, 9], 0), parado([-15, 0], 1)];
  const c = entreVarios({
    mio: trompos[0].pos,
    dice: DICE,
    trompos,
    aspecto: 360 / 640,
    rel: relieveDe("patio"),
  });
  assert.ok(seLee(c.puesta({ x: 12, z: 5 }), DICE, trompos).tapados > 0);
  // Y el bordo también tapa, si cae hasta adelante.
  assert.ok(seLee(c.puesta({ x: 0, z: 25 }), DICE, []).tapados > 0);
  assert.equal(seLee(c.puesta({ x: 0, z: 0 }), DICE, []).tapados, 0);
});
test("al caer la caja, los tres se quedan en su lugar; en el duelo, no se tocan", () => {
  const acaba = (n) => {
    const quienes = Array.from({ length: n }, () => ({
      armado,
      mano: "experto",
    }));
    const { ronda } = juegan(quienes, { semilla: 4 });
    const f = final(ronda);
    for (let i = 0; i < 90; i++) sigueFinal(ronda, f, 1 / 60, true);
    return { ronda, f };
  };
  const { ronda, f } = acaba(3);
  const donde = () => ronda.lados.map(({ trompo: { pos } }) => [pos.x, pos.z]);
  const antes = donde();
  for (let i = 0; i < 120; i++) sigueFinal(ronda, f, 1 / 60, true);
  assert.deepEqual(donde(), antes);
  assert.equal(acaba(2).f.quietos, undefined);
});
