// Une lo guardado con cada pantalla del menú (ADR 0041): junta lo que hay que enseñar,
// y lo pinta. No decide reglas.
import { imagenDe } from "./dibujo/cerillera/estampas.js";
import { cuadra } from "./interfaz/pantallas/cuadra.js";
import { estreno } from "./interfaz/pantallas/estreno.js";
import { inicio } from "./interfaz/pantallas/inicio.js";
import { rapida } from "./interfaz/pantallas/rapida.js";
import { vecino } from "./interfaz/pantallas/vecino.js";
import {
  armadoDeVecino,
  camino,
  estreno as cualLlego,
  frente,
  pendiente,
  pintaDeVecino,
} from "./partida/cuadra.js";
import { PAREJAS } from "./partida/parejas.js";
import { CAMPANAS, CUADRA, conEstampa } from "./piezas/campanas.js";
import { FAMILIAS, seConoce } from "./piezas/familias.js";
import { trompo } from "./piezas/juego.js";
/** @import { Archivo } from "./interfaz/archivo.js" */
/** @import { Foto } from "./interfaz/pagina.js" */
/** @import { Mio } from "./interfaz/mio.js" */
/** @import { Cual } from "./partida/campana.js" */
/** @import { Escenario } from "./piezas/escenarios.js" */
/** @import { Rapida } from "./piezas/juego.js" */

// Los dos de la puerta de la rápida: adorno, siempre los mismos.
const DE_LA_PUERTA = [
  { vecino: "aguja", semilla: 15 },
  { vecino: "chispa", semilla: 3 },
];
/** @type {(donde: Escenario) => string} */
const estampa = (donde) => imagenDe(donde).src;

/**
 * @param {object} on
 * @param {Archivo} on.archivo
 * @param {Mio} on.mio
 * @param {Foto} on.foto
 * @param {(n: number) => void} on.escoge   un cuadro del camino
 * @param {(r: Partial<Rapida>) => void} on.cambia
 * @param {() => void} on.otro  otro de tus trompos
 */
export function paginas({ archivo, mio, foto, escoge, cambia, otro }) {
  const { juego } = archivo;
  const suInicio = inicio(foto);
  const suCuadra = cuadra(foto, escoge);
  const suVecino = vecino(foto);
  const suEstreno = estreno(foto);
  const suRapida = rapida({
    cambia,
    otro,
    estampa,
    sePuedeDos: (donde) => PAREJAS[donde].length > 0,
  });
  const comoVas = () => {
    const { armario } = mio;
    return {
      pinta: mio.pinta(),
      armado: armario.armado(),
      dano: armario.dano(),
      sellos: armario.sellos(),
    };
  };
  /** Nunca ha ganado nada: solo se ve por dónde empezar. */
  const nuevo = () => {
    const j = juego();
    return j.iniciales === "tres" && !j.campanas[CUADRA].paso;
  };
  const van = () => pendiente(juego())?.van ?? [];
  return {
    nuevo,
    inicio() {
      const j = juego();
      const c = camino(j);
      suInicio.pinta({
        estreno: nuevo(),
        contra:
          pendiente(j)?.contra ??
          c.cuadros.find((q) => q.como === "va")?.contra ??
          [],
        van: van(),
        avance: c.cuadros.map((q) => q.como),
        terminada: c.terminada,
        faltan: c.de - c.doradas,
        mio: comoVas(),
        rivales: DE_LA_PUERTA.map(({ vecino, semilla }) => ({
          pinta: pintaDeVecino(vecino, semilla),
          armado: armadoDeVecino(vecino),
        })),
        estampa: estampa(j.rapida.donde),
      });
    },
    /** @type {(n?: number) => void} */
    cuadra: (n) =>
      suCuadra.pinta(
        {
          ...camino(juego()),
          ...{ van: van(), estampa, mio: comoVas() },
          aMedias: (juego().partida?.paso ?? -1) + 1,
        },
        n,
      ),
    /** El cuadro del que se habla. */
    escogido: suCuadra.cual,
    /** → la que pide, para aceptarla. @type {(cual: Cual) => string | null} */
    vecino(cual) {
      const f = frente(juego(), cual);
      if (!f) return null;
      suVecino.pinta({
        ...f,
        // Por gusto se juega con todo sano.
        mio: { ...comoVas(), ...(f.repite && { dano: undefined }) },
        varios: mio.cuantos() > 1,
        apuesta: mio.armario.conQueApostar(),
      });
      return f.pide?.id ?? null;
    },
    /** @type {(contra: string[]) => void} */
    rapida: (contra) =>
      suRapida.pinta(
        juego().rapida,
        contra,
        mio.cuantos() > 1,
        mio.armario.armado().cuerpo,
      ),
    /** @type {(id: string, ultimo: string) => void} */
    estreno(id, ultimo) {
      const j = juego();
      const t = trompo(j, id);
      const { nombre, deDoradas } = cualLlego(j, id);
      const deFabrica =
        t && seConoce(t) ? FAMILIAS[t.familia].modelos[t.modelo].nombre : "";
      const { estampas } = j.campanas[CUADRA];
      suEstreno.pinta({
        nombre: deFabrica || nombre,
        deDoradas,
        ultimo,
        estampas: conEstampa(CAMPANAS[CUADRA]).map((vecino) => ({
          vecino,
          es: estampas[vecino] ?? "normal",
        })),
      });
    },
  };
}
