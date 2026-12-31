import assert from "node:assert/strict";
import test from "node:test";
import { camino } from "../src/interfaz/camino.js";
import { completa, GRUPOS } from "../src/interfaz/opciones.js";
import { escribe, lee } from "../src/piezas/ficha.js";

/** Un historial de navegador, sin navegador: `sal` cuenta las veces que «atrás»
 * se fue de la página. */
function historial() {
  const pila = [null];
  let i = 0;
  let alMover = () => {};
  const h = {
    sal: 0,
    get state() {
      return pila[i];
    },
    pushState(s) {
      pila.splice(++i, Infinity, s);
    },
    replaceState(s) {
      pila[i] = s;
    },
    go(n) {
      if (i + n < 0) h.sal++;
      if (!n || !(i + n in pila)) return;
      i += n;
      alMover();
    },
    oye: (f) => (alMover = f),
  };
  return h;
}
function arma(h = historial()) {
  const v = { pantalla: "inicio", partida: false, abierta: false };
  const va = camino(h, {
    pon(p, antes) {
      if (antes === "juego") v.partida = false;
      v.pantalla = p;
    },
    enPartida: () => v.partida,
    atras() {
      v.abierta = !v.abierta;
      if (!v.abierta) va.sigue();
    },
  });
  h.oye(va.regresa);
  va.arranca();
  const juega = () => {
    va.abre("reta");
    va.juega();
    v.partida = true;
  };
  return { h, v, va, juega, atras: () => h.go(-1) };
}

test("atrás regresa una pantalla, y solo desde Inicio sale del juego", () => {
  const { h, v, va, atras } = arma();
  for (const p of ["taller", "reta"]) {
    va.abre(p);
    assert.equal(v.pantalla, p);
    atras();
    assert.equal(v.pantalla, "inicio");
  }
  assert.equal(h.sal, 0);
  atras();
  assert.equal(h.sal, 1);
});
test("a media partida, atrás pregunta todas las veces y no sale", () => {
  const { h, v, juega, atras } = arma();
  juega();
  for (let i = 1; i < 7; i++) {
    atras();
    assert.equal(v.abierta, i % 2 === 1, `vez ${i}`);
    assert.equal(v.pantalla, "juego");
  }
  assert.equal(h.sal, 0);
});
test("salir de la partida da a Inicio, venga de donde venga", () => {
  for (const antes of [0, 1]) {
    const { h, v, va, juega, atras } = arma();
    juega();
    for (let i = 0; i < antes; i++) atras();
    va.inicio();
    assert.equal(v.pantalla, "inicio");
    assert.equal(h.state.hondo, 0);
    // Adelante no revive la partida.
    h.go(1);
    assert.equal(v.pantalla, "inicio");
    assert.equal(h.state.hondo, 0);
  }
});
test("acabada la partida, atrás da a Inicio sin preguntar", () => {
  const { h, v, juega, atras } = arma();
  juega();
  v.partida = false;
  atras();
  assert.deepEqual([v.pantalla, v.abierta], ["inicio", false]);
  assert.equal(h.state.hondo, 0);
});
test("recargar deja la misma pantalla; a media partida, Inicio", () => {
  const uno = arma();
  uno.va.abre("taller");
  assert.equal(arma(uno.h).v.pantalla, "taller");
  const otro = arma();
  otro.juega();
  const { h, v } = arma(otro.h);
  assert.equal(v.pantalla, "inicio");
  assert.equal(h.state.hondo, 0);
});

test("la ficha de la versión anterior carga completa", () => {
  const elige = {
    punta: "clavo",
    cuerpo: "alto",
    cabeza: "corona",
    mano: "zurda",
    rival: "experto",
  };
  const vieja = JSON.stringify({
    v: 1,
    semilla: 7,
    nombre: "Doña Mari",
    elige,
  });
  const ficha = lee(vieja);
  assert.deepEqual(completa(ficha.elige), elige);
  assert.equal(escribe({ ...ficha, elige: completa(ficha.elige) }), vieja);
});
test("lo que falta o ya no existe queda en su inicial", () => {
  const { rival, mano } = completa({ rival: "campeón", mano: "zurda" });
  assert.deepEqual([rival, mano], ["aprendiz", "zurda"]);
  assert.deepEqual(completa(), completa({}));
});
test("cada grupo tiene su nombre y su inicial es una de sus opciones", () => {
  const todos = Object.values(GRUPOS).flat();
  assert.equal(new Set(todos.map((g) => g.id)).size, todos.length);
  for (const { id, opciones, inicial } of todos)
    assert.ok(
      opciones.some(([o]) => o === inicial),
      id,
    );
});
