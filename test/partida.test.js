import assert from "node:assert/strict";
import test from "node:test";
import { vec } from "../src/base/vec.js";
import { giro, inclina, ladea, ponGiro, trompo } from "../src/fisica/cuerpo.js";
import { DT, alturaPiso, detenido, mundo, paso } from "../src/fisica/mundo.js";
import { AGUANTE, ROTA, desgasta, marcas, sanas } from "../src/partida/dano.js";
import { EMBESTIDA, embiste } from "../src/partida/embestida.js";
import { giroNominal, lanza, puesto, zonaDe } from "../src/partida/lanzar.js";
import { anota, partida } from "../src/partida/partida.js";
import { PICADA, pica } from "../src/partida/picada.js";
import { PLANTARSE } from "../src/partida/plantarse.js";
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
    lanza(t, { ...TIRO, jalon }, puesto(0, 2));
    const [w, ladeo] = [giro(t), inclina(t)];
    const m = mundo([t]);
    while (!detenido(t)) paso(m);
    return { w, ladeo, t: m.t };
  };
  assert.deepEqual([0.1, 0.5, 0.9].map(zonaDe), ["corto", "bueno", "madre"]);
  const [corto, bueno, madre] = [0.1, 0.5, 0.9].map(dura);
  assert.ok(corto.w < bueno.w && bueno.w < madre.w);
  assert.ok(madre.ladeo > 3 * bueno.ladeo && corto.ladeo <= bueno.ladeo);
  assert.ok(bueno.t > corto.t && bueno.t > madre.t);
});

test("plantarse: no lo mueven y el que embiste rebota y se ladea", () => {
  const choque = (planta) => {
    const r = cerca(12);
    r.lados[1].aprieta = planta;
    embiste(r, 0, DERECHA, 1);
    const como = embestidas(r, 0.35);
    return { como: como.at(-1), t: r.lados.map((l) => l.trompo) };
  };
  const [sin, con] = [choque(false), choque(true)];
  assert.deepEqual([sin.como, con.como], ["acierta", "rebota"]);
  assert.ok(sin.t[1].pos.x > 18, "sin plantarse, sale volando");
  assert.ok(Math.abs(con.t[1].pos.x - 12) < 1.5, `${con.t[1].pos.x}`);
  assert.ok(con.t[0].vel.x < 0, "el otro va de regreso");
  assert.ok(inclina(con.t[0]) > inclina(con.t[1]) + 0.2);
});
test("plantarse: vale apenas después del golpe, y ya tarde no", () => {
  const contesta = (tarda) => {
    const r = cerca(10);
    embiste(r, 0, DERECHA, 1);
    while (!r.lados[1].encajo) avanza(r);
    corre(r, tarda);
    r.lados[1].aprieta = true;
    return embestidas(r, 0.1).includes("rebota");
  };
  assert.ok(contesta(PLANTARSE.tarde - 0.03));
  assert.ok(!contesta(PLANTARSE.tarde + 0.03));
});
test("plantarse: quema giro, no endereza y no deja embestir", () => {
  const prueba = (aprieta) => {
    const r = cerca(20);
    const { trompo: t } = r.lados[0];
    ladea(t, { x: 1, y: 0, z: 0 }, 0.25);
    r.lados[0].aprieta = aprieta;
    if (aprieta) assert.ok(!embiste(r, 0, DERECHA, 1));
    corre(r, 1);
    return t;
  };
  const [sin, con] = [prueba(false), prueba(true)];
  assert.ok(giro(con) < giro(sin) * 0.87, "duele");
  assert.ok(inclina(con) > inclina(sin));
});

// Todo lo que pasa con la picada del 0 hasta que cae.
const picada = (r, x, z) => {
  assert.ok(pica(r, 0, x, z));
  const como = [];
  corre(r, PICADA.aviso + PICADA.vuela + 0.15, (s) => {
    if (s.que === "picada") como.push(s.como);
  });
  return como;
};
test("picada: avisa, vuela y cae donde se pidió; una por ronda", () => {
  const r = cerca(20);
  const { trompo: t } = r.lados[0];
  assert.ok(pica(r, 0, 5, 9));
  assert.ok(!embiste(r, 0, DERECHA, 1), "ya anda en otra cosa");
  corre(r, PICADA.aviso + PICADA.vuela / 2);
  assert.ok(t.pos.y > 12, "va en el aire");
  corre(r, PICADA.vuela / 2);
  assert.ok(Math.hypot(t.pos.x - 5, t.pos.z - 9) < 1.5);
  corre(r, 0.5);
  assert.ok(!pica(r, 0, 0, 0));
});
test("picada: rozarse al despegar no la gasta; cuenta al caer", () => {
  const r = cerca(20);
  const { trompo: t } = r.lados[0];
  const o = r.lados[1].trompo;
  assert.ok(pica(r, 0, t.pos.x - 9, t.pos.z));
  // Va saliendo, apenas arriba del piso, y el otro se le pega.
  corre(r, PICADA.aviso + 4 * DT);
  assert.ok(t.pos.y < t.forma.cm + 2);
  const junto = 0.9 * (t.forma.radio + o.forma.radio);
  o.pos = { ...t.pos, x: t.pos.x - junto };
  o.vel = { x: 0, y: 0, z: 0 };
  const como = [];
  let roce = 0;
  const oye = (s) => {
    if (s.que === "picada") como.push(s.como);
    if (s.que === "golpe") roce++;
  };
  corre(r, PICADA.vuela / 2, oye);
  assert.ok(roce > 0, "sí se tocaron");
  assert.deepEqual(como, [], "no la da por acertada");
  assert.ok(t.pos.y > 12 && r.lados[0].pica, "y sigue arriba, picando");
  corre(r, PICADA.vuela / 2 + 0.15, oye);
  assert.deepEqual(como, ["falla"], "y cae donde no hay nadie");
});
test("picada: fallar cuesta giro y nunca endereza", () => {
  const cae = (hace) => {
    const r = cerca(20);
    const { trompo: t } = r.lados[0];
    ladea(t, { x: 1, y: 0, z: 0 }, 0.4);
    if (hace) assert.deepEqual(picada(r, -9, 0), ["avisa", "sale", "falla"]);
    else corre(r, PICADA.aviso + PICADA.vuela + 0.15);
    return t;
  };
  const [sin, con] = [cae(false), cae(true)];
  assert.ok(giro(con) < giro(sin) * 0.95);
  assert.ok(inclina(con) > inclina(sin) - 0.02);
});
test("picada: es lo que más pega, y a un plantado le va peor", () => {
  // En el centro no rueda: aquí se mide el golpe.
  const recibe = (hace, planta) => {
    const r = cerca(12, -12);
    r.lados[1].aprieta = planta;
    assert.ok(hace(r));
    let fuerza = 0;
    corre(r, 0.8, (s) => {
      if (s.que === "golpe") fuerza = Math.max(fuerza, s.golpe.fuerza);
    });
    const { trompo: t } = r.lados[1];
    return { fuerza, giro: giro(t), ladeo: inclina(t) };
  };
  const cae = (r) => pica(r, 0, 0, 0);
  const embestido = recibe((r) => embiste(r, 0, DERECHA, 1), false);
  const [suelto, clavado] = [recibe(cae, false), recibe(cae, true)];
  assert.ok(suelto.fuerza > embestido.fuerza);
  assert.ok(clavado.giro < suelto.giro && clavado.ladeo > suelto.ladeo);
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
