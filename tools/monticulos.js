// Los montones de la Carpintería (ADR 0033): si se usan, si siguen premiando la
// habilidad y cómo le va ahí a Don Clavo, que es de la casa.
//
//   node tools/monticulos.js [rondas]   contra el ruedo liso. HILOS=4 usa cuatro
//   node tools/monticulos.js campo      los 27 armados, para saber los extremos
import { armados, nombre } from "../src/piezas/catalogo.js";
import { parejas } from "./manas.js";

const DONDE = "carpinteria";
// El mejor y el peor de los 27, medidos con `campo`. Si cambia la física o las
// piezas, se vuelven a buscar: la compuerta solo cuida a estos dos.
export const EXTREMOS = {
  mejor: { punta: "clavo", cuerpo: "alto", cabeza: "domo" },
  peor: { punta: "chata", cuerpo: "ancho", cabeza: "corona" },
};
// Las rondas de cada armado al buscarlos.
const CAMPO = 520;
const DUELOS = {
  parejo: ["experto", "experto"],
  maestria: ["experto", "novato"],
  clavo: ["experto+clavo", "experto"],
  sabe: ["experto-clavo", "experto+clavo"],
};
const igual = (a, b) => nombre(a) === nombre(b);
/** Lo que gana un armado contra los otros 26, n rondas repartidas. */
async function contraTodos(quienes, n) {
  const todos = armados();
  const casos = quienes.flatMap((armado) =>
    todos
      .filter((otro) => !igual(otro, armado))
      .map((otro) => [
        { armado, mano: "experto" },
        { armado: otro, mano: "experto" },
        DONDE,
      ]),
  );
  const filas = await parejas(casos, Math.ceil(n / (todos.length - 1)));
  const rivales = todos.length - 1;
  return quienes.map((_, i) =>
    filas
      .slice(i * rivales, (i + 1) * rivales)
      .reduce((s, f) => s + f.gana / rivales, 0),
  );
}
const mide = (donde, n) =>
  parejas(
    Object.values(DUELOS).map((par) => [...par, donde]),
    n,
  );
/** Lo que revisa la compuerta. */
export async function mideMontones(n, nExtremos) {
  const [parejo, maestria, clavo, sabe] = await mide(DONDE, n);
  const [mejor, peor] = await contraTodos(Object.values(EXTREMOS), nExtremos);
  return {
    usan: parejo.pisa,
    maestria: maestria.gana,
    abrir: parejo.abre,
    dura: parejo.mediana,
    encuentros: parejo.encuentros,
    clavo: clavo.gana,
    picada: sabe.gana,
    mejor,
    peor,
  };
}

const COLUMNAS = {
  gana: "gana",
  abre: "abre",
  mediana: "dura",
  encuentros: "encuentros",
  pisa: "pisa",
  arriba: "arriba",
  embiste: "embiste",
  planta: "planta",
};
const ANCHO = { nombre: 24, cifra: 11 };
async function main(que) {
  if (que === "campo") {
    const todos = armados();
    const gana = await contraTodos(todos, CAMPO);
    const orden = todos.map((a, i) => [gana[i], nombre(a)]);
    for (const [g, quien] of orden.toSorted((a, b) => b[0] - a[0]))
      console.log(`${(100 * g).toFixed(1)}%  ${quien}`);
    return;
  }
  const pon = (l) => l.map((x) => String(x).padStart(ANCHO.cifra)).join("");
  console.log("".padEnd(ANCHO.nombre) + pon(Object.values(COLUMNAS)));
  for (const donde of ["patio", DONDE]) {
    const filas = await mide(donde, Number(que) || 400);
    Object.keys(DUELOS).forEach((id, i) =>
      console.log(
        `${donde} ${id}`.padEnd(ANCHO.nombre) +
          pon(Object.keys(COLUMNAS).map((k) => filas[i][k].toFixed(3))),
      ),
    );
  }
}
if (process.argv[1]?.endsWith("monticulos.js")) await main(process.argv[2]);
