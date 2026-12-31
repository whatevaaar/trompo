import test from "node:test";
import assert from "node:assert/strict";
import { acomodo, cambia, HUECO } from "../src/interfaz/acomodo.js";
import { comoSeLeen } from "../src/interfaz/opciones.js";
import * as THREE from "three";
import { FOV, mirador } from "../src/dibujo/mirador.js";
import { tapa } from "../src/dibujo/tapa.js";
import { tino } from "../src/dibujo/tino.js";
import { centro, lugarDe, MEDIO } from "../src/dibujo/estuche.js";
import { armados } from "../src/piezas/catalogo.js";

test("Tesoros conserva huecos y ejemplares al reabrir", () => {
  const a = acomodo(null);
  assert.equal(a.length, 12);
  assert.equal(a.filter((id) => id === -1).length, 4);
  [a[0], a[2]] = [a[2], a[0]];
  assert.deepEqual(acomodo(JSON.stringify(a)), a);
});
test("Un acomodo corrupto no duplica ni borra el trompo propio", () => {
  const a = acomodo(null);
  for (const raw of [
    "{",
    "null",
    "[]",
    JSON.stringify(a.with(0, 1)),
    JSON.stringify(a.with(0, "0")),
    JSON.stringify([...a, HUECO]),
    JSON.stringify(a.slice(1)),
  ])
    assert.deepEqual(acomodo(raw), a);
});
test("acomodar cambia dos lugares y no toca el acomodo anterior", () => {
  const a = acomodo(null);
  const b = cambia(a, 0, 1);
  assert.deepEqual(b.slice(0, 2), [1, 0]);
  assert.deepEqual(b.slice(2), a.slice(2));
  assert.deepEqual(a, acomodo(null));
  // Lo que sale de acomodar siempre se puede volver a leer.
  assert.deepEqual(acomodo(JSON.stringify(b)), b);
  assert.deepEqual(cambia(a, 4, 4), a);
});
test("las piezas de cada armado se leen como en el taller", () => {
  for (const a of armados())
    assert.equal(comoSeLeen(a).split(" · ").length, 3, comoSeLeen(a));
  assert.equal(
    comoSeLeen({ punta: "chata", cuerpo: "panzon", cabeza: "plana" }),
    "chata · panzón · plana",
  );
});
test("cada lugar de la caja se encuentra por su centro y sus orillas", () => {
  for (let i = 0; i < 12; i++) {
    const { x, z } = centro(i);
    for (const k of [-0.95, 0, 0.95])
      assert.equal(lugarDe(x + k * MEDIO.x, z + k * MEDIO.z), i);
  }
  for (const [x, z] of [
    [30, 0],
    [-30, 0],
    [0, 30],
    [0, -30],
  ])
    assert.equal(lugarDe(x, z), -1, "fuera de la caja no hay lugar");
});

/** Una tapa de mentiras: solo dice cuánto está abierta. */
const suelta = (calma = false) => {
  const t = tapa({ abre() {} }, null, calma);
  /** Deja correr el tiempo (s) y junta lo que avisa. */
  const corre = (s, libre = true) => {
    const pasos = [];
    for (let i = 0; i < s * 60; i++) {
      const paso = t.avanza(1 / 60, libre);
      if (paso) pasos.push(paso);
    }
    return pasos;
  };
  return { t, corre };
};
test("la tapa se abre pronto y al cerrarla pega, espera y avisa una vez", () => {
  for (const calma of [false, true]) {
    const { t, corre } = suelta(calma);
    assert.deepEqual(corre(0.4), []);
    assert.ok(t.abierta(), "en 0.4 s ya está abierta");
    t.cierra();
    assert.deepEqual(corre(1.5), ["golpe", "cerrada"]);
    assert.equal(t.cuanto(), 0);
  }
});
test("irse con «atrás» cierra la tapa sin avisar", () => {
  const { t, corre } = suelta();
  corre(1);
  assert.deepEqual(corre(1, false), []);
  assert.equal(t.cuanto(), 0);
});
test("abrirla a medio cerrar la salva", () => {
  const { t, corre } = suelta();
  corre(1);
  t.cierra();
  corre(0.15);
  assert.ok(t.cuanto() < 0.9);
  t.abre();
  assert.deepEqual(corre(1), []);
  assert.ok(t.abierta());
});
test("el cabeceo se nota, pero no deja de estar abierta", () => {
  const { t, corre } = suelta();
  corre(1);
  t.cabecea();
  let menos = 1;
  for (let i = 0; i < 30; i++) {
    corre(1 / 60);
    menos = Math.min(menos, t.cuanto());
    assert.ok(t.abierta());
  }
  assert.ok(menos < 0.98);
});

/** La caja sin dibujarla: su tapa gira en la bisagra de atrás, y la cámara la ve
 * como en un teléfono parado. */
function deMentiras() {
  globalThis.innerWidth = 390;
  globalThis.innerHeight = 844;
  const { ojo, mira } = mirador(innerWidth / innerHeight);
  const cam = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight);
  cam.position.copy(ojo);
  cam.lookAt(mira);
  cam.updateMatrixWorld();
  const atras = centro(0).z - MEDIO.z;
  const hoja = new THREE.Object3D();
  hoja.position.set(0, MEDIO.y, atras);
  const entera = new THREE.Box3(
    new THREE.Vector3(-20, 0, 0),
    new THREE.Vector3(20, 2, -2 * atras),
  );
  const abre = (k) => {
    hoja.rotation.x = -2 * k;
    hoja.updateMatrixWorld();
  };
  abre(0);
  const caja = {
    grupo: new THREE.Group(),
    abre,
    tocaTapa: (r) =>
      r
        .clone()
        .applyMatrix4(hoja.matrixWorld.clone().invert())
        .intersectBox(entera, new THREE.Vector3()),
    enTapa(v, k) {
      abre(k);
      return hoja.localToWorld(v);
    },
    toca: () => false,
  };
  const t = tapa(caja, cam, false);
  const pon = (lugar, en = centro(lugar)) => ({
    como: "reposo",
    lugar,
    forma: { radio: 3, alto: 7 },
    raiz: { position: new THREE.Vector3(en.x, 4, en.z) },
  });
  const piezas = [pon(0), pon(11), null];
  const ve = tino(cam, caja, t, piezas);
  /** En qué pixel se ve un lugar. */
  const pixel = (i) => {
    const { x, y, w, h } = ve.marco(i);
    return [x + w / 2, y + h / 2];
  };
  const rayo = (x, y) => ve.mira(x, y);
  return { t, ve, pixel, piezas, pon, rayo };
}
test("un trompo que ya se ve se puede tocar aunque la tapa siga abriéndose", () => {
  const { t, ve, pixel } = deMentiras();
  assert.equal(ve.trompoEn(...pixel(11)), -1, "cerrada, lo cubre la tapa");
  let vistos = 0;
  while (!t.abierta()) {
    t.avanza(1 / 120, true);
    if (t.abierta()) break;
    const i = ve.trompoEn(...pixel(11));
    assert.equal(ve.lugarEn(...pixel(11)), -1, "todavía no hay dónde soltar");
    if (vistos) assert.equal(i, 11, "destapado, ya no se pierde");
    if (i === 11) vistos++;
  }
  assert.ok(vistos > 2, `se pudo tocar en ${vistos} cuadros`);
  assert.equal(ve.trompoEn(...pixel(0)), 0);
});
test("en camino, un trompo se toca donde se ve y no donde va a quedar", () => {
  const { t, ve, pixel, piezas, pon } = deMentiras();
  while (!t.abierta()) t.avanza(1 / 60, true);
  // Va al 1 y todavía pasa sobre el 7, que está vacío.
  piezas[2] = pon(1, centro(7));
  assert.equal(ve.trompoEn(...pixel(7)), 1);
  assert.equal(ve.lugarEn(...pixel(7)), 7, "para soltar, manda el lugar");
  assert.equal(ve.trompoEn(...pixel(4)), 4, "un hueco sigue siendo hueco");
});
test("tocar la tapa mientras se abre no la cierra; bajarla, sí", () => {
  for (const baja of [false, true]) {
    const { t, rayo, pixel } = deMentiras();
    t.avanza(1 / 60, true);
    assert.ok(t.cuanto() < 0.5);
    assert.ok(t.toma(rayo(...pixel(4)), 0));
    if (baja) t.lleva(-1);
    assert.equal(t.suelta(true), baja);
    for (let i = 0; i < 60; i++) t.avanza(1 / 60, true);
    assert.equal(t.abierta(), !baja);
  }
});
