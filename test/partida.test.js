import assert from "node:assert/strict";
import test from "node:test";
import { vec } from "../src/base/vec.js";
import { giro, inclina, ponGiro, trompo } from "../src/fisica/cuerpo.js";
import { DT, alturaPiso, detenido, mundo, paso } from "../src/fisica/mundo.js";
import { AGUANTE, ROTA, desgasta, marcas, sanas } from "../src/partida/dano.js";
import { EMBESTIDA, embiste } from "../src/partida/embestida.js";
import { recoge } from "../src/partida/habilidades.js";
import { giroNominal, lanza, zonaDe } from "../src/partida/lanzar.js";
import { anota, partida } from "../src/partida/partida.js";
import { avanza, ronda, tira } from "../src/partida/ronda.js";
import { armar } from "../src/piezas/catalogo.js";
import { juega } from "../tools/juega.js";

const A = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const TIRO = { x: 0, z: 0, fuerza: 0.5, jalon: 0.6, mano: 1, ladeo: 0 };
const corre = (r, s, pasa) => {
  for (let i = 0; i < s / DT; i++) avanza(r, pasa);
};
// Uno en el centro y el otro lejos, para que no se toquen.
const lejos = () => {
  const r = ronda(A, A);
  tira(r, 0, TIRO);
  tira(r, 1, { ...TIRO, z: -20 });
  // Que ya hayan caído los dos.
  corre(r, 0.9);
  return r;
};

test("la misma semilla juega la misma ronda", () => {
  const x = () => {
    const lado = { armado: A, mano: "experto" };
    const j = juega(lado, lado, { semilla: 42 });
    return [j.gana, j.t, j.golpes];
  };
  assert.deepEqual(x(), x());
});

test("nadie gana hasta que lanzan los dos", () => {
  const r = ronda(A, A);
  tira(r, 0, TIRO);
  corre(r, 3);
  assert.equal(r.gana, null);
});

test("pierde el primero que se detiene", () => {
  const r = lejos();
  ponGiro(r.lados[0].trompo, 0);
  avanza(r);
  assert.deepEqual([r.gana, r.motivo], [1, "detenido"]);
});

test("romperse pierde la ronda, aunque siga girando", () => {
  const r = lejos();
  r.lados[1].piezas.cabeza = ROTA - 1;
  // Le cae encima.
  const [a, b] = r.lados.map((l) => l.trompo);
  a.pos = { ...b.pos, y: b.pos.y + 8 };
  a.vel = { x: 0, y: -400, z: 0 };
  corre(r, 0.1);
  assert.deepEqual([r.gana, r.motivo], [0, "rotura"]);
});

test("un golpe baja un estado: nada sano se rompe de uno", () => {
  const p = sanas();
  assert.equal(desgasta(p, "cabeza"), false);
  assert.equal(p.cabeza, 1);
  assert.equal(desgasta(p, "cabeza"), false);
  assert.equal(desgasta(p, "cabeza"), true);
});

test("solo pica la punta, y picar fuerte también le cuesta a ella", () => {
  const g = { a: 0, b: 1, fuerza: 1e6, conA: "cuerpo", conB: "cuerpo" };
  assert.deepEqual(marcas(g), []);
  assert.deepEqual(marcas({ ...g, conA: "punta" }), [
    { lado: 0, lugar: "punta" },
    { lado: 1, lugar: "cuerpo" },
  ]);
  const medio = (AGUANTE.punta + AGUANTE.cabeza) / 2;
  const q = { ...g, conA: "punta", conB: "cabeza", fuerza: medio };
  assert.deepEqual(marcas(q), [{ lado: 1, lugar: "cabeza" }]);
});

// Uno quieto en el centro y el otro a `d` cm, los dos ya girando.
const cerca = (d, x = 0) => {
  const r = lejos();
  r.lados.forEach((l, i) => {
    const q = x + i * d;
    l.trompo.pos = vec(q, alturaPiso(q, 0) + l.trompo.forma.cm, 0);
    l.trompo.vel = vec();
    l.trompo.eje = vec(0, 1, 0);
    l.trompo.L = vec(0, giroNominal(l.trompo) * l.trompo.forma.giro, 0);
  });
  return r;
};
const DERECHA = { x: 1, z: 0 };
const embestidas = (r, s) => {
  const como = [];
  corre(r, s, (q) => q.que === "embestida" && como.push(q.como));
  return como;
};

test("embestida: reacciona luego luego, avisa y sale hacia donde se pidió", () => {
  const r = cerca(18);
  const { trompo: t } = r.lados[0];
  assert.ok(embiste(r, 0, { x: 0, z: -3 }, 1));
  corre(r, 0.05);
  assert.ok(inclina(t) > 0.1, "ya se ladeó");
  assert.ok(t.eje.z < -0.1, "hacia allá");
  assert.ok(Math.hypot(t.vel.x, t.vel.z) < 20, "todavía no sale");
  corre(r, EMBESTIDA.aviso);
  assert.ok(t.vel.z < -100, `${t.vel.z}`);
});
test("embestida: fallar es posible y cuesta más que acertar", () => {
  const [falla, pega] = [cerca(12), cerca(12)];
  embiste(falla, 0, { x: 0, z: 1 }, 1);
  embiste(pega, 0, DERECHA, 1);
  assert.deepEqual(embestidas(falla, 0.7), ["avisa", "sale", "falla"]);
  assert.deepEqual(embestidas(pega, 0.7), ["avisa", "sale", "acierta"]);
  const [a, b] = [falla, pega].map((r) => inclina(r.lados[0].trompo));
  assert.ok(a > b + 0.08, `${a} contra ${b}`);
});
test("embestida: el golpe avienta y ladea al otro más que a quien lo da", () => {
  const r = cerca(10);
  embiste(r, 0, DERECHA, 1);
  corre(r, 0.35);
  const [a, b] = r.lados.map((l) => l.trompo);
  assert.ok(b.pos.x > 14, `${b.pos.x}`);
  assert.ok(inclina(b) > inclina(a) + 0.1);
});
test("embestida: más potencia, más golpe; sin tocarse no hay empujón", () => {
  const golpe = (potencia, d) => {
    const r = cerca(d);
    embiste(r, 0, DERECHA, potencia);
    corre(r, 0.35);
    return r.lados[1].trompo.pos.x - d;
  };
  assert.ok(golpe(1, 10) > golpe(0, 10) + 1);
  const r = cerca(12);
  embiste(r, 0, { x: -1, z: 0 }, 1);
  const quieto = r.lados[1].trompo.vel;
  corre(r, 0.4);
  assert.ok(Math.hypot(quieto.x, quieto.z) < 30);
});
test("embestida: dos fallas seguidas dejan en peligro, también con ventaja de giro", () => {
  const falla = (veces, jalon) => {
    const r = cerca(20);
    const { trompo: t } = r.lados[0];
    ponGiro(t, giroNominal(t) * jalon);
    for (let i = 0; i < veces; i++) {
      assert.ok(embiste(r, 0, { x: -t.pos.x, z: 5 }, 1), "sin límite de usos");
      assert.ok(!embiste(r, 0, DERECHA, 1), "una a la vez");
      corre(r, 0.6);
    }
    return inclina(t);
  };
  for (const giro of [1, 1.15]) {
    const [una, dos] = [falla(1, giro), falla(2, giro)];
    assert.ok(una > 0.15 && una < 0.5, `una: ${una}`);
    assert.ok(dos > una + 0.1, `dos: ${dos}`);
  }
});

test("estrellarlo contra el bordo le cuesta más que en campo abierto", () => {
  const queda = (x) => {
    const r = cerca(10, x);
    let topa = 0;
    embiste(r, 0, DERECHA, 1);
    corre(r, 2, (s) => {
      if (s.que === "bordo" && s.lado) topa = Math.max(topa, s.fuerza);
    });
    return { giro: giro(r.lados[1].trompo), topa };
  };
  const [orilla, centro] = [queda(8), queda(-14)];
  assert.ok(orilla.topa > 3000, `${orilla.topa}`);
  assert.ok(orilla.giro < centro.giro * 0.95, "pierde más giro");
});

test("el jalón tiene tres zonas y el de más giro no es el que más dura", () => {
  const dura = (jalon) => {
    const t = trompo(armar(A));
    lanza(t, { ...TIRO, jalon }, 1);
    const [w, ladeo] = [giro(t), inclina(t)];
    const m = mundo([t]);
    while (!detenido(t)) paso(m);
    return { w, ladeo, t: m.t };
  };
  assert.deepEqual([0.1, 0.5, 0.9].map(zonaDe), ["corto", "bueno", "madre"]);
  const [corto, bueno, madre] = [0.1, 0.5, 0.9].map(dura);
  assert.ok(corto.w < bueno.w && bueno.w < madre.w);
  assert.ok(madre.ladeo > 5 * bueno.ladeo && corto.ladeo <= bueno.ladeo);
  assert.ok(bueno.t > corto.t && bueno.t > madre.t);
});

test("estabilizar endereza y gasta giro", () => {
  const prueba = (aprieta) => {
    const r = lejos();
    embiste(r, 0, { x: 1, z: 0 }, 0);
    corre(r, 0.6);
    r.lados[0].aprieta = aprieta;
    corre(r, 1);
    return r.lados[0].trompo;
  };
  const [sin, con] = [prueba(false), prueba(true)];
  assert.ok(inclina(con) < inclina(sin));
  assert.ok(Math.abs(giro(con)) < Math.abs(giro(sin)));
});

test("a la mano: una vez, cae donde se pidió y no regala giro", () => {
  const r = lejos();
  const antes = giro(r.lados[0].trompo);
  assert.ok(recoge(r, 0, 10, 5));
  corre(r, 0.62);
  const { pos } = r.lados[0].trompo;
  assert.ok(Math.hypot(pos.x - 10, pos.z - 5) < 1);
  assert.ok(giro(r.lados[0].trompo) < antes);
  assert.ok(!recoge(r, 0, 0, 0));
});

test("partida: gana quien llega a dos, abre el que ganó y hay repuesto", () => {
  const p = partida(0);
  p.piezas[0].cabeza = ROTA;
  p.piezas[1].punta = 1;
  anota(p, { ...ronda(A, A), gana: 1 });
  assert.deepEqual([p.abre, p.gana, p.marcador], [1, null, [0, 1]]);
  assert.equal(p.piezas[0].cabeza, 0);
  assert.equal(p.piezas[1].punta, 1, "el desgaste se queda");
  anota(p, { ...ronda(A, A), gana: 1 });
  assert.equal(p.gana, 1);
});
