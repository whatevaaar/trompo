import assert from "node:assert/strict";
import test from "node:test";
import { camino } from "../src/interfaz/camino.js";
import { aDedo } from "../src/interfaz/blancos.js";
import { completa, eleccion, GRUPOS } from "../src/interfaz/opciones.js";
import { resorte } from "../src/dibujo/cerillera/resorte.js";
import { escribe, lee } from "../src/piezas/ficha.js";

/** Un historial de navegador, sin navegador: `sal` cuenta las veces que «atrás»
 * se fue de la página. `lento` no se mueve hasta que `llega`, como los de
 * verdad. */
function historial(lento = false) {
  const pila = [null];
  let i = 0;
  let alMover = () => {};
  const espera = [];
  function mueve(n) {
    if (i + n < 0) h.sal++;
    if (!n || !(i + n in pila)) return;
    i += n;
    alMover();
  }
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
      if (lento) espera.push(n);
      else mueve(n);
    },
    llega() {
      while (espera.length) mueve(espera.shift());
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
  return { h, v, va, juega, atras: () => h.go(-1), llega: h.llega };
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
test("de Inicio también se juega, sin pasar por La reta: salir da a Inicio", () => {
  const { h, v, va, atras } = arma();
  va.juega();
  v.partida = true;
  assert.deepEqual([v.pantalla, h.state.hondo], ["juego", 2]);
  atras();
  assert.ok(v.abierta);
  va.inicio();
  assert.deepEqual([v.pantalla, h.state.hondo], ["inicio", 0]);
  h.go(1);
  assert.equal(v.pantalla, "inicio");
  assert.equal(h.sal, 0);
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
test("en la caja, atrás deshace un paso a la vez", () => {
  const { h, v, va, atras } = arma();
  va.abre("tesoros");
  va.abre("pieza");
  atras();
  assert.equal(v.pantalla, "tesoros");
  // Acomodar toma el lugar de la pieza: cancelar da a la caja.
  va.abre("pieza");
  va.cambia("acomoda");
  assert.equal(h.state.hondo, 2);
  va.cierra();
  assert.deepEqual([v.pantalla, h.state.hondo], ["tesoros", 1]);
  va.cierra();
  assert.deepEqual([v.pantalla, h.state.hondo], ["inicio", 0]);
  assert.equal(h.sal, 0);
});
test("recargar con una pieza abierta deja la caja", () => {
  for (const [encima, abajo] of [
    ["pieza", "tesoros"],
    ["acomoda", "tesoros"],
    ["paga", "taller"],
  ]) {
    const { h, va } = arma();
    va.abre(abajo);
    va.abre(encima);
    const otra = arma(h);
    assert.deepEqual([otra.v.pantalla, h.state.hondo], [abajo, 1]);
    // Adelante tampoco la revive.
    h.go(1);
    assert.deepEqual([otra.v.pantalla, h.state.hondo], [abajo, 1]);
  }
});
test("si el navegador tarda en regresar, manda la pantalla que se ve", () => {
  const { h, v, va, llega } = arma(historial(true));
  va.abre("tesoros");
  // Se cierra y se vuelve a abrir antes de que llegue el regreso.
  va.cierra();
  va.abre("tesoros");
  llega();
  assert.deepEqual([v.pantalla, h.state.hondo], ["tesoros", 1]);
  // Se cierran las dos de un jalón: no sale del juego.
  va.abre("pieza");
  va.cierra();
  va.cierra();
  llega();
  assert.deepEqual([v.pantalla, h.state.hondo], ["inicio", 0]);
  assert.equal(h.state.pantalla, "inicio");
  assert.equal(h.sal, 0);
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
  // Los lugares llegaron después: empieza en el patio y lo demás no cambia. Las
  // piezas ahora las dice la colección (ADR 0032).
  const { mano, rival } = elige;
  assert.deepEqual(completa(ficha.elige), {
    mano,
    rival,
    lugar: "patio",
    va: "mentis",
  });
  assert.deepEqual(ficha.elige, elige);
  assert.deepEqual(lee(escribe(ficha)), ficha);
});
test("lo que falta o ya no existe queda en su inicial", () => {
  const { rival, mano } = completa({ rival: "campeón", mano: "zurda" });
  assert.deepEqual([rival, mano], ["aprendiz", "zurda"]);
  assert.deepEqual(completa(), completa({}));
});
test("se escoge lo que existe, y avisa si cambió", () => {
  const e = eleccion({ semilla: 7, nombre: "Doña Mari", elige: {} }, "");
  assert.ok(e.pon("rival", "experto"));
  assert.ok(!e.pon("rival", "experto"));
  assert.ok(!e.pon("rival", "campeón"));
  assert.ok(!e.pon("nada", "experto"));
  assert.ok(!e.pon("punta", "clavo"), "eso es de la colección");
  assert.equal(e.de("rival"), "experto");
  e.otraMano();
  assert.equal(e.de("mano"), "zurda");
  e.otraMano();
  assert.equal(e.de("mano"), "derecha");
  assert.ok(!e.nombra("  Doña Mari "));
  assert.ok(e.nombra(""));
  assert.equal(e.nombre(), "");
  assert.deepEqual(e.todo(), { ...completa(), rival: "experto" });
});
test("lo que se toca mide como un dedo y no se sale de la pantalla", () => {
  for (const [m, quiere] of [
    [
      { x: 100, y: 100, w: 80, h: 60 },
      { x: 100, y: 100, w: 80, h: 60 },
    ],
    [
      { x: 100, y: 100, w: 20, h: 60 },
      { x: 87, y: 100, w: 46, h: 60 },
    ],
    [
      { x: -30, y: 620, w: 60, h: 60 },
      { x: 0, y: 594, w: 46, h: 46 },
    ],
  ])
    assert.deepEqual(aDedo(m, 360, 640), quiere);
});
test("el resorte llega, aunque un cuadro tarde; con calma, de una vez", () => {
  for (const [dt, calma] of [
    [1 / 60, false],
    [1 / 4, false],
    [1 / 60, true],
  ]) {
    const r = resorte(0, 150, 19, calma);
    r.meta = 1;
    for (let i = 0; i < (calma ? 1 : 240); i++) r.avanza(dt);
    assert.ok(Math.abs(r.x - 1) < 0.01, `${dt} ${r.x}`);
  }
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
