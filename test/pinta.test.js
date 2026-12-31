// La pinta: única, sin tocar la física y con un nombre que se lee.
import assert from "node:assert/strict";
import test from "node:test";
import { estado } from "../src/partida/dano.js";
import { armados, armar } from "../src/piezas/catalogo.js";
import {
  COLORES,
  contraria,
  LARGO,
  NOMBRES,
  pinta,
} from "../src/piezas/pinta.js";
import { TINTA, TINTAS } from "../src/piezas/tintas.js";

// Contraste de WCAG entre dos colores «#rrggbb».
const brillo = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => {
  const [x, y] = [brillo(a), brillo(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test("la pinta sale de su semilla y no toca la forma", () => {
  assert.deepEqual(pinta(5), pinta(5));
  const vistas = new Set(
    Array.from({ length: 200 }, (_, i) =>
      // Sin la semilla: tienen que verse distintas, no solo llamarse distinto.
      JSON.stringify({ ...pinta(i), semilla: 0, raspones: 0 }),
    ),
  );
  assert.ok(vistas.size >= 199, `${vistas.size} de 200`);
  for (const a of armados()) assert.deepEqual(armar(a), armar({ ...a }));
});

test("el nombre se lee: resalta de su fondo o de su contorno", () => {
  for (const { base, cara, filo, tapa } of COLORES) {
    assert.ok(
      contraste(TINTAS[cara], TINTAS[base]) >= 3 ||
        contraste(TINTAS[cara], TINTA) >= 6 ||
        contraste(TINTAS[base], TINTA) >= 6,
      `${cara} sobre ${base}`,
    );
    assert.notEqual(cara, base);
    assert.notEqual(filo, base);
    assert.notEqual(tapa, base);
  }
});

test("los nombres no se repiten y caben en la panza", () => {
  assert.equal(new Set(NOMBRES).size, NOMBRES.length);
  for (const n of NOMBRES) assert.ok(n.length <= LARGO, n);
});

test("el estado concuerda con su pieza", () => {
  assert.equal(estado("cuerpo", 2), "cuerpo rajado");
  assert.equal(estado("punta", 3), "punta rota");
});

test("el rival no sale de tu color ni con tu nombre", () => {
  const mia = { ...pinta(3), nombre: NOMBRES[0] };
  for (let i = 0; i < 200; i++) {
    let n = i;
    const suya = contraria(mia, () => n++);
    assert.notEqual(suya.colores.base, mia.colores.base);
    assert.notEqual(suya.nombre, mia.nombre);
  }
});
