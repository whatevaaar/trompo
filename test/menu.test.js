import assert from "node:assert/strict";
import test from "node:test";
import { camino } from "../src/interfaz/camino.js";
import { aDedo } from "../src/interfaz/blancos.js";
import { resorte } from "../src/dibujo/cerillera/resorte.js";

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
  /** Por el camino completo, hasta la partida. */
  const juega = (...por) => {
    for (const p of por) va.abre(p);
    va.juega();
    v.partida = true;
  };
  /** Cuál se ve y cuántas entradas hay debajo. */
  const esta = () => [v.pantalla, h.state?.hondo ?? 0];
  return { h, v, va, juega, esta, atras: () => h.go(-1), llega: h.llega };
}

test("atrás regresa una pantalla a la vez, y solo desde Inicio sale del juego", () => {
  const { h, va, esta, atras } = arma();
  const por = ["cuadra", "vecino", "taller"];
  for (const [i, p] of por.entries()) {
    va.abre(p);
    assert.deepEqual(esta(), [p, i + 1]);
  }
  for (const p of ["vecino", "cuadra", "inicio"]) {
    atras();
    assert.equal(esta()[0], p);
  }
  assert.equal(h.sal, 0);
  atras();
  assert.equal(h.sal, 1);
});
test("adelante vuelve a abrir la que se cerró", () => {
  const { h, va, esta, atras } = arma();
  va.abre("cuadra");
  va.abre("vecino");
  atras();
  h.go(1);
  assert.deepEqual(esta(), ["vecino", 2]);
});
test("a media partida, atrás pregunta todas las veces y no sale", () => {
  const { h, v, juega, atras } = arma();
  juega("cuadra", "vecino");
  for (let i = 1; i < 7; i++) {
    atras();
    assert.equal(v.abierta, i % 2 === 1, `vez ${i}`);
    assert.equal(v.pantalla, "juego");
  }
  assert.equal(h.sal, 0);
});
test("la partida toma el lugar de donde se pidió, y de ella se va a donde sea", () => {
  for (const por of [[], ["vecino"], ["cuadra", "vecino"], ["rapida"]])
    for (const a of [
      [],
      ["cuadra"],
      ["vecino"],
      ["vecino", "taller"],
      ["cuadra", "estreno"],
    ])
      for (const veces of [0, 1]) {
        const { h, va, juega, esta, atras } = arma();
        juega(...por);
        for (let i = 0; i < veces; i++) atras();
        va.ve(...a);
        assert.deepEqual(esta(), [a.at(-1) ?? "inicio", a.length]);
        // Lo de abajo es lo que se pidió, no por donde se vino.
        for (const p of ["inicio", ...a].slice(0, -1).reverse()) {
          atras();
          assert.equal(esta()[0], p, `${por} → ${a}`);
        }
        assert.equal(h.sal, 0);
        // Adelante no revive la partida.
        h.go(1);
        assert.notEqual(esta()[0], "juego");
      }
});
test("acabada la partida, atrás da a donde se pidió, sin preguntar", () => {
  const { v, juega, esta, atras } = arma();
  juega("cuadra", "vecino");
  v.partida = false;
  atras();
  assert.deepEqual([...esta(), v.abierta], ["cuadra", 1, false]);
});
test("recargar deja la misma pantalla; a media partida, la de abajo", () => {
  const uno = arma();
  uno.va.abre("cuadra");
  uno.va.abre("taller");
  const otra = arma(uno.h);
  assert.deepEqual(otra.esta(), ["taller", 2]);
  otra.atras();
  assert.equal(otra.v.pantalla, "cuadra");
  const jugando = arma();
  jugando.juega("rapida");
  assert.deepEqual(arma(jugando.h).esta(), ["inicio", 0]);
});
test("en la caja, atrás deshace un paso a la vez", () => {
  const { h, va, esta, atras } = arma();
  va.abre("tesoros");
  va.abre("pieza");
  atras();
  assert.equal(esta()[0], "tesoros");
  // Acomodar toma el lugar de la pieza: cancelar da a la caja.
  va.abre("pieza");
  va.cambia("acomoda");
  assert.deepEqual(esta(), ["acomoda", 2]);
  va.cierra();
  assert.deepEqual(esta(), ["tesoros", 1]);
  va.cierra();
  assert.deepEqual(esta(), ["inicio", 0]);
  assert.equal(h.sal, 0);
});
test("lo que va de paso no se revive al recargar ni con adelante", () => {
  for (const [encima, abajo] of [
    ["pieza", "tesoros"],
    ["acomoda", "tesoros"],
    ["estreno", "cuadra"],
  ]) {
    const { h, va } = arma();
    va.abre(abajo);
    va.abre(encima);
    const otra = arma(h);
    assert.deepEqual(otra.esta(), [abajo, 1]);
    h.go(1);
    assert.deepEqual(otra.esta(), [abajo, 1]);
  }
});
test("si el navegador tarda en regresar, manda la pantalla que se ve", () => {
  const { h, va, esta, llega } = arma(historial(true));
  va.abre("tesoros");
  // Se cierra y se vuelve a abrir antes de que llegue el regreso.
  va.cierra();
  va.abre("tesoros");
  llega();
  assert.deepEqual(esta(), ["tesoros", 1]);
  // Se cierran las dos de un jalón: no sale del juego.
  va.abre("pieza");
  va.cierra();
  va.cierra();
  llega();
  assert.deepEqual(esta(), ["inicio", 0]);
  assert.deepEqual(h.state.pila, ["inicio"]);
  assert.equal(h.sal, 0);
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
