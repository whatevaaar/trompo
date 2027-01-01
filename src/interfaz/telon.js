// La llama se come la pantalla: sale de donde prendió el cerillo y, al irse, deja
// ver el lugar. Tapa el cambio de un lado al otro.
import { lista, mezcla } from "../base/num.js";

// Lo que tarda en crecer y en irse, y lo que se deja ver el cerillo antes (ms).
const TARDA = { crece: 360, espera: 160, seVa: 320 };
// De afuera a adentro, tinta, rojo, oro y papel: lo que mide cada lengua.
const LENGUAS = [1.12, 1, 0.74, 0.42];
const LUMBRE = {
  puntas: 60,
  // A media llamarada: en qué momento va, y lo que mide a los lados y hacia
  // arriba, en partes de lo que falta por tapar. Con más ganas, más grande.
  medio: 0.5,
  lado: [0.16, 0.26],
  arriba: [0.5, 0.85],
  // Los picos, cuántos y qué hondos.
  picos: 3,
  hondo: 0.3,
  afila: 7,
  // Empieza del tamaño de la flama que ya se ve (px).
  de: [
    [9, 15],
    [44, 78],
  ],
  pasa: 1.12,
};
/** La orilla de la llama, alrededor de su punto.
 * @type {(x: number, y: number, radio: (a: number) => number) => string} */
function orilla(x, y, radio) {
  const pts = lista(LUMBRE.puntas, (i) => {
    const a = (i * 2 * Math.PI) / LUMBRE.puntas;
    const r = radio(a);
    return `${Math.round(x + r * Math.sin(a))}px ${Math.round(y - r * Math.cos(a))}px`;
  });
  return `polygon(${pts.join()})`;
}
/** Los tres momentos de una lengua: del tamaño de la flama, con picos para arriba
 * y ya llena. `k`: qué parte de la llama es.
 * @type {(x: number, y: number, ancho: number, alto: number, ganas: number, k: number) => string[]} */
export function crece(x, y, ancho, alto, ganas, k) {
  const { lado, arriba, picos, hondo, afila, de, pasa } = LUMBRE;
  const lejos = Math.hypot(Math.max(x, ancho - x), Math.max(y, alto - y));
  /** @type {(lado: number[], arriba: number[], px: number) => string} */
  const llama = (lado, arriba, px) =>
    orilla(x, y, (a) => {
      const sube = Math.abs(Math.cos(a / 2)) ** afila;
      const pico = 1 - hondo * Math.abs(Math.sin(a * picos));
      const [l, h] = [lado, arriba].map(([p, q]) => mezcla(p, q, ganas));
      return mezcla(l, h, sube) * pico * k * px;
    });
  return [
    llama(de[0], de[1], 1),
    llama(lado, arriba, lejos),
    orilla(x, y, () => lejos * pasa),
  ];
}

/** @typedef {{ cierra: (donde: { x: number, y: number } | null, ganas: number) => Promise<void>, abre: () => void }} Telon */
/** @type {() => Telon} */
export function telon() {
  const tela = /** @type {HTMLElement} */ (document.getElementById("telon"));
  const calma = matchMedia("(prefers-reduced-motion: reduce)");
  tela.replaceChildren(...LENGUAS.map(() => document.createElement("i")));
  return {
    async cierra(donde, ganas) {
      if (calma.matches) return;
      tela.hidden = false;
      const { clientWidth: w, clientHeight: h } = tela;
      const { x, y } = donde ?? { x: w / 2, y: h };
      const van = [...tela.children].map((lengua, i) => {
        const clipPath = crece(x, y, w, h, ganas, LENGUAS[i]);
        return lengua.animate(
          { clipPath, offset: [0, LUMBRE.medio, 1] },
          {
            duration: TARDA.crece,
            delay: TARDA.espera,
            easing: "ease-in",
            fill: "forwards",
          },
        );
      });
      await Promise.all(van.map((v) => v.finished));
    },
    async abre() {
      if (tela.hidden) return;
      const seVa = tela.animate([{ opacity: 1 }, { opacity: 0 }], TARDA.seVa);
      await seVa.finished;
      tela.hidden = true;
      for (const a of tela.getAnimations({ subtree: true })) a.cancel();
    },
  };
}
