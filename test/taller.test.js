// El taller y la mesa de pintura (ADR 0042): qué piezas hay y de dónde salen, qué se dice
// de ellas, que cualquier color se pueda escoger y cómo anda la prueba. Lo que se ve lo
// revisan los recorridos.
import assert from "node:assert/strict";
import test from "node:test";
import { cualDe, CUANTOS } from "../src/dibujo/fierros.js";
import { armario } from "../src/interfaz/armario.js";
import { LLAVES, archivo } from "../src/interfaz/archivo.js";
import {
  comoVa,
  frase,
  hazlo,
  nota,
  seOye,
} from "../src/interfaz/banco/dichos.js";
import { seOyen } from "../src/interfaz/caja.js";
import {
  empieza,
  pasoDe,
  pide,
  sena,
  termina,
} from "../src/partida/campana.js";
import { apartados, estampas, susSemillas } from "../src/partida/cuadra.js";
import { prueba } from "../src/partida/prueba.js";
import { cartas, probando, quienDa } from "../src/piezas/banco.js";
import { MEDIDAS, diceDe } from "../src/piezas/caracter.js";
import { CABEZAS, CUERPOS, LUGARES, PUNTAS } from "../src/piezas/catalogo.js";
import { combina } from "../src/piezas/combina.js";
import { CAMBIOS, compara, queCambia } from "../src/piezas/comparar.js";
import { activo, nuevo, pon } from "../src/piezas/juego.js";
import { escribe } from "../src/piezas/lectura.js";
import { OPCIONES, abiertas, deSemilla, seLee } from "../src/piezas/pintado.js";
import { VECINOS } from "../src/piezas/trofeos.js";

const SANAS = { punta: 0, cuerpo: 0, cabeza: 0 };
const MODELOS = { punta: PUNTAS, cuerpo: CUERPOS, cabeza: CABEZAS };
const empezada = (j) =>
  empieza(j, susSemillas(j, pasoDe(j).contra), pide(j)?.id ?? null).juego;
const juega = (j, gano) => {
  const va = empezada(j);
  return termina(va, sena(va), { gano, mias: SANAS }).juego;
};
const conTodo = (j) =>
  j.ganadas.reduce((va, e) => {
    const r = pon(va, va.activo, e.lugar, e.id);
    return r.ok ? r.juego : va;
  }, j);
/** Venció tantos pasos, con todo puesto. */
function hasta(n) {
  let j = nuevo(7);
  for (let i = 0; i < n; i++) j = juega(conTodo(j), true);
  return conTodo(j);
}
const suArmario = (j) => {
  const m = new Map([[LLAVES.juego, escribe(j)]]);
  const caja = archivo(1, {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  });
  return { ...armario(caja), juego: caja.juego };
};
const ver = (j, lugar) => cartas(j, lugar).map((c) => [c.pieza.modelo, c.como]);

test("quien empieza ve las tres de siempre y quién trae las demás", () => {
  const j = nuevo(7);
  assert.deepEqual(ver(j, "cuerpo"), [
    ["panzon", "tuya"],
    ["alto", "falta"],
    ["ancho", "falta"],
  ]);
  for (const lugar of LUGARES)
    for (const c of cartas(j, lugar)) {
      assert.equal(c.puesta, c.como === "tuya");
      if (c.como !== "falta") continue;
      assert.ok(
        VECINOS[c.vecino],
        `${lugar} ${c.pieza.modelo} no sale de nadie`,
      );
      assert.match(nota(c, "", 3), new RegExp(`da ${VECINOS[c.vecino]} en`));
      assert.equal(comoVa(c, true), `de ${VECINOS[c.vecino]}`);
    }
  assert.equal(quienDa("punta", "chata"), "clavo");
  assert.equal(quienDa("punta", "clavo"), "aguja");
  assert.equal(quienDa("cabeza", "corona"), "chispa");
});
test("nada que se diga de una cabeza suena a que se arriesga", () => {
  const { juego, ...suyo } = suArmario(hasta(7));
  const puestas = { ...activo(juego()).puestas };
  for (const c of cartas(juego(), "cabeza")) {
    const dicen = [nota(c, "", 3), comoVa(c, true), seOye(c), frase(c, "domo")];
    assert.doesNotMatch(dicen.join(" "), /apuest|arriesg|pierd|qued/i);
  }
  // Con pura cabeza ganada puesta no hay nada que poner en juego.
  for (const lugar of ["punta", "cuerpo"]) assert.ok(suyo.quita(lugar));
  assert.equal(activo(juego()).puestas.cabeza, puestas.cabeza);
  assert.deepEqual(suyo.conQueApostar(), { puesta: false, hay: true });
});
test("lo ganado, lo que se quedó un vecino y lo que trae otro trompo se distinguen", () => {
  const ganado = hasta(3);
  const suyo = cartas(ganado, "cuerpo").find((c) => c.puesta);
  assert.deepEqual([suyo.pieza.modelo, suyo.vecino], ["alto", "cuete"]);
  assert.equal(seOye(suyo), "alto, era de El Cuete, puesto");
  // Paloma se queda con una.
  const sin = juega(ganado, false);
  const [{ pieza }] = sin.campanas.cuadra.prendas;
  const ida = cartas(sin, pieza.lugar).find((c) => c.como === "prenda");
  assert.equal(ida.pieza.id, pieza.id);
  assert.match(nota(ida, "", 3), /^Paloma se l[oa] quedó\. Gánale/);
  // Con el trompo de La Seño, lo del tuyo sigue en el tuyo.
  const dos = { ...hasta(9), activo: "t2" };
  const otra = cartas(dos, "cabeza").find((c) => c.como === "otro");
  assert.equal(otra.en.id, "t1");
  assert.match(nota(otra, "", 3), /¿Se la pasas a éste\?/);
});
test("pasarle una pieza a otro trompo deja la de siempre en el que la traía", () => {
  const a = suArmario({ ...hasta(9), activo: "t2" });
  const { pieza } = cartas(a.juego(), "cabeza").find((c) => c.como === "otro");
  assert.ok(a.pon("cabeza", pieza.id));
  const [t1, t2] = a.juego().trompos;
  assert.equal(t2.puestas.cabeza, pieza.id);
  assert.equal(t1.puestas.cabeza, "inicial-cabeza-plana");
  assert.ok(a.quita("cabeza"));
  assert.equal(a.juego().trompos[1].puestas.cabeza, "inicial-cabeza-plana");
});
test("la rota no se pone, y con una partida a medias nada se mueve", () => {
  const j = hasta(3);
  const [ancho] = j.ganadas;
  const rotas = {
    ...j,
    ganadas: j.ganadas.map((e) => ({ ...e, estado: 3 })),
    trompos: nuevo(7).trompos,
  };
  const a = suArmario(rotas);
  assert.ok(!a.pon("cuerpo", ancho.id));
  const rota = cartas(rotas, "cuerpo").find((c) => c.pieza.id === ancho.id);
  assert.equal(comoVa(rota, true), "roto");
  assert.equal(nota(rota, "", 3), "Está roto: se compone cuando ganes.");
  const b = suArmario(empezada(j));
  assert.ok(!b.pon("cuerpo", ancho.id) && !b.quita("cuerpo"));
  assert.equal(b.aMedias(), "Primero acaba con Paloma");
  const otra = cartas(b.juego(), "cuerpo").find((c) => !c.puesta);
  assert.equal(nota(otra, b.aMedias(), 3), "Primero acaba con Paloma.");
});
test("probarse una no la pone, y trae su daño y su sello", () => {
  const j = hasta(3);
  const golpeada = { ...j.ganadas[0], estado: 2 };
  const antes = structuredClone(j);
  const q = probando(j, golpeada);
  assert.deepEqual(
    [q.armado.cuerpo, q.dano.cuerpo, q.sellos.cuerpo.vecino],
    ["ancho", 2, "chicharo"],
  );
  assert.equal(q.sellos.punta.vecino, "clavo");
  assert.deepEqual(j, antes);
  const [panzon] = cartas(j, "cuerpo");
  assert.equal(probando(j, panzon.pieza).sellos.cuerpo, undefined);
});

test("toda comparación se lee corta, y una cabeza no promete nada", () => {
  for (const lugar of LUGARES) {
    const modelos = Object.keys(MODELOS[lugar]);
    for (const que of Object.keys(CAMBIOS[lugar]))
      assert.ok(MEDIDAS[lugar][que], `${que} no está medido`);
    for (const a of modelos)
      for (const b of modelos.filter((m) => m !== a)) {
        const dice = queCambia(lugar, a, b);
        assert.match(dice, /^[A-ZÁÉÍÓÚ].*\.$/);
        assert.ok(dice.length <= 80, dice);
        const cuerdas = compara(lugar, a, b);
        assert.equal(cuerdas.length, lugar === "cabeza" ? 0 : 3);
        for (const c of cuerdas) {
          assert.ok(!c.rotulo.endsWith(" a"), c.rotulo);
          assert.ok(c.de > 0 && c.de <= 1 && c.a > 0 && c.a <= 1);
        }
        if (lugar === "cabeza") assert.match(dice, /adorno/);
      }
    assert.match(queCambia(lugar, modelos[0], modelos[0]), /Juega igual/);
  }
});
test("entre dos cuerpos siempre hay un pro y un contra", () => {
  const modelos = Object.keys(CUERPOS);
  for (const a of modelos)
    for (const b of modelos.filter((m) => m !== a))
      assert.match(queCambia("cuerpo", a, b), /\. Pero /, `${a} por ${b}`);
  assert.equal(
    queCambia("cuerpo", "ancho", "alto"),
    "Embiste más rápido. Pero los golpes lo avientan más.",
  );
  assert.equal(
    queCambia("cuerpo", "panzon", "ancho"),
    "Los golpes lo avientan menos. Pero embiste más lento.",
  );
  assert.equal(
    queCambia("punta", "bola", "chata"),
    "Se ladea menos y se pasea más.",
  );
  assert.equal(
    queCambia("punta", "chata", "clavo"),
    "Se pasea menos. Pero se ladea más.",
  );
});
test("ponérselo y ponérsela: cada pieza con su género", () => {
  assert.equal(hazlo("Ponér", "cuerpo"), "Ponérselo");
  assert.equal(hazlo("Quitár", "punta"), "Quitársela");
  const [c] = cartas(nuevo(7), "punta");
  assert.equal(frase(c, "bola"), diceDe("punta", "bola"));
});

test("cualquier color se puede escoger en cualquier parte y el nombre se lee", () => {
  for (const ganadas of [[], ["turquesa"], ["turquesa", "rosa"]])
    for (let semilla = 0; semilla < 40; semilla++) {
      const g = deSemilla(semilla);
      for (const campo of Object.keys(OPCIONES))
        for (const { id } of abiertas(campo, ganadas)) {
          const { pinta, movio } = combina(g, campo, id, ganadas);
          assert.equal({ ...pinta, ...pinta.colores }[campo], id);
          assert.ok(seLee(pinta.colores), JSON.stringify(pinta.colores));
          assert.ok(!movio.includes(campo) && !movio.includes("tapa"));
          // Lo que no se movió sigue como estaba.
          for (const c of ["base", "cara", "filo", "tapa"])
            if (c !== campo && !movio.includes(c))
              assert.equal(pinta.colores[c], g.colores[c]);
        }
    }
});
test("si hay que mover algo se usan sus propios colores, y lo ajeno no entra", () => {
  const g = deSemilla(7);
  const colores = { base: "azul", cara: "papel", filo: "oro", tapa: "rojo" };
  const r = combina({ ...g, colores }, "base", "papel", []);
  assert.deepEqual(r.movio, ["cara"]);
  assert.ok(Object.values(colores).includes(r.pinta.colores.cara));
  assert.deepEqual(combina(g, "base", "rosa", []), { pinta: g, movio: [] });
});

test("la prueba es la física de verdad: la chata pasea más que el clavo", () => {
  const camina = (punta) => {
    const va = prueba({ punta, cuerpo: "panzon", cabeza: "plana" }, false);
    let [largo, antes, pose] = [0, null, va.avanza(1 / 60)];
    let cuadros = 0;
    while (pose) {
      const { x, z } = pose.pos;
      if (antes) largo += Math.hypot(x - antes.x, z - antes.z);
      antes = pose.pos;
      assert.ok(pose.giro > 0 && Number.isFinite(x + z));
      pose = va.avanza(1 / 60);
      assert.ok(cuadros++ < 600, "nunca acaba");
    }
    return largo;
  };
  const [chata, bola, clavo] = ["chata", "bola", "clavo"].map(camina);
  assert.ok(chata > bola && bola > clavo, `${chata} ${bola} ${clavo}`);
  const zurda = prueba(
    { punta: "bola", cuerpo: "panzon", cabeza: "plana" },
    true,
  );
  assert.ok(zurda.avanza(1 / 60).giro < 0);
});

test("todos los vecinos tienen su fierro, y cada uno el suyo", () => {
  const suyos = Object.keys(VECINOS).map(cualDe);
  assert.equal(new Set(suyos).size, CUANTOS);
  assert.ok(suyos.every((n) => n >= 0));
  assert.equal(cualDe(undefined), -1);
  assert.equal(cualDe("nadie"), -1);
});
test("la tapa lleva las siete estampas y la caja dice qué trompos faltan", () => {
  assert.ok(estampas(nuevo(7)).every((e) => e.es === null));
  const j = hasta(3);
  assert.deepEqual(
    estampas(j).map((e) => e.es),
    ["normal", "dorada", "dorada", null, null, null, null],
  );
  // En el orden de la campaña, sin las juntas.
  assert.deepEqual(
    estampas(j).map((e) => e.vecino),
    ["chicharo", "clavo", "cuete", "paloma", "aguja", "chispa", "seno"],
  );
  assert.match(
    seOyen(estampas(j)),
    /tapa: Chícharo; Don Clavo, dorada; El Cuete, dorada\. Faltan: Paloma/,
  );
  assert.equal(apartados(j).length, 2);
  assert.deepEqual(
    apartados(hasta(9)).map((a) => a.quien),
    ["el de las 7 doradas"],
  );
  assert.equal(activo(hasta(9)).id, "t1");
});
