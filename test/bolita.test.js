// La bolita (ADR 0035): reglas y manos con dos, tres y cuatro lados. Cuánto gana
// cada quien lo mide el balance.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { menos, unidad, vec } from "../src/base/vec.js";
import { giro, inclina, ladea, ponGiro } from "../src/fisica/cuerpo.js";
import { DT, alturaPiso } from "../src/fisica/mundo.js";
import {
  BARRANCO,
  LOMAS,
  alturaFilo,
  relieveDe,
} from "../src/fisica/relieve.js";
import {
  ATIENDE,
  CALMA,
  atiende,
  calma,
  esParaEl,
} from "../src/partida/atiende.js";
import { CAIDA, caidos } from "../src/partida/caida.js";
import { ROTA } from "../src/partida/dano.js";
import { embiste } from "../src/partida/embestida.js";
import { final, sigueFinal, suenaEnFinal } from "../src/partida/final.js";
import { FUERA, detenidos, llegada } from "../src/partida/fuera.js";
import { giroNominal, puesto } from "../src/partida/lanzar.js";
import { CAMINO, camino } from "../src/partida/lomas.js";
import { MANOS, piensa } from "../src/partida/manos.js";
import { anota, partidaDe } from "../src/partida/partida.js";
import { PICADA, pica } from "../src/partida/picada.js";
import { apunta } from "../src/partida/punteria.js";
import { otros, rival, tocado } from "../src/partida/rival.js";
import { avanza, rondaDe, tira, turnos } from "../src/partida/ronda.js";
import { azar } from "../src/base/rng.js";
import { juega, juegan } from "../tools/juega.js";
import { quien } from "../tools/manas.js";

const A = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const TIRO = { x: 0, z: 0, fuerza: 0.5, jalon: 0.6, mano: 1, ladeo: 0 };
const DERECHA = { x: 1, z: 0 };
/** De pie y girando en esos lugares [x, z]. */
function enMesa(lugares, relieve) {
  const r = rondaDe(
    lugares.map(() => A),
    undefined,
    relieve,
  );
  r.lados.forEach((l, i) => {
    const [x, z] = lugares[i];
    const { trompo: t } = l;
    t.pos = vec(x, alturaPiso(x, z, relieve) + t.forma.cm, z);
    t.L = vec(0, giroNominal(t) * t.forma.giro, 0);
    t.dentro = l.lanzado = true;
  });
  return r;
}
/** Avanza s segundos. → los sucesos de esas clases. */
function corre(r, s, ...clases) {
  const out = [];
  for (let i = 0; i < s / DT; i++)
    avanza(r, (q) => clases.includes(q.que) && out.push(q));
  return out;
}
const TRES = [
  [-10, 0],
  [10, 0],
  [0, 14],
];
const para = (r, i) => ponGiro(r.lados[i].trompo, 0);

test("los duelos salen idénticos a los de antes de la bolita", () => {
  // Jugados con el código del #39: cada vecino en cada lugar. Si cambias la
  // física o las manos a propósito, estas cifras cambian: vuelve a escribirlas.
  const ANTES = JSON.parse(
    fs.readFileSync(new URL("./duelos.json", import.meta.url), "utf8"),
  );
  Object.entries(ANTES).forEach(([caso, antes], n) => {
    const [id, nivel, lugar] = caso.split(" ");
    const k = n % 4;
    const lados = [quien(`${nivel}+${id}`), quien(k % 2 ? "experto" : nivel)];
    if (Math.floor(n / 4) % 2) lados.reverse();
    const como = { semilla: 35000 + n, abre: k % 2 };
    const j = juega(...lados, { ...como, relieve: relieveDe(lugar) });
    const [a, b] = j.ronda.lados.map((l) => l.trompo);
    const suyo = [a.pos.x, b.pos.z, a.L.y];
    assert.deepEqual(
      [j.gana, j.motivo, j.golpes, j.sucesos.length, j.t, ...suyo],
      antes,
      caso,
    );
  });
});

test("lanzan repartidos alrededor: el 0 desde la cámara y, con dos, de frente", () => {
  assert.deepEqual(
    [puesto(0, 2), puesto(1, 2)],
    [
      { x: 0, z: 1 },
      { x: 0, z: -1 },
    ],
  );
  for (const n of [2, 3, 4]) {
    assert.deepEqual(puesto(0, n), { x: 0, z: 1 });
    const r = rondaDe(Array(n).fill(A));
    for (let i = 0; i < n; i++) tira(r, i, TIRO);
    const lejos = r.lados.map(({ trompo: { pos } }, i) => {
      const o = r.lados[(i + 1) % n].trompo.pos;
      return Math.hypot(pos.x - o.x, pos.z - o.z);
    });
    for (const d of lejos) assert.ok(Math.abs(d - lejos[0]) < 1e-9);
  }
});
test("abre uno y los demás siguen en orden", () => {
  assert.deepEqual(turnos(0, 2), [0, 1]);
  assert.deepEqual(turnos(1, 2), [1, 0]);
  assert.deepEqual(turnos(2, 3), [2, 0, 1]);
  assert.deepEqual(turnos(1, 4), [1, 2, 3, 0]);
});

test("quien se detiene queda fuera, la ronda sigue y gana el último que gira", () => {
  const r = enMesa(TRES);
  para(r, 1);
  const [s, ...mas] = corre(r, DT, "fuera");
  assert.equal(mas.length, 0);
  assert.deepEqual([s.lado, s.motivo, s.puesto], [1, "detenido", 3]);
  assert.ok(Math.abs(s.donde.x - 10) < 0.1);
  assert.equal(r.gana, null);
  assert.deepEqual(llegada(r), []);
  assert.deepEqual(otros(r, 0), [2]);
  para(r, 0);
  // El último no avisa: ahí acaba.
  assert.deepEqual(corre(r, DT, "fuera"), []);
  assert.deepEqual([r.gana, r.motivo], [2, "detenido"]);
  assert.deepEqual(llegada(r), [2, 0, 1]);
});
test("mientras falte alguien por lanzar, nadie pierde por detenerse", () => {
  const r = enMesa(TRES);
  r.lados[2].lanzado = r.lados[2].trompo.dentro = false;
  para(r, 0);
  corre(r, 3 * DT);
  assert.deepEqual(r.fuera, []);
  assert.deepEqual(detenidos(r), []);
});
test("el que salió se acuesta y deja la mesa libre", () => {
  const r = enMesa(TRES);
  const { trompo: t } = r.lados[1];
  r.lados[1].aprieta = true;
  corre(r, 0.1);
  para(r, 1);
  corre(r, FUERA.retira - 0.05);
  assert.ok(t.dentro, "todavía se ve caer");
  assert.ok(inclina(t) > 1, "ya está acostado");
  assert.deepEqual([t.ancla, r.lados[1].planta], [1, 0], "no estorba clavado");
  assert.ok(!embiste(r, 1, DERECHA, 1) && !pica(r, 1, 0, 0));
  corre(r, 0.1);
  assert.ok(!t.dentro);
  const golpes = corre(r, 0.5, "golpe");
  assert.ok(golpes.every((g) => g.golpe.a !== 1 && g.golpe.b !== 1));
});
test("romperse saca a uno; si quedan dos, nadie gana todavía", () => {
  const r = enMesa(TRES);
  const [a, b] = r.lados;
  b.piezas.cabeza = ROTA - 1;
  a.trompo.pos = { ...b.trompo.pos, y: b.trompo.pos.y + 8 };
  a.trompo.vel = vec(0, -400, 0);
  const s = corre(r, 0.1, "rompe", "fuera");
  assert.deepEqual(
    s.map((q) => [q.que, q.lado]),
    [
      ["rompe", 1],
      ["fuera", 1],
    ],
  );
  assert.equal(s[1].motivo, "rotura");
  assert.equal(r.gana, null);
  // Ya fuera, los golpes no lo siguen gastando ni gastan a nadie.
  const piezas = structuredClone(r.lados.map((l) => l.piezas));
  a.trompo.pos = { ...b.trompo.pos, y: b.trompo.pos.y + 8 };
  a.trompo.vel = vec(0, -400, 0);
  a.respiro = b.respiro = 0;
  assert.ok(corre(r, 0.1, "golpe").length);
  assert.deepEqual(
    r.lados.map((l) => l.piezas),
    piezas,
  );
});
test("quien se cae queda fuera, sigue cayendo y no estorba", () => {
  const r = enMesa(TRES, BARRANCO);
  const { trompo: t } = r.lados[2];
  t.pos = vec(0, alturaFilo(BARRANCO) - CAIDA.hunde - 1, 30);
  const s = corre(r, DT, "caida", "fuera");
  assert.deepEqual(
    s.map((q) => q.que),
    ["caida", "fuera"],
  );
  assert.deepEqual([s[1].lado, s[1].motivo, r.gana], [2, "caida", null]);
  assert.ok(t.dentro);
  corre(r, 0.8);
  assert.ok(!t.dentro, "llegó abajo");
  assert.equal(r.gana, null);
});
test("empates en el mismo paso: sale antes el que gira menos, y siempre gana uno", () => {
  for (const n of [2, 3, 4]) {
    const r = enMesa([...TRES, [0, -14]].slice(0, n));
    const giros = [3, 9, 1, 6].slice(0, n);
    giros.forEach((w, i) => ponGiro(r.lados[i].trompo, w));
    avanza(r);
    const orden = giros.map((_, i) => i).sort((a, b) => giros[b] - giros[a]);
    assert.equal(r.gana, orden[0]);
    assert.deepEqual(llegada(r), orden);
  }
  // Iguales hasta el último decimal: también.
  const r = enMesa(TRES);
  for (const i of [0, 1, 2]) para(r, i);
  avanza(r);
  assert.deepEqual(llegada(r).toSorted(), [0, 1, 2]);
});
test("si se caen todos a la vez, gana el que iba más arriba", () => {
  const r = enMesa(TRES, BARRANCO);
  const y = alturaFilo(BARRANCO) - CAIDA.hunde - 1;
  r.lados.forEach(({ trompo: t }, i) => {
    const [x, z] = TRES[i];
    const k = 30 / Math.hypot(x, z);
    t.pos = vec(k * x, y - [1, 3, 2][i], k * z);
  });
  assert.deepEqual(caidos(r), [1, 2, 0]);
  avanza(r);
  assert.deepEqual([r.gana, r.motivo], [0, "caida"]);
  assert.deepEqual(llegada(r), [0, 2, 1]);
});

test("la embestida le cuenta a quien golpea, aunque no iba por él", () => {
  const r = enMesa([
    [-10, 0],
    [14, 0],
    [0, 0],
  ]);
  r.lados[0].mente.atiende = 1;
  const antes = inclina(r.lados[1].trompo);
  embiste(r, 0, DERECHA, 1);
  const s = corre(r, 0.3, "embestida").at(-1);
  assert.deepEqual([s.lado, s.como, s.a], [0, "acierta", 2]);
  assert.equal(r.lados[2].encajo.de, 0);
  assert.equal(r.lados[1].encajo, null);
  assert.ok(inclina(r.lados[2].trompo) > antes + 0.1);
});
test("plantarse contesta a quien de veras lo embiste", () => {
  for (const [de, tarde] of [
    [0, false],
    [2, false],
    [2, true],
  ]) {
    const r = enMesa([
      [-12, 0],
      [0, 0],
      [12, 0],
    ]);
    r.lados[1].aprieta = !tarde;
    embiste(r, de, { x: de ? -1 : 1, z: 0 }, 1);
    const s = [];
    for (let i = 0; i < 0.35 / DT; i++) {
      avanza(r, (q) => q.que === "embestida" && s.push(q));
      if (r.lados[1].encajo) r.lados[1].aprieta = true;
    }
    const q = s.at(-1);
    assert.deepEqual([q.lado, q.como, q.a], [de, "rebota", 1]);
    const otro = 2 - de;
    assert.ok(
      inclina(r.lados[de].trompo) > inclina(r.lados[otro].trompo) + 0.2,
    );
  }
});
test("la picada lastima a quien le cae, y a nadie más", () => {
  const r = enMesa([
    [-12, 0],
    [12, 0],
    [0, 0],
  ]);
  r.lados[0].mente.atiende = 1;
  r.lados[2].aprieta = true;
  const gira = r.lados.map((l) => giro(l.trompo));
  assert.ok(pica(r, 0, 0, 0));
  const s = corre(r, PICADA.aviso + PICADA.vuela + 0.15, "picada").at(-1);
  assert.deepEqual([s.como, s.a], ["acierta", 2]);
  const queda = r.lados.map((l, i) => giro(l.trompo) / gira[i]);
  assert.ok(queda[2] < 0.7 && queda[1] > 0.9, `${queda}`);
});
test("si tocó a dos, cuenta con quien chocó más fuerte", () => {
  const r = enMesa(TRES);
  const g = (a, b, fuerza) => ({ a, b, fuerza });
  r.mundo.golpes = [g(0, 1, 30), g(2, 0, 20), g(2, 0, 25), g(1, 2, 99)];
  assert.deepEqual(tocado(r, 0), { lado: 2, fuerza: 45 });
  r.mundo.golpes = [g(1, 2, 99)];
  assert.equal(tocado(r, 0), null);
});

const { experto } = MANOS;
test("una mano atiende al más cercano, y se queda un rato con él", () => {
  const r = enMesa([
    [0, 0],
    [8, 0],
    [-14, 0],
  ]);
  atiende(r, 0, experto);
  assert.equal(rival(r, 0), 1);
  r.lados[1].trompo.pos.x = 20;
  atiende(r, 0, experto);
  assert.equal(rival(r, 0), 1, "no brinca luego luego");
  r.mundo.t += ATIENDE.dura;
  atiende(r, 0, experto);
  assert.equal(rival(r, 0), 2);
  // Por poquito no cambia.
  r.lados[1].trompo.pos.x = 14 - ATIENDE.terco / 2;
  r.mundo.t += ATIENDE.dura;
  atiende(r, 0, experto);
  assert.equal(rival(r, 0), 2);
  // Si sale, sí: en ese momento.
  para(r, 2);
  avanza(r);
  assert.equal(rival(r, 0), 1);
});
test("le tientan el que se tambalea, el rajado, el que le avisa y el de su maña", () => {
  const escoge = (pon, mano = experto) => {
    const r = enMesa([
      [0, 0],
      [9, 0],
      [-11, 0],
    ]);
    pon(r, r.lados[2]);
    atiende(r, 0, mano);
    return rival(r, 0);
  };
  assert.equal(
    escoge(() => {}),
    1,
  );
  assert.equal(
    escoge((_, l) => ladea(l.trompo, vec(0, 0, 1), 0.5)),
    2,
  );
  assert.equal(
    escoge((_, l) => (l.piezas.cuerpo = ROTA - 1)),
    2,
  );
  assert.equal(
    escoge((r) => embiste(r, 2, DERECHA, 1)),
    2,
  );
  assert.equal(
    escoge((r) => embiste(r, 2, { x: -1, z: 0 }, 1)),
    1,
    "no va para él",
  );
  const clavado = (_, l) => (l.planta = 1);
  assert.equal(escoge(clavado), 1);
  assert.equal(escoge(clavado, { ...experto, coraje: 4 }), 2);
});
test("de qué lado está cada quien no cuenta: nadie se alía contra la persona", () => {
  // La misma mesa vista desde cada puesto: todos escogen igual.
  const mesas = [
    [
      [0, 0],
      [8, 3],
      [-9, 2],
    ],
    [
      [3, 1],
      [-6, 5],
      [2, -7],
    ],
  ];
  for (const mesa of mesas)
    for (const gira of [0, 1, 2]) {
      const de = mesa.map((_, p) => (p + gira) % 3);
      const r = enMesa(de.map((q) => mesa[q]));
      const fija = enMesa(mesa);
      for (const p of [0, 1, 2]) {
        atiende(r, p, experto);
        atiende(fija, de[p], experto);
        assert.equal(de[rival(r, p)], rival(fija, de[p]));
      }
    }
});
test("contesta un aviso aunque venga de quien no atiende, si va para él", () => {
  const prueba = (rumbo) => {
    const r = enMesa([
      [0, 0],
      [6, 0],
      [-12, 0],
    ]);
    const mano = { ...experto, ojo: 1, reflejo: 0, malicia: 0 };
    const rand = azar(3);
    piensa(r, 0, mano, rand);
    assert.equal(rival(r, 0), 1);
    embiste(r, 2, rumbo, 0);
    let aprieta = false;
    for (let i = 1; i < 0.5 / DT; i++) {
      avanza(r);
      if (i % 96 === 0) piensa(r, 0, mano, rand);
      aprieta ||= r.lados[0].aprieta;
    }
    return aprieta;
  };
  assert.ok(prueba(DERECHA));
  assert.ok(!prueba({ x: 0, z: 1 }));
});
test("con un tercero mirando pelea con más cuidado; en un duelo, como siempre", () => {
  const duelo = enMesa(TRES.slice(0, 2));
  assert.deepEqual(
    ["embiste", "pica"].map((que) => calma(duelo, 0, experto, que)),
    [1, 1],
  );
  const r = enMesa([
    [0, 0],
    [CALMA.lejos - 2, 0],
    [0, CALMA.lejos + 6],
  ]);
  atiende(r, 0, experto);
  assert.equal(calma(r, 0, experto, "embiste"), CALMA.entero);
  assert.equal(calma(r, 0, experto, "pica"), CALMA.pica);
  const bravo = { ...experto, coraje: 4 };
  assert.equal(calma(r, 0, bravo, "embiste"), CALMA.bravo);
  ladea(r.lados[1].trompo, vec(0, 0, 1), 0.5);
  assert.equal(calma(r, 0, experto, "embiste"), CALMA.cae);
  embiste(r, 1, DERECHA, 1);
  assert.equal(calma(r, 0, experto, "embiste"), 1, "anda en otra cosa");
  r.lados[0].mente.atiende = 2;
  assert.equal(calma(r, 0, experto, "embiste"), 0, "está lejos");
  // Ya nada más quedan dos.
  para(r, 1);
  avanza(r);
  assert.equal(calma(r, 0, experto, "embiste"), 1);
});
test("el camino que mide es el que lleva a quien atiende", () => {
  // Hay un montón entre él y el 1; hacia el 2, no.
  const [{ x, z }] = LOMAS.montones;
  const r = enMesa(
    [
      [0, 0],
      [1.6 * x, 1.6 * z],
      [-x, -z],
    ],
    LOMAS,
  );
  r.lados[0].mente.atiende = 1;
  assert.equal(camino(r, 0), CAMINO.sube);
  r.lados[0].mente.atiende = 2;
  assert.equal(camino(r, 0), 1);
});
test("un aviso es para quien le pasa más cerca", () => {
  const r = enMesa(TRES);
  embiste(r, 0, { x: 20, z: 2 }, 1);
  assert.deepEqual([esParaEl(r, 1, 0), esParaEl(r, 2, 0)], [true, false]);
  pica(r, 1, 1, 13);
  assert.deepEqual([esParaEl(r, 0, 1), esParaEl(r, 2, 1)], [false, true]);
});
test("la puntería ayuda con el que tienes más cerca de la marca", () => {
  const r = enMesa([
    [0, 12],
    [-8, 0],
    [8, 0],
  ]);
  const ojo = vec(0, 32, 40);
  for (const i of [1, 2]) {
    const { pos } = r.lados[i].trompo;
    const linea = { de: ojo, hacia: unidad(menos(pos, ojo)) };
    const cae = apunta(r, 0, { x: pos.x, z: pos.z - 4 }, linea);
    assert.ok(Math.hypot(cae.x - pos.x, cae.z - pos.z) < 0.5, `${i}`);
  }
  // Entre los dos no corrige nada.
  const piso = { x: 0, z: 0 };
  const linea = { de: ojo, hacia: unidad(menos(vec(0, 0, 0), ojo)) };
  assert.deepEqual(apunta(r, 0, piso, linea), piso);
});

test("la partida es de quien llega a dos: con tres dura cuatro cuando mucho", () => {
  const p = partidaDe(3, 1);
  assert.deepEqual([p.marcador, p.piezas.length], [[0, 0, 0], 3]);
  p.piezas[2].punta = ROTA;
  p.piezas[0].cuerpo = 1;
  for (const gana of [2, 0, 1]) {
    anota(p, { ...rondaDe([A, A, A]), gana });
    assert.deepEqual([p.gana, p.abre], [null, gana]);
  }
  assert.deepEqual([p.piezas[2].punta, p.piezas[0].cuerpo], [0, 1]);
  anota(p, { ...rondaDe([A, A, A]), gana: 1 });
  assert.deepEqual([p.gana, p.marcador], [1, [1, 2, 1]]);
});
test("con tres y con cuatro toda ronda acaba, con todos en su lugar e igual cada vez", () => {
  const ids = ["experto", "aprendiz+aguja", "experto+cuete", "novato+clavo"];
  for (const n of [3, 4])
    for (let k = 0; k < 8; k++) {
      const va = () =>
        juegan(ids.slice(0, n).map(quien), {
          semilla: 500 + k,
          abre: k % n,
          relieve: k % 2 ? BARRANCO : undefined,
        });
      const j = va();
      const orden = llegada(j.ronda);
      assert.equal(orden[0], j.gana);
      assert.deepEqual(
        orden.toSorted(),
        ids.slice(0, n).map((_, i) => i),
      );
      const puestos = j.ronda.fuera.map((s) => s.puesto);
      assert.deepEqual(
        puestos,
        ids.slice(0, n - 1).map((_, i) => n - i),
      );
      if (k < 2) assert.equal(va().t, j.t);
    }
});
test("el final de tres: se cae el último en salir, y el de antes ya no suena", () => {
  const j = juegan(["experto", "experto", "experto"].map(quien), {
    semilla: 9,
  });
  const r = j.ronda;
  const [gana, segundo, tercero] = llegada(r);
  const f = final(r);
  for (let i = 0; i < 60; i++) sigueFinal(r, f, 1 / 60, false);
  assert.deepEqual(llegada(r), [gana, segundo, tercero]);
  assert.ok(inclina(r.lados[segundo].trompo) > 0.9);
  assert.equal(suenaEnFinal(r, f, segundo).cae, f.t);
  assert.deepEqual(suenaEnFinal(r, f, tercero), { fuerza: 0, acabo: true });
  assert.ok(suenaEnFinal(r, f, gana).cae === undefined);
});
