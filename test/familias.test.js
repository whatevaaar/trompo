// Las familias (ADR 0040): la de siempre no cambia, y las nuevas tienen su dibujo,
// caben en los 27 armados y dejan leer el nombre.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import test from "node:test";
import { TALLERES } from "../src/dibujo/familias/arte.js";
import { cargaFamilias, trajeDe } from "../src/dibujo/familias/familias.js";
import {
  ATLAS,
  CABEZA,
  HOMBRO,
  moldeaCabeza,
  moldeaCuerpo,
  PLANTA,
} from "../src/dibujo/familias/molde.js";
import {
  deCorrido,
  girando,
  LETRERO,
  quietaPorPasos,
  relievePorPasos,
  TEX,
} from "../src/dibujo/pintura.js";
import { silueta, tornea } from "../src/dibujo/torno.js";
import { armados, armar, nombre } from "../src/piezas/catalogo.js";
import { FAMILIAS, modelos, pintaDe } from "../src/piezas/familias.js";
import { conTrofeos, LARGO, pinta } from "../src/piezas/pinta.js";
import { TINTA } from "../src/piezas/tintas.js";
import { contraste } from "./contraste.js";

const PIXELES = new Uint8ClampedArray(TEX.ancho * TEX.alto * 4).map(
  (_, i) => i % 251,
);
// Antes de bajar su arte, se ve como los de siempre.
assert.equal(trajeDe(pintaDe("ring", "candado", "Yo")), null);
await cargaFamilias();
/** Un lienzo de mentiras que apunta todo lo que le piden. Las mismas órdenes, en
 * el mismo orden, pintan la misma imagen en cualquier máquina. */
function apunta() {
  const todo = createHash("sha256");
  const anota = (...que) =>
    todo.update(
      JSON.stringify(que, (_, v) =>
        typeof v === "number" ? Number(v.toFixed(6)) : v,
      ),
    );
  const fijas = {
    measureText: (t) => ({ width: t.length * 97 }),
    // Un dibujo cualquiera, siempre el mismo: lo que lee el barrido.
    getImageData: (x, y, w, h) => ({ data: PIXELES.subarray(0, w * h * 4) }),
  };
  const createElement = () => {
    const canvas = { lienzo: true };
    const g = new Proxy(
      { canvas },
      {
        get: (o, k) => {
          if (k in o) return o[k];
          return (...a) => {
            anota(k, a);
            return fijas[k]?.(...a);
          };
        },
        set: (o, k, v) => {
          anota(k, v);
          return Reflect.set(o, k, v);
        },
      },
    );
    return Object.assign(canvas, { getContext: () => g });
  };
  globalThis.document = { createElement };
  globalThis.Path2D ??= class {
    constructor(d) {
      this.d = d;
    }
    rect() {}
  };
  return () => todo.digest("hex").slice(0, 16);
}
/** Las órdenes de las cuatro pinturas de un trompo. */
function huella(p) {
  const acaba = apunta();
  const g = deCorrido(quietaPorPasos(p));
  deCorrido(quietaPorPasos(p, 1 / 2));
  deCorrido(relievePorPasos(p));
  girando(g, p.semilla);
  return acaba();
}

test("la familia actual se pinta igual que antes de haber familias", () => {
  const antes = JSON.parse(
    fs.readFileSync(new URL("./patio.json", import.meta.url), "utf8"),
  );
  for (const [semilla, suya] of Object.entries(antes.semillas))
    assert.equal(huella(pinta(Number(semilla))), suya, `semilla ${semilla}`);
  const ganada = conTrofeos(pinta(1), {
    cabeza: pinta(5),
    cuerpo: pinta(77),
    punta: pinta(9),
  });
  assert.equal(huella(ganada), antes.ganada);
  for (let i = 0; i < 200; i++) assert.equal(trajeDe(pinta(i)), null);
});

test("cada modelo tiene su dibujo, y cada dibujo su modelo", () => {
  const ids = modelos().map(({ familia, modelo }) => `${familia}/${modelo}`);
  assert.deepEqual(ids, [
    "merced/yunque",
    "merced/bascula",
    "ring/candado",
    "atomicos/grillo",
    "atomicos/canica-7",
  ]);
  const dibujos = Object.entries(TALLERES).flatMap(([f, t]) =>
    Object.keys(t.dibujos).map((m) => `${f}/${m}`),
  );
  assert.deepEqual(dibujos.sort(), ids.sort());
  const semillas = Object.values(FAMILIAS).flatMap((f) =>
    Object.values(f.modelos).map((m) => m.semilla),
  );
  assert.equal(new Set(semillas).size, semillas.length);
  assert.throws(() => pintaDe("merced", "candado", "Yo"), /desconocido/);
  assert.throws(() => pintaDe("toString", "x", "Yo"), /desconocido/);
});

test("el arte es fijo: solo cambia el nombre, hasta doce letras", () => {
  for (const { familia, modelo } of modelos()) {
    const a = pintaDe(familia, modelo, "Yo");
    const b = pintaDe(familia, modelo, "Trece letras, sí");
    assert.equal([...b.nombre].length, LARGO);
    assert.deepEqual({ ...a, nombre: "" }, { ...b, nombre: "" });
  }
});

test("el nombre resalta: contra su contorno y contra su placa", () => {
  const fondos = {
    bascula: "verde",
    yunque: "hondo",
    candado: "costura",
    "canica-7": "noche",
    grillo: "hondo",
  };
  for (const { dibujos } of Object.values(TALLERES))
    for (const [id, { tonos, altura }] of Object.entries(dibujos)) {
      assert.ok(contraste(tonos.cara, TINTA) >= 6, id);
      assert.ok(contraste(tonos.cara, tonos[fondos[id]]) >= 4.5, id);
      assert.deepEqual(Object.keys(tonos).sort(), Object.keys(altura).sort());
    }
});

test("cada pintura se pinta por pasos, con el nombre en sus dos lugares", () => {
  for (const { familia, modelo } of modelos()) {
    const p = pintaDe(familia, modelo, "La Tía Lolaa");
    apunta();
    const { quieta, relieve, gira } = trajeDe(p).pintor;
    for (const pasos of [quieta(p), quieta(p, 1 / 2), relieve(p)]) {
      let n = 0;
      let r = pasos.next();
      while (!r.done) {
        n++;
        r = pasos.next();
      }
      assert.ok(n >= 3, `${modelo}: ${n} pasos`);
      assert.ok(gira(r.value, p.semilla));
    }
  }
});

test("en los 27 armados: mismo cuerpo, y cada punto dentro de su dibujo", () => {
  const arriba = TEX.alto / ATLAS.alto;
  for (const a of armados()) {
    const f = armar(a);
    const { cuerpo, cabeza } = silueta(f);
    const g = moldeaCuerpo(cuerpo, f);
    const liso = tornea(cuerpo);
    g.computeBoundingBox();
    liso.computeBoundingBox();
    assert.deepEqual(g.boundingBox, liso.boundingBox, nombre(a));
    for (const [malla, soloPlanta] of [
      [g, false],
      [moldeaCabeza(cabeza, f), true],
    ]) {
      const { uv, normal } = malla.attributes;
      let enPlanta = 0;
      for (let i = 0; i < uv.count; i++) {
        const mide = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i));
        assert.ok(mide > 0, `${nombre(a)}: sin normal`);
        const y = 1 - uv.getY(i);
        if (y <= arriba + 1e-6) continue;
        enPlanta++;
        const q = Math.hypot(
          uv.getX(i) * ATLAS.ancho - PLANTA.lado / 2,
          y * ATLAS.alto - TEX.alto - PLANTA.lado / 2,
        );
        const tope = soloPlanta ? CABEZA * PLANTA.radio : PLANTA.radio;
        assert.ok(q <= tope + 0.01, `${nombre(a)}: ${q}`);
      }
      assert.ok(enPlanta > 0);
      assert.equal(soloPlanta && enPlanta !== uv.count, false);
    }
  }
  // El corte va sobre el letrero: el nombre cae igual que en los de siempre.
  assert.ok(HOMBRO < LETRERO.y[0]);
});

test("una pieza ganada manda sobre la familia en su lugar", () => {
  const mia = pintaDe("ring", "candado", "Yo");
  assert.ok(trajeDe(conTrofeos(mia, { cabeza: pinta(5) })));
  assert.equal(trajeDe(conTrofeos(mia, { cuerpo: pinta(5) })), null);
  assert.ok(trajeDe(conTrofeos(pinta(5), { cuerpo: mia })));
  // Un modelo que esta versión no conoce no truena: se ve como los de siempre.
  assert.equal(trajeDe({ ...mia, modelo: "otro" }), null);
});
