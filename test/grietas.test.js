// Las grietas (ADR 0030): salen de la semilla, respetan el nombre, son de tinta
// y papel, y un golpe no arma nada nuevo.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { grietas } from "../src/dibujo/grietas.js";
import { LETRERO, TEX } from "../src/dibujo/pintura.js";
import { barridas, ESTADOS, rajas } from "../src/dibujo/rajas.js";
import { entinta } from "../src/dibujo/tinta.js";
import { silueta } from "../src/dibujo/torno.js";
import { ROTA } from "../src/partida/dano.js";
import { MANOS } from "../src/partida/manos.js";
import { pelea } from "../src/pelea.js";
import { armados, armar, LUGARES } from "../src/piezas/catalogo.js";
import { papel, TINTA } from "../src/piezas/tintas.js";

const SEMILLAS = Array.from({ length: 60 }, (_, i) => i * 16777 + 5);
const ESTADO = [1, 2, 3];
const largo = (rayas) =>
  rayas.reduce(
    (s, { pts }) =>
      s +
      pts
        .slice(1)
        .reduce(
          (t, p, i) => t + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]),
          0,
        ),
    0,
  );
/** Un trompo con sus grietas, como lo arma el modelo. */
function pon(semilla, armado) {
  const forma = armar(armado);
  const gira = new THREE.Group();
  const grupo = new THREE.Group();
  const hechos = [];
  const material = (o) => {
    hechos.push(o);
    return entinta(new THREE.MeshStandardMaterial(o));
  };
  const suyas = grietas(() => semilla, forma, silueta(forma), material, {
    gira,
    grupo,
  });
  const [quietas, rapidas] = [gira.children[0], grupo.children[0]];
  return { forma, suyas, quietas, rapidas, hechos };
}
/** Los vértices que se ven ahora. */
function seVen({ geometry: g }) {
  const { position, uv } = g.attributes;
  return Array.from({ length: g.drawRange.count }, (_, i) => {
    const v = g.index.getX(i);
    const [x, y, z] = [position.getX(v), position.getY(v), position.getZ(v)];
    return { x, y, z, tinta: uv.getX(v) > 0.5 };
  });
}

test("el mismo trompo se raja siempre igual, y otro distinto", () => {
  for (const f of [rajas, barridas])
    for (const l of LUGARES)
      for (const n of ESTADO) {
        assert.deepEqual(f(7, l, n), f(7, l, n));
        const vistas = new Set(SEMILLAS.map((s) => JSON.stringify(f(s, l, n))));
        assert.equal(vistas.size, SEMILLAS.length, `${l} ${n}`);
      }
});
test("sana no tiene, marcada es una raya y rajada se ramifica", () => {
  assert.equal(ESTADOS, ROTA);
  for (const s of SEMILLAS)
    for (const l of LUGARES) {
      assert.deepEqual(rajas(s, l, 0), []);
      assert.deepEqual(barridas(s, l, 0), []);
      // La punta y el cuerpo llevan una de cada lado, como el nombre.
      const lados = l === "cabeza" ? 1 : 2;
      const [marcada, rajada, rota] = ESTADO.map((n) => rajas(s, l, n));
      assert.equal(marcada.length, lados);
      assert.ok(rajada.length > lados, `${l} de ${s} no se ramifica`);
      assert.ok(largo(rajada) > 1.8 * largo(marcada), `${l} de ${s}`);
      assert.ok(rota[0].w > rajada[0].w && rajada[0].w > marcada[0].w);
      // La raja crece de donde estaba la marca.
      const cerca = (p) =>
        rajada[0].pts.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9);
      assert.ok(marcada[0].pts.slice(1, -1).every(cerca), `${l} de ${s}`);
    }
});
test("girando, cada estado deja su raya", () => {
  for (const l of LUGARES)
    assert.deepEqual(
      ESTADO.map((n) => barridas(3, l, n).length),
      ESTADO,
    );
});

test("ninguna toca un nombre, con ningún armado, quieta ni barrida", () => {
  for (const [i, armado] of armados().entries()) {
    const { forma, suyas, quietas, rapidas } = pon(SEMILLAS[i], armado);
    // A qué alturas del trompo queda el renglón del nombre.
    const pts = silueta(forma).cuerpo;
    const hasta = [0];
    for (let i = 1; i < pts.length; i++)
      hasta.push(
        hasta[i - 1] +
          Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]),
      );
    const alto = (y) => {
      const s = (1 - y / TEX.alto) * hasta.at(-1);
      const i = hasta.findIndex((h) => h >= s);
      const k = (s - hasta[i - 1]) / (hasta[i] - hasta[i - 1]);
      return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k;
    };
    const [arriba, abajo] = LETRERO.y.map(alto);
    for (const n of ESTADO) {
      suyas.pon({ punta: n, cuerpo: n, cabeza: n });
      for (const malla of [quietas, rapidas]) {
        const ven = seVen(malla);
        assert.ok(ven.length > 0);
        for (const { x, y, z } of ven) {
          assert.ok(Number.isFinite(x + y + z));
          // Lo que va al aire, lejos de la madera, queda bajo la panza.
          if (y > arriba + 0.03 || y < abajo - 0.03) continue;
          if (Math.hypot(x, z) > forma.radio * 1.05) {
            assert.ok(y < forma.esferas[1].z, "la de la punta va abajo");
            continue;
          }
          assert.equal(malla, quietas, "barrida, sobre el nombre");
          const u = (Math.atan2(x, z) / (2 * Math.PI)) * TEX.ancho;
          const lejos = Math.min(
            ...LETRERO.x.map((c) => {
              const d = Math.abs(u - c) % TEX.ancho;
              return Math.min(d, TEX.ancho - d);
            }),
          );
          assert.ok(lejos >= LETRERO.medio, `${lejos.toFixed()} px`);
        }
      }
    }
  }
});

test("son de tinta azul con orilla de papel, y no brillan", () => {
  const { hechos, suyas, quietas } = pon(4, armados()[0]);
  const { data } = hechos[0].map.image;
  const hex = (i) =>
    `#${[...data.slice(i, i + 3)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  assert.equal(hex(0), papel.luz);
  assert.equal(hex(4), TINTA);
  suyas.pon({ cuerpo: 1 });
  const ven = seVen(quietas);
  assert.ok(ven.some((v) => v.tinta) && ven.some((v) => !v.tinta));
  for (const o of hechos) {
    assert.equal(o.map, hechos[0].map, "una sola textura para todas");
    // Con las opciones del barrido comparten programa: nada se compila.
    assert.ok(o.transparent && !o.bumpMap);
  }
});
test("un golpe solo escoge qué se ve, y sin decir nada queda sano", () => {
  const { suyas, quietas, rapidas } = pon(4, armados()[0]);
  const { index, attributes } = quietas.geometry;
  const cuantas = () => quietas.geometry.drawRange.count;
  assert.equal(cuantas(), 0);
  let antes = 0;
  for (const e of [{ cabeza: 2 }, { cabeza: 2, punta: 1 }]) {
    suyas.pon(e);
    assert.ok(cuantas() > antes);
    antes = cuantas();
  }
  suyas.pon({ punta: 3, cuerpo: 3, cabeza: 3 });
  assert.ok(cuantas() <= index.count);
  assert.equal(quietas.geometry.index, index);
  assert.equal(quietas.geometry.attributes, attributes);
  suyas.pon({});
  assert.equal(cuantas() + rapidas.geometry.drawRange.count, 0);
});
test("al soltarlas no queda nada", () => {
  const { suyas, quietas, rapidas } = pon(4, armados()[0]);
  const sueltas = [];
  for (const { geometry, material } of [quietas, rapidas])
    for (const o of [geometry, material])
      o.addEventListener("dispose", () => sueltas.push(o));
  suyas.libera();
  assert.equal(sueltas.length, 4);
  assert.ok(!quietas.parent && !rapidas.parent);
});
test("quieto se ven las de la madera; a giro rápido, las que no parpadean", () => {
  const { suyas, quietas, rapidas } = pon(4, armados()[0]);
  for (const [k, q, g] of [
    [0, 1, 0],
    [1, 0, 1],
  ]) {
    suyas.barre(k);
    assert.equal(quietas.material.opacity, q);
    assert.equal(rapidas.material.opacity, g);
    assert.deepEqual([quietas.visible, rapidas.visible], [!!q, !!g]);
  }
});

test("la pelea avisa cómo van las piezas en el golpe, y la otra partida empieza sana", () => {
  /** Lo que no importa aquí: contesta a todo sin hacer nada. */
  const nada = () =>
    new Proxy(() => nada(), {
      get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nada()),
    });
  const visto = [];
  const armado = { punta: "clavo", cuerpo: "panzon", cabeza: "domo" };
  const reto = pelea({
    vista: nada(),
    oido: nada(),
    rival: () => "Pinole",
    rand: () => 0.1,
    equipo: [armado, armado],
    suMano: () => MANOS.novato,
    zurda: () => false,
    relieve: () => undefined,
    escribe() {},
    avisa() {},
    ponFase() {},
    raja: (piezas) => visto.push(structuredClone(piezas)),
    cobra() {},
    anotada() {},
    luego() {},
  });
  reto.otraVez();
  const sana = { punta: 0, cuerpo: 0, cabeza: 0 };
  assert.deepEqual(visto.at(-1), [sana, sana]);
  // Uno cae de punta en la cabeza del otro, que ya venía rajada.
  const r = reto.ronda();
  const [a, b] = r.lados;
  a.piezas.cabeza = 2;
  for (const l of [a, b]) {
    l.lanzado = l.trompo.dentro = true;
    l.trompo.eje = { x: 0, y: 1, z: 0 };
    l.trompo.L = { x: 0, y: 380 * l.trompo.forma.giro, z: 0 };
  }
  a.trompo.pos = { x: 0, y: a.trompo.forma.cm, z: 0 };
  a.trompo.vel = { x: 0, y: 0, z: 0 };
  const alto = a.trompo.forma.alto + b.trompo.forma.cm + 0.5;
  b.trompo.pos = { x: 0.2, y: alto, z: 0 };
  b.trompo.vel = { x: 0, y: -300, z: 0 };
  b.mente.actua = Infinity;
  for (let i = 0; i < 20 && r.gana === null; i++) reto.avanza("juega", 1 / 60);
  assert.equal(r.motivo, "rotura");
  // La rota se sigue viendo rota hasta la otra ronda, aunque ya haya repuesto.
  assert.equal(visto.at(-1)[0].cabeza, ROTA);
  assert.equal(reto.partida().piezas[0].cabeza, 0);
  reto.otraVez();
  assert.deepEqual(visto.at(-1), [sana, sana]);
});
