// El guardado v2 (ADR 0039): nadie pierde nada al pasar del de antes. Los guardados
// de test/guardados.json los escribió de verdad cada versión del juego.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import test from "node:test";
import { azar } from "../src/base/rng.js";
import { LLAVES, archivo } from "../src/interfaz/archivo.js";
import { CAMPANAS, CUADRA } from "../src/piezas/campanas.js";
import {
  escribe as escribeVieja,
  lee as leeVieja,
} from "../src/piezas/cofre.js";
import { nueva } from "../src/piezas/coleccion.js";
import {
  activo,
  armadoDe,
  cajon,
  danoDe,
  inicialesDe,
  nombra,
  nuevo,
  pon,
} from "../src/piezas/juego.js";
import { escribe, lee } from "../src/piezas/lectura.js";
import { muda } from "../src/piezas/mudanza.js";
import { pinta } from "../src/piezas/pinta.js";
import { pintaDeTrompo } from "../src/piezas/sello.js";

const { casos, pintas } = JSON.parse(
  fs.readFileSync(new URL("./guardados.json", import.meta.url), "utf8"),
);
const SEMILLA = 424242;
/** Un aparato. `cabe`: cuántos caracteres en total. */
function aparato(guardado = {}, cabe = Infinity) {
  const hay = new Map(Object.entries(guardado));
  return {
    hay,
    cabe,
    getItem: (k) => hay.get(k) ?? null,
    setItem(k, v) {
      const ya = [...hay].filter(([q]) => q !== k);
      const ocupa = ya.reduce((s, [, t]) => s + t.length, v.length);
      if (ocupa > this.cabe) throw new Error("QuotaExceededError");
      hay.set(k, v);
    },
    removeItem: (k) => void hay.delete(k),
  };
}
const abre = (a) => archivo(SEMILLA, a);
const deAntes = (hay) =>
  Object.values(LLAVES)
    .filter((k) => !k.startsWith("trompo.juego"))
    .map((k) => hay.get(k));
const ok = (r) => {
  assert.ok(r.ok, r.motivo);
  return r;
};

for (const { de, caso, guardado, armado, pinta: seVeia, dano } of casos)
  test(`se muda completo: ${caso}, de ${de}`, () => {
    const a = aparato(guardado);
    const antes = deAntes(a.hay);
    const caja = abre(a);
    const j = caja.juego();
    const t = activo(j);
    assert.equal(caja.aviso(), "mudado");
    assert.ok(caja.guardado());
    // Lo de antes queda intacto.
    assert.deepEqual(deAntes(a.hay), antes);

    const ficha = JSON.parse(guardado[LLAVES.ficha]);
    const { coleccion: c } = leeVieja(
      guardado[LLAVES.coleccion] ?? null,
      ficha.elige,
    );
    assert.equal(inicialesDe(j).length, 9);
    assert.deepEqual(j.ganadas, [...c.ganadas, ...c.espera]);
    assert.deepEqual(t.puestas, c.puestas);
    assert.deepEqual(j.regalaron, c.regalaron);
    assert.equal(t.nombre, ficha.nombre);
    assert.equal(t.mano, ficha.elige.mano);
    assert.equal(j.rapida.nivel, ficha.elige.rival ?? "aprendiz");
    assert.equal(j.rapida.donde, ficha.elige.lugar ?? "patio");
    assert.equal(j.rapida.enemigos, ficha.elige.va === "bolita" ? 2 : 1);
    assert.deepEqual([j.partida, j.campanas[CUADRA].paso], [null, 0]);
    const orden = JSON.parse(guardado[LLAVES.caja] ?? "[0]");
    assert.equal(j.caja.indexOf(t.id), orden.indexOf(0));
    if (armado) {
      assert.deepEqual(armadoDe(j, t), armado);
      assert.deepEqual(danoDe(j, t), dano);
      // La tuya: lo ganado ya no la repinta (ADR 0039).
      const { de, ...mia } = seVeia;
      const suya = pintaDeTrompo(t);
      if (de) assert.equal(suya.nombre, mia.nombre);
      else assert.deepEqual(suya, mia);
    }

    // Otra vez da lo mismo: desde cero y volviendo a abrir.
    const texto = a.hay.get(LLAVES.juego);
    const otro = aparato(guardado);
    abre(otro);
    assert.equal(otro.hay.get(LLAVES.juego), texto);
    const vuelve = abre(a);
    assert.equal(a.hay.get(LLAVES.juego), texto);
    assert.equal(vuelve.aviso(), null);
    assert.deepEqual(vuelve.juego(), j);
  });

test("la pinta no cambia ni por tocar las listas: dos mil como en main", () => {
  const suyas = Array.from({ length: 2000 }, (_, i) => pinta(i * 7919));
  const huella = createHash("sha256")
    .update(JSON.stringify(suyas))
    .digest("hex");
  assert.equal(huella, pintas);
  for (const p of suyas) {
    const t = activo(nuevo(p.semilla));
    assert.deepEqual(pintaDeTrompo(t), p);
  }
});

test("quien empieza trae solo tres, y nada de antes", () => {
  const a = aparato();
  const caja = abre(a);
  const j = caja.juego();
  assert.equal(caja.aviso(), "nuevo");
  assert.deepEqual(
    inicialesDe(j).map((e) => e.modelo),
    ["bola", "panzon", "plana"],
  );
  assert.deepEqual([...a.hay.keys()], [LLAVES.juego]);
  assert.equal(
    pon(j, "t1", "punta", "inicial-punta-clavo").motivo,
    "no-existe",
  );
});

const DE_SIEMPRE = casos.find((c) => c.caso === "con dano y una rota").guardado;
test("lo de antes, dañado o a medias: se salva lo que se entienda", () => {
  const ficha = JSON.parse(DE_SIEMPRE[LLAVES.ficha]);
  // Sin semilla, con basura o cortada: el nombre, la mano y las piezas siguen.
  const sin = { ...ficha, semilla: "x" };
  const j = abre(
    aparato({ ...DE_SIEMPRE, [LLAVES.ficha]: JSON.stringify(sin) }),
  ).juego();
  assert.equal(activo(j).nombre, ficha.nombre);
  assert.equal(activo(j).mano, "zurda");
  assert.equal(activo(j).pinta.semilla, SEMILLA);
  assert.equal(j.ganadas.length, 7);
  for (const [llave, texto] of Object.entries(DE_SIEMPRE))
    for (let k = 0; k < texto.length; k += 7) {
      const a = aparato({ ...DE_SIEMPRE, [llave]: texto.slice(0, k) });
      const cortado = abre(a);
      const q = cortado.juego();
      assert.equal(inicialesDe(q).length, 9);
      if (llave !== LLAVES.coleccion) assert.equal(q.ganadas.length, 7);
      if (llave !== LLAVES.ficha) assert.equal(activo(q).nombre, ficha.nombre);
      assert.equal(a.hay.get(llave), texto.slice(0, k));
    }
  // Solo la caja, o solo la colección.
  for (const llave of [LLAVES.caja, LLAVES.coleccion, LLAVES.ficha]) {
    const q = abre(aparato({ [llave]: "{" })).juego();
    assert.equal(q.iniciales, "nueve");
  }
});

test("una reta a medias se cancela sin cobrar", () => {
  const medias = casos.filter((c) => c.caso === "reta a medias");
  assert.equal(medias.length, 4);
  for (const { guardado } of medias) {
    const vieja = JSON.parse(guardado[LLAVES.coleccion]);
    assert.ok(vieja.reta);
    const j = abre(aparato(guardado)).juego();
    const mia = j.ganadas.find((e) => e.id === vieja.reta.mia);
    assert.deepEqual(
      mia,
      vieja.ganadas.find((e) => e.id === mia.id),
    );
    assert.equal(j.partida, null);
  }
});

test("sin lugar se juega en la memoria y lo de antes no se toca", () => {
  const lleno = Object.values(DE_SIEMPRE).join("").length + 10;
  const a = aparato(DE_SIEMPRE, lleno);
  const caja = abre(a);
  assert.equal(caja.aviso(), "sin-lugar");
  assert.deepEqual(Object.fromEntries(a.hay), DE_SIEMPRE);
  const r = ok(caja.haz((j) => nombra(j, "t1", "Trueno")));
  assert.equal(r.guardado, false);
  assert.equal(activo(caja.juego()).nombre, "Trueno");
  // En cuanto cabe, queda.
  a.cabe = Infinity;
  assert.ok(caja.haz((j) => nombra(j, "t1", "Rayo")).guardado);
  assert.equal(activo(abre(a).juego()).nombre, "Rayo");
});
test("sin dónde, o si ni leer se puede, también se juega", () => {
  const truena = () => {
    throw new Error("SecurityError");
  };
  for (const a of [null, { getItem: truena, setItem: truena }]) {
    const caja = abre(a);
    assert.equal(caja.aviso(), "sin-lugar");
    ok(caja.haz((j) => nombra(j, "t1", "Trueno")));
    assert.equal(activo(caja.juego()).nombre, "Trueno");
  }
});
test("si lo que se relee no es lo que se escribió, no cuenta", () => {
  const a = aparato(DE_SIEMPRE);
  const pone = a.setItem.bind(a);
  a.setItem = (k, v) => pone(k, k === LLAVES.juego ? v.slice(0, 50) : v);
  const caja = abre(a);
  assert.equal(caja.guardado(), false);
  assert.deepEqual(Object.fromEntries(a.hay), DE_SIEMPRE);
});

test("lo de una versión futura no se pisa", () => {
  const futuro = '{"v":3,"algo":"nuevo"}';
  for (const llave of [LLAVES.juego, LLAVES.ficha, LLAVES.coleccion]) {
    const hay = { ...DE_SIEMPRE, [llave]: futuro };
    const a = aparato(hay);
    const caja = abre(a);
    assert.equal(caja.aviso(), "futuro", llave);
    assert.equal(ok(caja.haz((j) => nombra(j, "t1", "Otro"))).guardado, false);
    assert.deepEqual(Object.fromEntries(a.hay), hay);
  }
  // También si llega con el juego abierto.
  const a = aparato(DE_SIEMPRE);
  const caja = abre(a);
  a.hay.set(LLAVES.juego, futuro);
  assert.equal(ok(caja.haz((j) => nombra(j, "t1", "Otro"))).guardado, false);
  assert.equal(a.hay.get(LLAVES.juego), futuro);
});

test("lo nuevo roto sin dónde apartarlo, o con lo de antes futuro, no se pisa", () => {
  const roto = '{"v":2,"gana';
  const hay = { ...DE_SIEMPRE, [LLAVES.juego]: roto };
  const cabe = Object.values(hay).join("").length + 3;
  const lleno = aparato(hay, cabe);
  const caja = abre(lleno);
  assert.equal(caja.aviso(), "sin-lugar");
  lleno.cabe = Infinity;
  assert.equal(ok(caja.haz((j) => nombra(j, "t1", "Otro"))).guardado, false);
  assert.deepEqual(Object.fromEntries(lleno.hay), hay);

  const a = aparato({ ...hay, [LLAVES.coleccion]: '{"v":3}' });
  assert.equal(abre(a).aviso(), "futuro");
  assert.equal(a.hay.get(LLAVES.juego), roto);
});

test("dos pestañas: cada acción parte de lo último", () => {
  const a = aparato(DE_SIEMPRE);
  const [una, otra] = [abre(a), abre(a)];
  const [suelta] = cajon(una.juego()).filter((e) => e.estado < 3);
  ok(una.haz((j) => nombra(j, "t1", "Trueno")));
  ok(otra.haz((j) => pon(j, "t1", suelta.lugar, suelta.id)));
  const j = una.juego();
  assert.equal(activo(j).nombre, "Trueno");
  assert.equal(activo(j).puestas[suelta.lugar], suelta.id);
  // Una borró todo: la otra no lo da por perdido.
  a.hay.delete(LLAVES.juego);
  ok(otra.haz((j) => nombra(j, "t1", "Rayo")));
  assert.equal(activo(abre(a).juego()).nombre, "Rayo");
});
test("dos pestañas: la que no pudo guardar no pisa a la otra", () => {
  const a = aparato(DE_SIEMPRE);
  const [una, otra] = [abre(a), abre(a)];
  a.cabe = 0;
  assert.equal(una.haz((j) => nombra(j, "t1", "Solo aquí")).guardado, false);
  a.cabe = Infinity;
  ok(otra.haz((j) => nombra(j, "t1", "Trueno")));
  assert.equal(una.haz((j) => nombra(j, "t1", "Perdido")).guardado, false);
  assert.equal(activo(abre(a).juego()).nombre, "Trueno");
});

test("lo ganado después con una versión vieja entra una sola vez", () => {
  const a = aparato(DE_SIEMPRE);
  const antes = abre(a).juego();
  const vieja = leeVieja(a.hay.get(LLAVES.coleccion)).coleccion;
  const llega = {
    ...vieja.ganadas[0],
    id: `g${vieja.sigue}`,
    estado: 2,
  };
  // Allá ganó una y perdió otra.
  const despues = {
    ...vieja,
    sigue: vieja.sigue + 1,
    ganadas: [...vieja.ganadas.slice(1), llega],
    regalaron: [...vieja.regalaron, "chispa"],
  };
  a.hay.set(LLAVES.coleccion, escribeVieja(despues));
  for (let k = 0; k < 2; k++) {
    const j = abre(a).juego();
    assert.equal(j.ganadas.length, antes.ganadas.length + 1);
    assert.deepEqual(j.ganadas.slice(0, -1), antes.ganadas);
    assert.equal(j.ganadas.at(-1).estado, 2);
    assert.ok(j.regalaron.includes("chispa"));
  }
  // Y a quien empezó aquí, si luego abrió una vieja.
  const b = aparato();
  abre(b);
  b.hay.set(
    LLAVES.coleccion,
    escribeVieja({ ...nueva(), sigue: 2, ganadas: [{ ...llega, id: "g1" }] }),
  );
  assert.equal(abre(b).juego().ganadas.length, 1);
  assert.equal(abre(b).juego().ganadas.length, 1);
});

// --- El guardado nuevo, descompuesto ---------------------------------------
const lleno = () => {
  const j = muda(
    {
      ficha: DE_SIEMPRE[LLAVES.ficha],
      coleccion: DE_SIEMPRE[LLAVES.coleccion],
      jugo: true,
      acomodo: [0, 1, -1, -1, 2, 3, 4, -1, 5, 6, 7, -1],
    },
    SEMILLA,
  );
  const [pieza, ...ganadas] = j.ganadas;
  const t2 = {
    ...activo(j),
    id: "t2",
    familia: "merced",
    modelo: "bascula",
    puestas: nuevo(1).trompos[0].puestas,
  };
  return {
    ...j,
    ganadas,
    trompos: [activo(j), t2],
    caja: j.caja.with(2, "t2"),
    pinturas: ["rosa"],
    campanas: {
      [CUADRA]: {
        paso: 1,
        prendas: [{ tiene: "clavo", pieza }],
        estampas: { chicharo: "dorada" },
        completa: false,
      },
    },
  };
};
test("lo nuevo vuelve igual a como se guardó", () => {
  for (const j of [nuevo(5), lleno()]) {
    // La que se quedó el vecino no puede estar puesta.
    const r = lee(escribe(j), 1);
    assert.deepEqual(r.juego, j);
    assert.equal(r.rescatado, false);
  }
});
test("un modelo de trompo desconocido se conserva", () => {
  const j = lleno();
  const raro = { ...j.trompos[1], familia: "marcianos", modelo: "ovni" };
  const con = { ...j, trompos: [j.trompos[0], raro] };
  const r = lee(escribe(con), 1);
  assert.equal(r.rescatado, false);
  assert.deepEqual(r.juego.trompos[1], raro);
});
test("lo nuevo roto de verdad vuelve a salir de lo de antes, y se aparta", () => {
  const a = aparato({ ...DE_SIEMPRE, [LLAVES.juego]: '{"v":2,"gana' });
  const caja = abre(a);
  assert.equal(caja.aviso(), "rescatado");
  assert.equal(caja.juego().ganadas.length, 7);
  assert.equal(a.hay.get(LLAVES.roto), '{"v":2,"gana');
});
test("miles de guardados descompuestos: siempre hay con qué jugar y lo sano sigue", () => {
  const r = azar(9);
  const una = (l) => l[Math.floor(r() * l.length)];
  const BASURA = [null, 7, "x", [], {}, -1, [null], { id: "g1" }, "t1"];
  const j = lleno();
  /** Cambia una rama al azar por basura. → por dónde iba. */
  const rompe = (o) => {
    const camino = [];
    let donde = o;
    const hondo = 1 + Math.floor(r() * 4);
    for (let k = 0; k < hondo; k++) {
      const clave = una(Object.keys(donde));
      camino.push(clave);
      const sigue = donde[clave];
      const hoja = !sigue || typeof sigue !== "object";
      if (k === hondo - 1 || hoja || !Object.keys(sigue).length) {
        donde[clave] = una(BASURA);
        return camino;
      }
      donde = sigue;
    }
    return camino;
  };
  for (let k = 0; k < 2000; k++) {
    const d = structuredClone(j);
    const [rama] = rompe(d);
    const { juego: q } = lee(escribe(d), SEMILLA);
    const t = activo(q);
    assert.ok(Object.values(armadoDe(q, t)).every(Boolean));
    assert.ok(Object.values(danoDe(q, t)).every((n) => n < 3));
    assert.equal(new Set(q.ganadas.map((e) => e.id)).size, q.ganadas.length);
    assert.ok(q.campanas[CUADRA].paso <= CAMPANAS[CUADRA].pasos.length);
    // Una rama rota no se lleva a las demás.
    const todas = (x) => [
      ...x.ganadas,
      ...x.campanas[CUADRA].prendas.map((p) => p.pieza),
    ];
    if (!["ganadas", "campanas"].includes(rama))
      assert.equal(todas(q).length, todas(j).length, rama);
    if (rama !== "trompos") assert.equal(q.trompos.length, 2, rama);
    // Y lo rescatado ya queda bien.
    assert.equal(lee(escribe(q), 1).rescatado, false, JSON.stringify(d));
  }
});
