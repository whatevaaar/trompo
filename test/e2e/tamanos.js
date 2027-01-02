// Cada pantalla en cada tamaño de teléfono (ADR 0041): lo que se toca cabe, no se
// encima y tiene buen tamaño, y nada escrito se corta.
import assert from "node:assert/strict";
import {
  abre,
  alVecino,
  boton,
  cabe,
  completo,
  conFotos,
  cuadros,
  enFase,
  enLugar,
  enPantalla,
  entra,
  foto,
  pagina,
  raspa,
  sale,
} from "./comunes.js";

const TAMANOS = [
  // Lo que deja ver el navegador de un teléfono, con su barra.
  ["360x560", 360, 560],
  ["393x600", 393, 600],
  ["390x664", 390, 664],
  ["412x740", 412, 740],
  ["360x640", 360, 640],
  ["390x844", 390, 844],
  ["430x932", 430, 932],
  ["acostado", 844, 390],
  ["acostado-chico", 640, 360],
];
// Lo menos que mide de alto donde se raspa (px).
const LIJA = 60;

async function recorre(page, nombre) {
  const mira = async (que) => {
    await conFotos(page);
    await cuadros(page, 3);
    await cabe(page, `${que} ${nombre}`);
    await foto(page, `tam-${que}-${nombre}`);
  };
  const lija = async (id) => {
    const { height } = await page.locator(`#${id}`).boundingBox();
    assert.ok(height >= LIJA, `${nombre}: #${id} mide ${height}`);
  };
  await mira("inicio");
  await lija("jugar");
  await abre(page, "cuadra");
  await mira("cuadra");
  await lija("vamos");
  await raspa(page, "vamos");
  await enPantalla(page, "vecino");
  await mira("vecino");
  await lija("va");
  await page.click("#al-taller");
  await enPantalla(page, "taller");
  await mira("taller");
  await page.click("[data-pieza=inicial-cuerpo-alto]");
  await mira("taller-compara");
  await page.click("#nombrar");
  await cabe(page, `nombre ${nombre}`);
  await page.keyboard.press("Escape");
  await page.click("#a-pintura");
  await enPantalla(page, "pintura");
  await mira("pintura");
  await page.click(".tema:nth-child(3)");
  await mira("pintura-adorno");
  await page.evaluate(() => history.go(-4));
  await enPantalla(page, "inicio");
  await abre(page, "rapida");
  await mira("rapida");
  // En la Azotea, con algo ligero, es cuando más dice.
  await page.check("[name=donde][value=azotea]");
  await enLugar(page, "azotea");
  assert.ok(await page.isVisible("#aviso-rapida.ojo"), nombre);
  await mira("rapida-azotea");
  await boton(page, "Poner otro rival").click();
  await mira("rapida-azotea-dos");
  const [aviso, quita] = await Promise.all(
    ["#aviso-rapida", "#otro-rival"].map((id) =>
      page.locator(id).boundingBox(),
    ),
  );
  assert.ok(aviso.y + aviso.height <= quita.y, `el aviso y la ×, ${nombre}`);
  await boton(page, "Quitar a uno").click();
  await page.check("[name=donde][value=patio]");
  await enLugar(page, "patio");
  await lija("juega-rapida");
  await raspa(page, "juega-rapida");
  await enFase(page, "lanza");
  await mira("partida");
  await boton(page, "Salir de la partida").click();
  await cabe(page, `salida ${nombre}`);
  await foto(page, `tam-salida-${nombre}`);
  await boton(page, "Seguir").click();
  await sale(page);
}

export default async function tamanos(sitio) {
  // Con una ganada puesta: así el vecino trae todo lo que puede decir.
  const g = {
    id: "g1",
    lugar: "cuerpo",
    modelo: "alto",
    estado: 2,
    origen: { vecino: "paloma", semilla: 20 },
    inicial: false,
  };
  const coleccion = {
    v: 1,
    sigue: 2,
    ganadas: [g],
    puestas: {
      punta: "inicial-punta-clavo",
      cuerpo: "g1",
      cabeza: "inicial-cabeza-domo",
    },
    reta: null,
    espera: [],
    regalaron: [],
  };
  const { page, cierra } = await entra(sitio, 360, 640, {
    guardado: { "trompo.coleccion": coleccion },
  });
  for (const [nombre, width, height] of TAMANOS) {
    await page.setViewportSize({ width, height });
    await recorre(page, nombre);
  }
  await cierra();
  await enLaAzotea(sitio);
}
/** Paloma, con todo lo que puede decir: lo que pide, el daño y que el trompo es
 * ligero. */
async function enLaAzotea(sitio) {
  const origen = { vecino: "cuete", semilla: 20 };
  const g = { id: "g1", lugar: "cuerpo", modelo: "alto", estado: 2, origen };
  const puestas = {
    punta: "inicial-punta-bola",
    cuerpo: "g1",
    cabeza: "inicial-cabeza-plana",
  };
  const { page, cierra } = await pagina(sitio, {
    guardado: {
      "trompo.juego": completo({
        ...{ v: 2, iniciales: "tres", sigue: 2, activo: "t1" },
        ganadas: [{ ...g, inicial: false }],
        trompos: [
          {
            ...{ id: "t1", nombre: "", mano: "derecha", familia: "patio" },
            ...{ modelo: "", pinta: { semilla: 7 }, puestas },
          },
        ],
        campanas: { cuadra: { paso: 3, prendas: [], estampas: {} } },
      }),
    },
  });
  await alVecino(page);
  await enLugar(page, "azotea");
  for (const [nombre, width, height] of TAMANOS) {
    await page.setViewportSize({ width, height });
    await conFotos(page);
    await cuadros(page, 3);
    assert.ok(await page.isVisible("#aviso-lugar.ojo"), nombre);
    await cabe(page, `la Azotea ${nombre}`);
    const [juego, pie] = await Promise.all(
      ["#en-juego", "#vecino .pie"].map((q) => page.locator(q).boundingBox()),
    );
    const aUnLado = pie.x >= juego.x + juego.width;
    assert.ok(
      aUnLado || juego.y + juego.height <= pie.y,
      `${nombre}: el aviso tapa lo que está en juego`,
    );
    await foto(page, `tam-azotea-${nombre}`);
  }
  await cierra();
}
