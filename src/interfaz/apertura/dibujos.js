// Los garabatos que tu abuelo hizo al margen de la carta (ADR 0044).

/** @type {(n: number, f: (i: number) => string) => string} */
const veces = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
/** @type {(caja: string, clase: string, dentro: string) => string} */
const svg = (caja, clase, dentro) =>
  `<svg class="${clase}" viewBox="${caja}" aria-hidden="true">${dentro}</svg>`;
export const GARABATOS = {
  dedo: svg(
    "0 0 90 90",
    "garabato dedo",
    `<path d="M10 62Q34 50 62 52 74 53 74 61 73 68 60 68 40 70 14 80"/><path d="M66 56Q70 59 69 65"/><g class="agarra"><path d="M34 52Q28 40 35 36 41 34 43 43M43 43Q42 32 49 32 55 33 53 44M53 44Q54 36 60 39 64 43 58 52"/><path d="M34 42Q20 32 24 16M58 40Q64 28 62 14"/></g>`,
  ),
  trompo: svg(
    "0 0 90 90",
    "garabato trompo",
    `<g class="baila"><path d="M26 34Q45 24 64 34 72 48 56 60L45 78 34 60Q18 48 26 34Z"/><path d="M36 29 38 20H52L54 29M23 44Q45 54 67 44M29 56Q45 63 61 55"/></g><path class="aire" d="M10 76Q28 88 45 82M80 74Q64 88 50 84M12 30Q6 44 12 56M78 28Q86 42 79 56"/>`,
  ),
  lluvia: svg(
    "0 0 90 90",
    "garabato lluvia",
    `<path d="M10 68Q45 56 80 68 45 86 10 68ZM26 69Q45 63 64 69"/><g class="gotas">${veces(12, (i) => `<path d="M${14 + ((i * 29) % 66)} ${4 + ((i * 17) % 42)}l-4 11"/>`)}</g>`,
  ),
};
