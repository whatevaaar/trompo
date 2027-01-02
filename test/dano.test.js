// El daño que se ve (ADR 0030): sale de la semilla, cambia la silueta, respeta el
// nombre, girando no parpadea, y un golpe no arma nada nuevo.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import {
  adelanta,
  cargaGubia,
  danada,
  golpeada,
  hayGubia,
} from "../src/dibujo/dano.js";
import { cargaFamilias, trajeDe } from "../src/dibujo/familias/familias.js";
import {
  ATLAS,
  moldeaCabeza,
  moldeaCuerpo,
} from "../src/dibujo/familias/molde.js";
import { ESTADOS } from "../src/dibujo/filo.js";
import { modelo } from "../src/dibujo/modelo.js";
import { LETRERO, TEX } from "../src/dibujo/pintura.js";
import { silueta, tornea } from "../src/dibujo/torno.js";
import { deTexto } from "../src/base/rng.js";
import { ROTA } from "../src/partida/dano.js";
import { MANOS } from "../src/partida/manos.js";
import { pelea } from "../src/pelea.js";
import {
  armados,
  armar,
  CABEZAS,
  CUERPOS,
  LUGARES,
  PUNTAS,
} from "../src/piezas/catalogo.js";
import { modelos, pintaDe } from "../src/piezas/familias.js";
import { pinta } from "../src/piezas/pinta.js";

// Se espera aquí: las demás ya necesitan con qué tallar.
await test("antes de que baje con qué tallar se ve sana, y no truena", () => {
  const pts = [
    [0, 0],
    [1, 1],
  ];
  assert.equal(hayGubia(), false);
  assert.equal(danada(1, "cuerpo", 2, pts), null);
});
await Promise.all([cargaGubia(), cargaFamilias()]);
const SEMILLAS = Array.from({ length: 6 }, (_, i) => i * 16777 + 5);
const ARRIBA = new THREE.Vector3(0, 1, 0);
// De dónde se mira: la silueta es la misma de un lado que del otro.
const VISTAS = [-0.8, -0.4, 0, 0.4, 0.8];
const DE = { punta: PUNTAS, cuerpo: CUERPOS, cabeza: CABEZAS };
const NUEVE = LUGARES.flatMap((lugar) =>
  Object.keys(DE[lugar]).map((id) => ({ lugar, id })),
);
const perfil = (lugar, id) => {
  const a = { punta: "bola", cuerpo: "panzon", cabeza: "plana", [lugar]: id };
  return silueta(armar(a))[lugar === "punta" ? "clavo" : lugar];
};
const vertices = (
  { attributes: { position: p, herida, hacia, uv } },
  desde = 0,
) =>
  Array.from({ length: p.count - desde }, (_, i) => ({
    x: p.getX(i + desde),
    y: p.getY(i + desde),
    z: p.getZ(i + desde),
    r: Math.hypot(p.getX(i + desde), p.getZ(i + desde)),
    herida: herida.getX(i + desde),
    barrida: herida.getZ(i + desde),
    u: uv.getX(i + desde),
    v: uv.getY(i + desde),
    en: [
      p.getX(i + desde) + hacia.getX(i + desde),
      p.getY(i + desde) + hacia.getY(i + desde),
      p.getZ(i + desde) + hacia.getZ(i + desde),
    ],
  }));
/** La silueta, vista de ese lado: hasta dónde llega a cada altura. */
function contorno(g, alto, abajo, vista) {
  const FILAS = 40;
  const { position: p } = g.attributes;
  const orilla = Array.from({ length: 2 * FILAS }, () => 0);
  const en = new THREE.Vector3();
  const v = [0, 1, 2].map(() => new THREE.Vector3());
  for (let i = 0; i < g.index.count; i += 3) {
    v.forEach((q, k) =>
      q
        .fromBufferAttribute(p, g.index.getX(i + k))
        .applyAxisAngle(ARRIBA, vista),
    );
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ])
      for (let k = 0; k <= 4; k++) {
        en.lerpVectors(v[a], v[b], k / 4);
        const f = Math.floor((FILAS * (en.y - abajo)) / (alto - abajo));
        const fila = Math.min(FILAS - 1, Math.max(0, f));
        const lado = en.z > 0 ? 0 : 1;
        const cual = 2 * fila + lado;
        orilla[cual] = Math.max(orilla[cual], Math.abs(en.z));
      }
  }
  return orilla;
}

/** El radio de la pieza sana a esa altura. */
const alturas = (pts) => (y) => {
  const i = pts.findIndex((p, k) => k && p[1] >= y && pts[k - 1][1] <= y);
  const [[ar, ay], [br, by]] = [pts[i - 1], pts[i]];
  return ar + ((br - ar) * (y - ay)) / (by - ay || 1);
};
test("la misma semilla y pieza se dañan igual; otra, distinto", () => {
  for (const { lugar, id } of NUEVE)
    for (let n = 1; n <= ESTADOS; n++) {
      const de = (s) =>
        deTexto(
          danada(
            s,
            lugar,
            n,
            perfil(lugar, id),
          ).attributes.position.array.join(),
        );
      assert.equal(de(7), de(7));
      const vistas = new Set(SEMILLAS.map((s) => de(s)));
      assert.equal(vistas.size, SEMILLAS.length, `${id} ${n}`);
    }
});
test("cada estado de las nueve piezas tiene otra silueta", () => {
  assert.equal(ESTADOS, ROTA);
  for (const { lugar, id } of NUEVE)
    for (const s of SEMILLAS.slice(0, 3)) {
      const pts = perfil(lugar, id);
      const [ancho, alto, abajo] = [
        Math.max(...pts.map(([r]) => r)),
        Math.max(...pts.map(([, y]) => y)),
        Math.min(...pts.map(([, y]) => y)),
      ];
      const todas = [0, 1, 2, 3].map((n) => {
        const g = n ? danada(s, lugar, n, pts) : tornea(pts);
        return VISTAS.flatMap((v) => contorno(g, alto, abajo, v));
      });
      for (let a = 0; a < todas.length; a++)
        for (let b = a + 1; b < todas.length; b++) {
          const cambia = todas[a].map((q, i) => Math.abs(q - todas[b][i]));
          const mas = Math.max(...cambia) / ancho;
          assert.ok(
            mas > 0.03,
            `${id} de ${s}, ${a} y ${b}: ${mas.toFixed(3)}`,
          );
        }
    }
});
test("ningún daño toca un nombre, con ningún cuerpo, quieto ni barrido", () => {
  for (const id of Object.keys(CUERPOS))
    for (const s of SEMILLAS)
      for (let n = 1; n <= ESTADOS; n++) {
        const pts = perfil("cuerpo", id);
        const liso = alturas(pts);
        const mala = vertices(danada(s, "cuerpo", n, pts));
        mala.forEach((p) => {
          assert.ok(Number.isFinite(p.x + p.y + p.z + p.en[0]));
          const y = (1 - p.v) * TEX.alto;
          if (y < LETRERO.y[0] || y > LETRERO.y[1]) return;
          assert.equal(p.barrida, 0, "barrida, sobre el nombre");
          const lejos = Math.min(
            ...LETRERO.x.map((c) => {
              const d =
                (((p.u * TEX.ancho - c) % TEX.ancho) + TEX.ancho) % TEX.ancho;
              return Math.min(d, TEX.ancho - d);
            }),
          );
          if (lejos > LETRERO.medio) return;
          assert.ok(p.herida < 1, "pelado");
          assert.ok(Math.abs(p.r - liso(p.y)) < 0.02, "hundido");
        });
      }
});
test("a giro rápido queda redonda: nada da vueltas ni parpadea", () => {
  for (const { lugar, id } of NUEVE.filter((p) => p.lugar !== "punta"))
    for (let n = 1; n <= ESTADOS; n++) {
      const todos = vertices(danada(9, lugar, n, perfil(lugar, id)));
      // Un renglón va de costura a costura: una vuelta completa de `u`.
      const cols = todos.findIndex((p, i) => i && p.u < todos[i - 1].u - 1 / 2);
      assert.equal(todos.length % cols, 0);
      todos.forEach((p, i) => {
        const primero = todos[i - (i % cols)];
        const r = ({ en }) => Math.hypot(en[0], en[2]);
        assert.ok(Math.abs(r(p) - r(primero)) < 1e-4);
        assert.ok(Math.abs(p.en[1] - primero.en[1]) < 1e-4);
        assert.equal(p.barrida, primero.barrida);
      });
    }
});

/** Una malla por pieza, como las arma el modelo. */
function mallas(f) {
  const forma = silueta(f);
  const una = (pts) => {
    const todas = [0, 1].map(() => new THREE.Mesh(new THREE.BufferGeometry()));
    new THREE.Group().add(...todas);
    return { molde: { pts }, mallas: todas };
  };
  return {
    punta: una(forma.clavo),
    cuerpo: una(forma.cuerpo),
    cabeza: una(forma.cabeza),
  };
}
/** Talla hasta acabar, un paso a la vez. → cuántos pasos. */
function acaba() {
  let n = 1;
  for (let falta = true; falta; n++) falta = adelanta(0);
  return n;
}
test("se talla a ratos, primero lo que trae; lo que falta se ve como estaba", () => {
  const todas = mallas(armar(armados()[0]));
  const { cuerpo } = todas;
  const sana = cuerpo.mallas[0].geometry;
  const suyas = golpeada(() => 4, todas);
  suyas.pon({ cuerpo: 2 });
  assert.equal(cuerpo.mallas[0].geometry, sana, "aún no está");
  let pasos = 0;
  for (; cuerpo.mallas[0].geometry === sana; pasos++) adelanta(0);
  assert.ok(pasos > 5, "de a poquito");
  // Lo primero fue el estado que trae, y el siguiente todavía no.
  const g = cuerpo.mallas[0].geometry;
  const { start, count } = g.drawRange;
  assert.equal(start, count);
  suyas.pon({ cuerpo: 3 });
  assert.deepEqual({ ...g.drawRange }, { start, count });
  assert.ok(acaba() > pasos);
  assert.deepEqual({ ...g.drawRange }, { start: 2 * count, count });
  assert.equal(adelanta(0), false);
  suyas.libera();
});
test("un golpe solo escoge qué tramo se ve, y al soltarlo regresa lo sano", () => {
  const todas = mallas(armar(armados()[0]));
  const sanas = LUGARES.map((l) => todas[l].mallas[0].geometry);
  const suyas = golpeada(() => 4, todas);
  suyas.pon({});
  acaba();
  // Sana se queda con su malla de siempre, no con una parecida.
  const puestas = () => LUGARES.map((l) => todas[l].mallas[0].geometry);
  assert.deepEqual(puestas(), sanas);
  suyas.pon({ punta: 1, cuerpo: 1, cabeza: 1 });
  const danadas = puestas();
  const versiones = () =>
    danadas.map((g) => [
      g.index.version,
      ...Object.values(g.attributes).map((a) => a.version),
    ]);
  const antes = versiones();
  for (const n of [2, 3]) {
    suyas.pon({ punta: n, cuerpo: n, cabeza: n });
    danadas.forEach((g, i) => {
      assert.ok(todas[LUGARES[i]].mallas.every((m) => m.geometry === g));
      const { start, count } = g.drawRange;
      assert.equal(start, (n - 1) * count);
      assert.ok(start + count <= g.index.count);
    });
  }
  assert.deepEqual(versiones(), antes, "nada se vuelve a subir");
  // Lo tallado ya va camino a la tarjeta de video, aunque se vea sana.
  const sube = todas.cuerpo.mallas[0].parent.children.at(-1).geometry;
  assert.equal(
    sube.attributes.position,
    danadas[LUGARES.indexOf("cuerpo")].attributes.position,
  );
  assert.equal(sube.drawRange.count, 0);
  let sueltas = 0;
  for (const g of danadas) g.addEventListener("dispose", () => sueltas++);
  suyas.libera();
  assert.equal(sueltas, LUGARES.length);
  assert.deepEqual(puestas(), sanas);
});
test("su lugar en la tarjeta de video se aparta antes de tallar, de una vez", () => {
  const todas = mallas(armar(armados()[0]));
  const suyas = golpeada(() => 4, todas);
  suyas.pon({ punta: 1, cuerpo: 1, cabeza: 1 });
  for (const _ of LUGARES) adelanta(0);
  const sube = () =>
    LUGARES.map((l) => todas[l].mallas[0].parent.children.at(-1).geometry);
  const apartado = sube().map((g) => [g.index, ...Object.values(g.attributes)]);
  assert.ok(apartado.every((a) => a.length > 6));
  acaba();
  // Lo demás solo se llena: ni una malla ni un atributo de más.
  sube().forEach((g, i) =>
    [g.index, ...Object.values(g.attributes)].forEach((a, k) =>
      assert.equal(a, apartado[i][k]),
    ),
  );
  suyas.libera();
});
test("si nada más le va a pasar, solo se talla cómo está", () => {
  const todas = mallas(armar(armados()[0]));
  const suyas = golpeada(() => 4, todas, true);
  suyas.pon({ cuerpo: 2 });
  assert.equal(suyas.listo(), false);
  acaba();
  assert.ok(suyas.listo());
  const { drawRange, index } = todas.cuerpo.mallas[0].geometry;
  assert.deepEqual({ ...drawRange }, { start: 0, count: index.count });
  // Es la misma que en la pelea, y las sanas no apartan lugar.
  const otras = mallas(armar(armados()[0]));
  const enPelea = golpeada(() => 4, otras);
  enPelea.pon({ cuerpo: 2 });
  acaba();
  const n = index.count;
  const de = (g, desde) => {
    const { position: q } = g.attributes;
    return [0, 1, 2].map((k) => q.getX(g.index.getX(desde + k)));
  };
  assert.deepEqual(
    de(todas.cuerpo.mallas[0].geometry, 0),
    de(otras.cuerpo.mallas[0].geometry, n),
  );
  assert.equal(todas.punta.mallas[0].parent.children.length, 2);
  suyas.libera();
  enPelea.libera();
});
test("soltarlo a medias no deja trabajo", () => {
  const suyas = golpeada(() => 4, mallas(armar(armados()[0])));
  suyas.pon({ punta: 1 });
  adelanta(0);
  suyas.libera();
  assert.equal(adelanta(0), false);
});

/** Un trompo sin pintar: aquí importa su forma. */
function trompo(p, armado = armados()[0]) {
  const f = armar(armado);
  const piel = () => new THREE.Texture();
  const m = modelo(f, {
    pinta: p,
    quieto: piel(),
    bulto: piel(),
    barrido: piel(),
    traje: trajeDe(p),
  });
  return { f, m };
}
const FAMILIAS = modelos().map(({ familia, modelo: m }) =>
  pintaDe(familia, m, "Doña Mari"),
);
test("los sanos no cambian de forma, ni los de siempre ni los de familia", () => {
  const TODO = { punta: 0, cuerpo: 0, cabeza: 0 };
  for (const p of [pinta(4), ...FAMILIAS])
    for (const armado of armados().slice(0, 9)) {
      const { f, m } = trompo(p, armado);
      const { cuerpo, cabeza, clavo } = silueta(f);
      const traje = trajeDe(p);
      const de = [
        traje ? moldeaCuerpo(cuerpo, f) : tornea(cuerpo),
        traje ? moldeaCabeza(cabeza, f) : tornea(cabeza),
        tornea(clavo),
      ];
      const suyas = () => m.grupo.children[0].children[0].children;
      const revisa = () =>
        de.forEach((g, i) => {
          const { attributes: a, index } = suyas()[i].geometry;
          assert.deepEqual(a.position.array, g.attributes.position.array);
          assert.deepEqual(a.uv.array, g.attributes.uv.array);
          assert.deepEqual(index.array, g.index.array);
        });
      revisa();
      m.raja(TODO);
      acaba();
      revisa();
      m.libera();
    }
});
test("cada familia se daña a su modo: el lienzo es el suyo y el nombre se respeta", () => {
  for (const p of FAMILIAS) {
    const traje = trajeDe(p);
    assert.equal(traje.dano.cuerpo.length, ESTADOS);
    assert.equal(traje.dano.cabeza.length, ESTADOS);
    const { m } = trompo(p);
    m.raja({ cuerpo: 1, cabeza: 1, punta: 1 });
    acaba();
    const vistas = [1, 2, 3].map((n) => {
      m.raja({ cuerpo: n, cabeza: n, punta: n });
      const [cuerpo, cabeza] = m.grupo.children[0].children[0].children;
      // Lo barrido lleva la misma malla, también en la cabeza.
      const capas = m.grupo.children[0].children[0].children.filter(
        (o) => o.material?.transparent,
      );
      assert.deepEqual(
        capas.map((c) => c.geometry),
        [cuerpo.geometry, cabeza.geometry],
      );
      const { attributes: a, drawRange, index } = cuerpo.geometry;
      for (
        let i = drawRange.start;
        i < drawRange.start + drawRange.count;
        i++
      ) {
        const v = index.getX(i);
        const y = (1 - a.uv.getY(v)) * ATLAS.alto;
        assert.ok(y <= ATLAS.alto + 1 && y >= -1);
        if (y < LETRERO.y[0] || y > LETRERO.y[1]) continue;
        const d = Math.min(
          ...LETRERO.x.map((c) => {
            const q =
              (((a.uv.getX(v) * TEX.ancho - c) % TEX.ancho) + TEX.ancho) %
              TEX.ancho;
            return Math.min(q, TEX.ancho - q);
          }),
        );
        if (d < LETRERO.medio) assert.ok(a.herida.getX(v) < 1, p.modelo);
      }
      return `${drawRange.start}`;
    });
    assert.equal(new Set(vistas).size, ESTADOS);
    m.libera();
  }
});
test("la punta mala cojea solo girando, y a doce cuadros", () => {
  const { f, m } = trompo(pinta(4));
  const q = { pos: { x: 0, y: f.cm, z: 0 }, eje: { x: 0, y: 1, z: 0 } };
  const cojea = m.grupo.children[0];
  const ladeo = (estados, fase, giro, seg) => {
    m.raja(estados);
    m.posa({ ...q, fase, giro }, seg);
    return [cojea.rotation.x, cojea.rotation.z].map((v) => v.toFixed(4)).join();
  };
  const quieta = ladeo({ punta: 2 }, 1, 0, 0);
  assert.equal(Math.abs(Number(quieta.split(",")[0])), 0);
  assert.equal(
    Math.hypot(...ladeo({ punta: 0 }, 1, 90, 0).split(",").map(Number)),
    0,
  );
  // Entre un cuadro del dibujo y el otro no se mueve, aunque la fase corra.
  const una = ladeo({ punta: 2 }, 1, 90, 0.01);
  assert.equal(ladeo({ punta: 2 }, 4, 90, 0.05), una);
  assert.notEqual(ladeo({ punta: 2 }, 4, 90, 0.1), una);
  assert.ok(Math.hypot(...una.split(",").map(Number)) > 0.03);
  m.libera();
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
