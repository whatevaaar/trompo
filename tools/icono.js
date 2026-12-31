// Dibuja el ícono de la app con lo mismo que dibuja el juego (ADR 0028): el
// trompo torneado y los rayos del cielo del menú, con los colores de la paleta.
//   npm run icono    deja los PNG en assets/icono/
import fs from "node:fs";
import zlib from "node:zlib";
import * as esbuild from "esbuild";
import { chromium } from "playwright";

const SALE = "assets/icono";
// Lado (px) y cuánto del lado ocupa el dibujo. Android recorta el `recortable` a
// un círculo de 80 %, y iPhone le redondea las esquinas al suyo.
const ICONOS = {
  "icono-192": [192, 1],
  "icono-512": [512, 1],
  "recortable-512": [512, 0.8],
  "iphone-180": [180, 0.94],
  "pestana-48": [48, 1.08],
};
// Las tintas de cada PNG: con pocas se ve igual y pesa la cuarta parte.
const TINTAS = 64;

/** Las tintas que más se repiten, sin dos casi iguales. */
function escoge(rgba) {
  const veces = new Map();
  for (let i = 0; i < rgba.length; i += 4) {
    const c = rgba.readUInt32BE(i) >>> 8;
    veces.set(c, (veces.get(c) ?? 0) + 1);
  }
  const todas = [...veces].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  for (let junto = 40; ; junto -= 2) {
    const suyas = [];
    for (const c of todas) {
      if (suyas.every((s) => lejos(c, s) > junto)) suyas.push(c);
      if (suyas.length === TINTAS) return suyas;
    }
    if (junto <= 0) return suyas;
  }
}
const partes = (c) => [c >> 16, (c >> 8) & 255, c & 255];
const lejos = (a, b) => {
  const [p, q] = [partes(a), partes(b)];
  return Math.hypot(...p.map((v, i) => v - q[i]));
};
/** Un PNG con su lista de tintas. */
function png(rgba, lado) {
  const tintas = escoge(rgba);
  const cual = new Map();
  const filas = Buffer.alloc(lado * (lado + 1));
  for (let i = 0; i < lado * lado; i++) {
    const c = rgba.readUInt32BE(i * 4) >>> 8;
    if (!cual.has(c)) {
      const d = tintas.map((t) => lejos(c, t));
      cual.set(c, d.indexOf(Math.min(...d)));
    }
    filas[i + Math.floor(i / lado) + 1] = cual.get(c);
  }
  const trozo = (tipo, datos) => {
    const b = Buffer.alloc(datos.length + 12);
    b.writeUInt32BE(datos.length, 0);
    b.write(tipo, 4, "latin1");
    datos.copy(b, 8);
    b.writeUInt32BE(zlib.crc32(b.subarray(4, -4)), datos.length + 8);
    return b;
  };
  const cabeza = Buffer.alloc(13);
  cabeza.writeUInt32BE(lado, 0);
  cabeza.writeUInt32BE(lado, 4);
  cabeza.set([8, 3], 8);
  return Buffer.concat([
    Buffer.from("\x89PNG\r\n\x1a\n", "latin1"),
    trozo("IHDR", cabeza),
    trozo("PLTE", Buffer.from(tintas.flatMap(partes))),
    trozo("IDAT", zlib.deflateSync(filas, { level: 9 })),
    trozo("IEND", Buffer.alloc(0)),
  ]);
}

const EN_PAGINA = `
  import * as THREE from "three";
  import { cargaLetras } from "./src/dibujo/letras.js";
  import { lienzo, rayos, VUELTA } from "./src/dibujo/lienzo.js";
  import { modelo, pintura } from "./src/dibujo/modelo.js";
  import { tarde } from "./src/dibujo/tarde.js";
  import { ponPunto } from "./src/dibujo/tinta.js";
  import { armar } from "./src/piezas/catalogo.js";
  import { pinta } from "./src/piezas/pinta.js";
  import { CIELO, papel } from "./src/piezas/tintas.js";

  // Se dibuja grande y se achica: así las orillas salen limpias.
  const LADO = 1024;
  const RAYOS = 14;
  const ORILLA = 0.021;
  const ARMADO = { punta: "clavo", cuerpo: "panzon", cabeza: "plana" };
  const PINTA = {
    ...pinta(3),
    nombre: "Trompo",
    letra: "bloque",
    colores: { base: "rojo", cara: "papel", filo: "oro", tapa: "oro" },
    raspones: 0,
  };

  function trompo() {
    const canvas = document.createElement("canvas");
    const render = new THREE.WebGLRenderer({
      canvas, antialias: true, alpha: true, preserveDrawingBuffer: true,
    });
    render.setSize(LADO, LADO, false);
    ponPunto(LADO / 512);
    const escena = new THREE.Scene();
    tarde(render, escena).modo("portada");
    // Tan de cerca, la sombra de su letra se le encima.
    render.shadowMap.enabled = false;
    escena.background = null;
    const forma = armar(ARMADO);
    const m = modelo(forma, pintura(PINTA));
    m.contorno(0.024);
    const eje = new THREE.Vector3(0.2, 1, 0.06).normalize();
    const pos = eje.clone().multiplyScalar(forma.cm);
    m.posa({ pos, eje, fase: Math.PI / 2, giro: 0 }, 0);
    escena.add(m.grupo);
    const caja = new THREE.Box3().setFromObject(m.grupo.children[0]);
    const medio = caja.getCenter(new THREE.Vector3());
    const cam = new THREE.PerspectiveCamera(20, 1, 1, 200);
    cam.position.set(0, medio.y + 8, 42);
    cam.lookAt(medio);
    render.render(escena, cam);
    return canvas;
  }
  /** Recorta a lo dibujado. */
  function recorta(c) {
    const g = lienzo(LADO);
    g.drawImage(c, 0, 0);
    const { data } = g.getImageData(0, 0, LADO, LADO);
    let [x0, y0, x1, y1] = [LADO, LADO, 0, 0];
    for (let i = 3; i < data.length; i += 4) {
      if (!data[i]) continue;
      const [x, y] = [((i - 3) / 4) % LADO, Math.floor(i / 4 / LADO)];
      [x0, y0] = [Math.min(x0, x), Math.min(y0, y)];
      [x1, y1] = [Math.max(x1, x), Math.max(y1, y)];
    }
    return [c, x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  }
  function sombra([c, ...de], color) {
    const g = lienzo(de[2], de[3]);
    g.drawImage(c, ...de, 0, 0, de[2], de[3]);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = color;
    g.fillRect(0, 0, de[2], de[3]);
    return g.canvas;
  }
  window.dibuja = async (iconos) => {
    await cargaLetras();
    const suyo = recorta(trompo());
    const blanco = sombra(suyo, papel.luz);
    return iconos.map(([lado, ocupa]) => {
      const g = lienzo(LADO);
      const { claro, oscuro } = CIELO.menu.rayos;
      const k = LADO * ocupa;
      g.translate(LADO / 2, LADO / 2);
      g.rotate(VUELTA / RAYOS / 4);
      rayos(g, LADO, claro, oscuro, RAYOS);
      g.rotate(-VUELTA / RAYOS / 4);
      const [c, ...de] = suyo;
      const alto = 0.88 * k;
      const ancho = (alto * de[2]) / de[3];
      const en = [-ancho / 2, -alto / 2, ancho, alto];
      for (let i = 0; i < 48; i++) {
        const a = (i * VUELTA) / 48;
        const [dx, dy] = [Math.cos(a), Math.sin(a)].map((v) => v * ORILLA * k);
        g.drawImage(blanco, en[0] + dx, en[1] + dy, ancho, alto);
      }
      g.drawImage(c, ...de, ...en);
      const sale = lienzo(lado);
      sale.imageSmoothingQuality = "high";
      sale.drawImage(g.canvas, 0, 0, lado, lado);
      const { data } = sale.getImageData(0, 0, lado, lado);
      let s = "";
      for (let i = 0; i < data.length; i += 32768)
        s += String.fromCharCode(...data.subarray(i, i + 32768));
      return btoa(s);
    });
  };`;

const { outputFiles } = await esbuild.build({
  stdin: { contents: EN_PAGINA, resolveDir: "." },
  bundle: true,
  format: "iife",
  write: false,
});
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage();
const letra = fs.readFileSync(
  "node_modules/@fontsource/alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff2",
  "base64",
);
await page.addStyleTag({
  content: `@font-face{font-family:"Alfa Slab One";src:url(data:font/woff2;base64,${letra})}`,
});
await page.addScriptTag({ content: outputFiles[0].text });
const fotos = await page.evaluate(
  (q) => window.dibuja(q),
  Object.values(ICONOS),
);
fs.mkdirSync(SALE, { recursive: true });
Object.keys(ICONOS).forEach((nombre, i) => {
  const foto = png(Buffer.from(fotos[i], "base64"), ICONOS[nombre][0]);
  fs.writeFileSync(`${SALE}/${nombre}.png`, foto);
  console.log(nombre, `${Math.round(foto.length / 1024)} KB`);
});
await browser.close();
