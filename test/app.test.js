// La app instalada (ADR 0028): qué se guarda, cuándo se invita y qué recuerda el
// navegador de cada archivo.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { sirve, trato } from "../src/app/trato.js";
import { comoInvita, esIphone } from "../src/interfaz/invita.js";

const ORIGEN = "https://trompo.test";
const JUEGO = "/patio-ABCD1234.js";
/** @type {(ruta: string, mas?: object) => string} */
const trata = (ruta, mas) =>
  trato(
    {
      method: "GET",
      mode: "no-cors",
      url: new URL(ruta, ORIGEN).href,
      ...mas,
    },
    ORIGEN,
    [JUEGO],
  );

test("la página siempre se pide primero a la red", () => {
  const abre = { mode: "navigate" };
  for (const ruta of ["/", "/index.html", "/?escenario=azotea"])
    assert.equal(trata(ruta, abre), "primero", ruta);
  assert.equal(trata("/otra", abre), "pasa");
});
test("de lo guardado solo salen los archivos con huella", () => {
  assert.equal(trata(JUEGO), "guardado");
  for (const ruta of [
    "/patio-ZZZZ9999.js",
    "/sw.js",
    "/trompo.webmanifest",
    `https://otro.test${JUEGO}`,
  ])
    assert.equal(trata(ruta), "pasa", ruta);
  assert.equal(trata(JUEGO, { method: "POST" }), "pasa");
});
test("un error o la página de un wifi no toman el lugar del juego", () => {
  assert.ok(sirve({ ok: true, redirected: false }));
  assert.ok(!sirve({ ok: false, redirected: false }));
  assert.ok(!sirve({ ok: true, redirected: true }));
});

test("se invita una vez, y nunca si ya está instalada", () => {
  const nuevo = {
    instalada: false,
    enLinea: true,
    invitado: false,
    ofrece: true,
    iphone: false,
  };
  assert.equal(comoInvita(nuevo), "aviso");
  assert.equal(comoInvita({ ...nuevo, ofrece: false, iphone: true }), "pasos");
  // Sin aviso ni pasos que dar, no se promete nada.
  assert.equal(comoInvita({ ...nuevo, ofrece: false }), null);
  assert.equal(comoInvita({ ...nuevo, invitado: true }), null);
  assert.equal(comoInvita({ ...nuevo, instalada: true }), null);
  assert.equal(comoInvita({ ...nuevo, enLinea: false }), null);
});
test("reconoce un iPhone y un iPad que dice ser Mac", () => {
  const es = (userAgent, maxTouchPoints) =>
    esIphone({ userAgent, maxTouchPoints });
  assert.ok(es("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)", 5));
  assert.ok(es("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", 5));
  assert.ok(!es("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", 0));
  assert.ok(!es("Mozilla/5.0 (Linux; Android 15)", 5));
});

test("solo lo que lleva huella se guarda para siempre", () => {
  const { headers } = JSON.parse(fs.readFileSync("vercel.json", "utf8"));
  const cache = (ruta) => {
    const suyos = headers.filter(({ source }) =>
      new RegExp(`^${source}$`).test(ruta),
    );
    assert.equal(suyos.length, 1, ruta);
    return suyos[0].headers[0].value;
  };
  for (const ruta of ["/", "/index.html", "/sw.js", "/trompo.webmanifest"])
    assert.equal(cache(ruta), "no-cache", ruta);
  for (const ruta of [
    JUEGO,
    "/patio-TEET6BVY.css",
    "/icono-192-96C6CC81.png",
    "/chango-latin-400-normal-HPJPYJOX.woff2",
  ])
    assert.match(cache(ruta), /immutable/, ruta);
});
