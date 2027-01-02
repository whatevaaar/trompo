// Las mañas (ADR 0029): cada vecino trae la suya, son puro dato, nadie hace
// trampa y sin maña la mano es la de siempre. Cuánto ganan lo mide el balance.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { elenco } from "../src/dibujo/rivales/vecinos.js";
import { BARRANCO, relieveDe } from "../src/fisica/relieve.js";
import { vec } from "../src/base/vec.js";
import { ROTA } from "../src/partida/dano.js";
import { giroNominal, zonaDe } from "../src/partida/lanzar.js";
import { antojo, espera, hambre } from "../src/partida/estilo.js";
import { CAMPANAS, CUADRA } from "../src/piezas/campanas.js";
import { MANAS, conMana } from "../src/partida/manas.js";
import { JUICIO, MANOS, piensa, tiroDe } from "../src/partida/manos.js";
import { ronda } from "../src/partida/ronda.js";
import { azar } from "../src/base/rng.js";
import { armar } from "../src/piezas/catalogo.js";
import { juega } from "../tools/juega.js";
import { CONTRAS, quien } from "../tools/manas.js";

const A = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
const vecinos = Object.values(elenco).flat();
const estilos = Object.entries(MANAS);

/** Los dos firmes en la mesa, a esa distancia del centro cada uno. */
function enMesa(x0, x1, relieve) {
  const r = ronda(A, A, undefined, relieve);
  [x0, x1].forEach((x, i) => {
    const l = r.lados[i];
    const { trompo: t } = l;
    t.pos = vec(x, t.forma.cm, 0);
    t.vel = vec();
    t.L = vec(0, giroNominal(t) * t.forma.giro, 0);
    t.dentro = l.lanzado = true;
  });
  return r;
}

test("cada vecino trae su maña y ninguna sobra", () => {
  assert.deepEqual(
    vecinos.map((v) => v.mana).sort(),
    Object.keys(MANAS).sort(),
  );
  for (const [id, { armado }] of estilos) assert.ok(armar(armado), id);
  const estilo = new Set(estilos.map(([, m]) => JSON.stringify(m.estilo)));
  assert.equal(estilo.size, estilos.length);
});
test("la maña es puro dato, y no le cambia nada a la mano del nivel", () => {
  const antes = JSON.stringify(MANOS);
  for (const [id, mana] of estilos) {
    assert.deepEqual(mana, JSON.parse(JSON.stringify(mana)), id);
    for (const nivel of Object.keys(MANOS)) conMana(nivel, mana);
  }
  assert.equal(JSON.stringify(MANOS), antes);
});
test("nadie hace trampa: lo que sabe su mano lo sigue diciendo el nivel", () => {
  const DEL_NIVEL = ["tino", "pulso", "adelanta", "reaccion", "yerra"];
  for (const [id, { estilo, novato }] of estilos) {
    for (const k of [...DEL_NIVEL, "orilla", "fuerza", "lee"])
      assert.ok(!(k in { ...estilo, ...novato }), `${id} toca ${k}`);
    for (const nivel of Object.keys(MANOS)) {
      const suya = conMana(nivel, MANAS[id]);
      assert.ok(
        suya.reaccion[0] >= MANOS.experto.reaccion[0],
        `${id} ${nivel}: nadie contesta antes que la experta`,
      );
      assert.ok((suya.lee ?? JUICIO.lee) >= JUICIO.lee);
    }
  }
});
test("lo suavizado en novato no toca a los demás niveles", () => {
  const { estilo, novato } = MANAS.chispa;
  assert.ok(novato);
  for (const nivel of ["aprendiz", "experto"])
    assert.deepEqual(conMana(nivel, MANAS.chispa), {
      ...MANOS[nivel],
      ...estilo,
    });
  assert.equal(conMana("novato", MANAS.chispa).madre, novato.madre);
});
test("lo que afina un paso de la campaña va encima de la maña, y solo ahí", () => {
  for (const { nivel, contra, mano } of CAMPANAS[CUADRA].pasos)
    for (const id of contra) {
      const n = contra.length + 1;
      const sin = conMana(nivel, MANAS[id], n);
      assert.deepEqual(conMana(nivel, MANAS[id], n, mano), { ...sin, ...mano });
      for (const campo of Object.keys(mano ?? {})) assert.ok(campo in sin);
    }
});
test("sin maña, las rondas salen idénticas a las de antes", () => {
  // Jugadas con el código de antes de las mañas. Si cambias la física o la mano a
  // propósito, estas cifras cambian: vuelve a escribirlas. Quién gana, golpes, sucesos,
  // cuánto dura y dónde acabó el primero.
  const ANTES = JSON.parse(
    fs.readFileSync(new URL("./sin-mana.json", import.meta.url), "utf8"),
  );
  for (const { nivel, azotea, rondas } of ANTES)
    rondas.forEach((antes, k) => {
      const lado = (mano) => ({ armado: A, mano });
      const j = juega(lado(nivel), lado("experto"), {
        semilla: k,
        abre: k % 2,
        relieve: azotea ? BARRANCO : undefined,
      });
      const { x } = j.ronda.lados[0].trompo.pos;
      assert.deepEqual(
        [j.gana, j.golpes, j.sucesos.length, +j.t.toFixed(3), +x.toFixed(6)],
        antes,
        `${nivel} ${k}`,
      );
    });
});
test("el jalón se reconoce: Chícharo, nunca con madre; Chispa, con madre", () => {
  const r = enMesa(-8, 8);
  const zonas = (id, nivel) => {
    const rand = azar(5);
    const mano = conMana(nivel, MANAS[id]);
    const n = 200;
    const cuenta = { corto: 0, bueno: 0, madre: 0 };
    for (let k = 0; k < n; k++)
      cuenta[zonaDe(tiroDe(r, 1, mano, rand).jalon)] += 1 / n;
    return cuenta;
  };
  for (const nivel of Object.keys(MANOS))
    assert.ok(zonas("chicharo", nivel).madre < 0.02, nivel);
  assert.ok(zonas("chispa", "experto").madre > 0.95);
  // De novata no siempre le sale, pero todavía se le nota.
  const novata = zonas("chispa", "novato").madre;
  assert.ok(novata > 0.35 && novata < 0.65, `${novata}`);
});
test("Don Clavo se planta si se le acercan, y se queda", () => {
  const mano = conMana("experto", MANAS.clavo);
  const r = enMesa(-4, 4);
  assert.equal(espera(r, 1, mano), false, "nadie viene");
  r.lados[0].trompo.vel = vec(30, 0, 0);
  assert.equal(espera(r, 1, mano), true, "ahí viene");
  assert.equal(espera(r, 1, MANOS.experto), false, "sin maña, no espera");
  r.lados[1].planta = 1;
  r.lados[0].trompo.vel = vec();
  assert.equal(espera(r, 1, mano), true, "ya plantado, no se mueve");
  r.lados[0].trompo.pos.x = -20;
  assert.equal(espera(r, 1, mano), false, "se fue");
});
test("Doña Aguja guarda la picada para el plantado y el rajado", () => {
  const mano = conMana("experto", MANAS.aguja);
  const r = enMesa(-6, 6);
  const antes = hambre(r, 1, mano);
  assert.ok(antes < 0.3);
  assert.equal(hambre(r, 1, MANOS.experto), 1);
  r.lados[0].planta = 1;
  assert.equal(hambre(r, 1, mano), 1);
  r.lados[0].trompo.vel = vec(40, 0, 0);
  assert.equal(hambre(r, 1, mano), antes, "todavía se resbala");
  r.lados[0].piezas.cuerpo = ROTA - 1;
  assert.equal(hambre(r, 1, mano), 1);
});
test("medir a dónde va el otro no lo mueve", () => {
  const mano = { ...conMana("experto", MANAS.aguja), embiste: "nunca" };
  const r = enMesa(-9, 9);
  Object.assign(r.lados[0], { planta: 1, aprieta: true });
  r.lados[0].trompo.vel = vec(3, 0, 2);
  const antes = JSON.stringify(r.lados[0]);
  piensa(r, 1, mano, () => 0.001);
  assert.ok(r.lados[1].pica, "le tiró");
  assert.equal(JSON.stringify(r.lados[0]), antes);
});
test("Paloma empuja para afuera, y Chispa mientras trae con qué", () => {
  const paloma = conMana("experto", MANAS.paloma);
  const afuera = antojo(enMesa(15, 5, BARRANCO), 1, paloma);
  const adentro = antojo(enMesa(5, 15, BARRANCO), 1, paloma);
  assert.ok(afuera > 10 * adentro, `${afuera} ${adentro}`);
  const chispa = conMana("experto", MANAS.chispa);
  const r = enMesa(-6, 6);
  const fresca = antojo(r, 1, chispa);
  r.lados[1].trompo.L.y /= 2;
  assert.ok(fresca > 2 * antojo(r, 1, chispa));
});
test("Paloma y La Seño escogen el lado según tu giro; los demás, a la derecha", () => {
  const PESADO = { ...A, cuerpo: "ancho" };
  const echa = (id, suyo, yo, lugar) => {
    const r = ronda(yo, A, undefined, relieveDe(lugar));
    if (suyo) {
      r.lados[0].lanzado = true;
      r.lados[0].trompo.L.y = suyo * 400 * r.lados[0].trompo.forma.giro;
    }
    return tiroDe(r, 1, conMana("experto", MANAS[id]), azar(1)).mano;
  };
  for (const suyo of [1, -1]) {
    assert.equal(echa("paloma", suyo, A, "azotea"), -suyo, "para sacarte");
    assert.equal(echa("paloma", suyo, A, "patio"), suyo);
    assert.equal(echa("seno", suyo, PESADO, "patio"), -suyo, "para moverte");
    assert.equal(echa("seno", suyo, A, "patio"), suyo);
    assert.equal(echa("clavo", suyo, PESADO, "azotea"), 1);
  }
  for (const [id] of estilos) assert.equal(echa(id, 0, PESADO, "azotea"), 1);
});
test("toda ronda con maña acaba, también contra quien le sabe", () => {
  for (const [id] of estilos)
    for (const nivel of Object.keys(MANOS))
      for (const relieve of [undefined, BARRANCO]) {
        const otro = CONTRAS[id] ? `${nivel}-${id}` : nivel;
        const j = juega(quien(`${nivel}+${id}`), quien(otro), {
          semilla: 77,
          relieve,
        });
        assert.notEqual(j.gana, null, `${id} ${nivel}`);
      }
});
