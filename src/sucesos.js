// Lo que se ve, se siente y se lee de cada suceso de la ronda. No decide reglas.
import { largo, menos } from "./base/vec.js";
import { golpea, siente } from "./efectos/haptica.js";
import { estado } from "./partida/dano.js";
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Gesto } from "./interfaz/pistas.js" */
/** @import { Piezas } from "./partida/dano.js" */
/** @import { Ronda, Suceso } from "./partida/ronda.js" */

// Un golpe así de fuerte detiene la acción un instante (s); que uno plantado te
// regrese, o que una picada atine, más.
const PAUSA = { desde: 2700, tope: 9000, dura: 0.07, jugada: 0.13 };
// Rodar hasta el bordo no se siente; estrellarse así de fuerte (g·cm/s), sí.
const BORDAZO = 3000;
// A esta distancia (cm) el rival está para un latigazo.
const CERCA = 13;
const QUIEN = ["Tu", "Su"];
// Cada quien cuenta la suya: lo que hiciste tú y lo que te hizo el rival.
const DICE = {
  rebota: ["¡Topaste con pared!", "¡Ni te movió!"],
  acierta: ["¡Le caíste encima!", "¡Te picó!"],
};

/**
 * @typedef {object} Oye
 * @property {Escena} vista
 * @property {(texto: string) => void} avisa
 * @property {() => void} marcador
 * @property {(s: number) => void} pausa   detiene la acción (s)
 * @property {(cual: Gesto) => void} toca  es momento de enseñar ese gesto
 * @property {(cual: Gesto) => void} salio
 */

/** @type {(on: Oye) => (r: Ronda, piezas: Piezas[], s: Suceso) => void} */
export function relata({ vista, avisa, marcador, pausa, toca, salio }) {
  /** @type {(r: Ronda, lado: number, como: string) => void} */
  function embestida(r, lado, como) {
    const { pos } = r.lados[lado].trompo;
    if (como === "avisa" || como === "sale") vista.arranca(pos);
    if (como === "avisa" && lado && r.lados[0].planta < 1) toca("mantener");
    else if (como === "acierta" && !lado) salio("latigazo");
    else if (como === "falla" && !lado) avisa("Embestida al aire");
    else if (como === "rebota") {
      vista.jugada("rebota", pos);
      siente("rebota");
      pausa(PAUSA.jugada);
      avisa(DICE.rebota[lado]);
      if (lado) salio("mantener");
    }
  }
  /** @type {(r: Ronda, lado: number, como: string) => void} */
  function picada(r, lado, como) {
    const { pos } = r.lados[lado].trompo;
    if (como !== "acierta") {
      vista.arranca(pos);
      if (como === "falla" && !lado) avisa("Picaste en la tierra");
      return;
    }
    vista.jugada("pica", pos);
    siente("pica");
    pausa(PAUSA.jugada);
    avisa(DICE.acierta[lado]);
  }
  return (r, piezas, s) => {
    if (s.que === "golpe") {
      const { donde, fuerza } = s.golpe;
      vista.golpe(donde, fuerza);
      golpea(fuerza);
      if (fuerza > PAUSA.desde)
        pausa(PAUSA.dura * Math.min(1, fuerza / PAUSA.tope));
    } else if (s.que === "marca" || s.que === "rompe") {
      siente(s.que);
      avisa(`${QUIEN[s.lado]} ${estado(s.lugar, piezas[s.lado][s.lugar])}`);
      marcador();
    } else if (s.que === "bordo") {
      if (s.fuerza < BORDAZO) return;
      vista.golpe(s.donde, s.fuerza);
      golpea(s.fuerza);
    } else if (s.que === "embestida") embestida(r, s.lado, s.como);
    else if (s.que === "picada") picada(r, s.lado, s.como);
  };
}

/** Lo tienes cerca y nadie anda en otra cosa: buen momento para un latigazo.
 * @type {(r: Ronda) => boolean} */
export function estaCerca({ lados: [a, b] }) {
  if (!b.lanzado || a.embiste || a.pica || a.aprieta || b.pica) return false;
  return largo(menos(a.trompo.pos, b.trompo.pos)) < CERCA;
}
