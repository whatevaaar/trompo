// La paleta «Lotería»: la única fuente de color del juego (ADR 0024). Fuera de
// aquí no se escribe ningún color; `tools/check-repo.js` lo revisa. Las
// variables de CSS salen de aquí al compilar (tools/build.js).

/** @typedef {{ sombra: string, base: string, luz: string }} Escala */
export const rojo = { sombra: "#8f1626", base: "#c9202d", luz: "#f0604a" };
export const azul = { sombra: "#1b4a9c", base: "#2765c4", luz: "#8fb8ee" };
export const oro = { sombra: "#9c5414", base: "#f4b02c", luz: "#ffd978" };
export const papel = { sombra: "#d9a56c", base: "#f8e9cb", luz: "#fff6e2" };
export const tinta = { sombra: "#0b1438", base: "#14205a", luz: "#46558f" };
export const nopal = { sombra: "#174f38", base: "#23754c", luz: "#9ad3a6" };
export const rosa = { sombra: "#8c1650", base: "#c4216d", luz: "#f48fb8" };
export const turquesa = { sombra: "#0a4d56", base: "#0e7079", luz: "#7fd3cf" };

/** Las que pintan a los trompos, y más se usan. */
export const TINTAS = {
  rojo: rojo.base,
  azul: azul.base,
  oro: oro.base,
  papel: papel.base,
  // Estas dos se ganan en la campaña (ADR 0038): ninguna pinta sale con ellas.
  turquesa: turquesa.base,
  rosa: rosa.base,
};
/** Contornos, sombras de las letras y rayas. */
export const TINTA = tinta.base;

/** El oficio de cada tinta: un color dice siempre lo mismo. */
export const OFICIOS = {
  juega: rojo.base,
  mio: azul.sombra,
  rival: rosa.base,
  puesto: oro.base,
  peligro: rojo.sombra,
  fondo: papel.base,
  texto: tinta.base,
  lugar: nopal.base,
  tesoro: turquesa.base,
};

/** Grises que no son color sino altura: el relieve de lo pintado. */
export const ALTURA = {
  hondo: "#1c1c1c",
  fondo: "#4a4a4a",
  plano: "#606060",
  tinta: "#8a8a8a",
  filo: "#cfcfcf",
  cara: "#ffffff",
};
/** Para dejar una textura con sus colores. */
export const SIN_TINTE = "#ffffff";
/** La luz de la tarde. No es pintura: tiñe todo lo demás. */
export const LUZ = { sol: "#ffd09a", cielo: "#a4b8ff", suelo: "#a0603c" };

// Un canal: dónde empieza cada uno en «#rrggbb», y hasta cuánto llega.
const HEX = 16;
const CANAL = { en: [1, 3, 5], max: 255 };
const PARTES = { mezcla: 4, aguada: 100 };
/** @type {(canales: number[]) => string} */
const enHex = (canales) =>
  `#${canales.map((v) => Math.round(v).toString(HEX).padStart(2, "0")).join("")}`;
/** @type {(color: string) => number[]} */
const canales = (color) =>
  CANAL.en.map((i) => parseInt(color.slice(i, i + 2), HEX));

// De la fórmula de contraste de WCAG.
const WCAG = {
  recto: [0.04045, 12.92],
  curva: [0.055, 2.4],
  pesa: [0.2126, 0.7152, 0.0722],
  piso: 0.05,
};
/** @type {(color: string) => number} */
function brillo(color) {
  const [hasta, entre] = WCAG.recto;
  const [corre, potencia] = WCAG.curva;
  const [r, g, b] = canales(color).map((n, i) => {
    const v = n / CANAL.max;
    const recta = v <= hasta;
    const luz = recta ? v / entre : ((v + corre) / (1 + corre)) ** potencia;
    return luz * WCAG.pesa[i];
  });
  return r + g + b;
}
/** Cuánto resalta un color de otro: de 1, nada, a 21.
 * @type {(a: string, b: string) => number} */
export function contraste(a, b) {
  const [x, y] = [brillo(a), brillo(b)];
  return (Math.max(x, y) + WCAG.piso) / (Math.min(x, y) + WCAG.piso);
}

/** `n` cuartos de `b` sobre `a`. @type {(a: string, b: string, n: number) => string} */
function mezcla(a, b, n) {
  const otro = canales(b);
  return enHex(
    canales(a).map((v, i) => v + ((otro[i] - v) * n) / PARTES.mezcla),
  );
}
/** Un cuarto de `b` sobre `a`. @type {(a: string, b: string) => string} */
export const cuarto = (a, b) => mezcla(a, b, 1);
/** Mitad y mitad. @type {(a: string, b: string) => string} */
export const medio = (a, b) => mezcla(a, b, 2);
/** El color aguado, para dejar ver lo de abajo: cuánto cubre, en partes de 100.
 * @type {(color: string, cubre: number) => string} */
export const aguada = (color, cubre) =>
  color + enHex([(cubre * CANAL.max) / PARTES.aguada]).slice(1);
/** El color de unos pixeles ya pintados. @type {(rgb: number[]) => string} */
export const dePixel = enHex;

/** Maderas, de lo oscuro a lo claro: oro con su sombra, y papel. */
export const MADERA = {
  quemada: cuarto(tinta.sombra, oro.sombra),
  vieja: medio(tinta.sombra, oro.sombra),
  honda: cuarto(oro.sombra, tinta.sombra),
  oscura: oro.sombra,
  parda: cuarto(oro.sombra, oro.base),
  tostada: medio(oro.sombra, oro.base),
  media: papel.sombra,
  clara: cuarto(papel.sombra, oro.luz),
  palida: medio(papel.base, oro.base),
  crema: cuarto(papel.base, oro.base),
};
/** La tierra del patio, más papel que oro: así no se confunde con madera. */
export const ARENA = {
  suelo: cuarto(oro.sombra, papel.sombra),
  ruedo: cuarto(papel.sombra, papel.luz),
  clara: medio(papel.sombra, papel.base),
};
/** Tabique, teja y maceta: rojo con oro. Rosado, el de la azotea al sol. */
export const BARRO = {
  hondo: medio(rojo.sombra, oro.sombra),
  base: medio(rojo.base, oro.sombra),
  vivo: medio(rojo.luz, oro.sombra),
  claro: cuarto(rojo.luz, oro.sombra),
  junta: cuarto(papel.sombra, rojo.base),
  rosado: cuarto(papel.base, rojo.base),
  rosa: medio(papel.base, rojo.luz),
  palido: cuarto(papel.base, rojo.luz),
};
/** La piel de los vecinos (ADR 0027), de la más clara a la más honda: cada una
 * con su sombra. Ninguna baja tanto que se pierda contra la tinta. */
export const PIEL = {
  trigo: { base: medio(papel.sombra, papel.base), sombra: papel.sombra },
  durazno: {
    base: cuarto(papel.sombra, rojo.luz),
    sombra: medio(papel.sombra, rojo.base),
  },
  miel: { base: papel.sombra, sombra: medio(papel.sombra, oro.sombra) },
  canela: {
    base: cuarto(papel.sombra, rojo.sombra),
    sombra: medio(papel.sombra, rojo.sombra),
  },
  cobre: {
    base: medio(papel.sombra, oro.sombra),
    sombra: cuarto(oro.sombra, tinta.luz),
  },
  nuez: {
    base: cuarto(oro.sombra, papel.sombra),
    sombra: cuarto(oro.sombra, rojo.sombra),
  },
  cacao: {
    base: cuarto(oro.sombra, tinta.luz),
    sombra: cuarto(oro.sombra, tinta.sombra),
  },
};
/** Los tonos de las familias (ADR 0040), de mezclas de las ocho. El único que no
 * sale de una mezcla es la pared de los Atómicos: ninguna llega a ser tan viva. */
export const MERCED = {
  verde: medio(nopal.base, turquesa.sombra),
  hondo: cuarto(nopal.sombra, tinta.sombra),
  palo: cuarto(papel.sombra, oro.luz),
  claro: medio(papel.sombra, papel.base),
  miel: medio(oro.sombra, oro.base),
  veta: cuarto(oro.sombra, papel.sombra),
};
/** El Yunque: madera ahumada y fierro. */
export const YUNQUE = {
  palo: medio(oro.sombra, rojo.sombra),
  veta: medio(oro.sombra, tinta.sombra),
  claro: cuarto(oro.sombra, oro.base),
  fierro: medio(tinta.luz, tinta.base),
  filo: cuarto(tinta.luz, papel.luz),
  hondo: cuarto(tinta.base, tinta.luz),
};
/** El Grillo: plástico verde. */
export const GRILLO = {
  verde: medio(nopal.base, nopal.luz),
  hondo: nopal.base,
  brote: cuarto(nopal.luz, papel.luz),
};
export const RING = {
  lamina: cuarto(azul.sombra, azul.base),
  honda: medio(azul.sombra, tinta.base),
  costura: rojo.base,
  brillo: oro.luz,
};
export const ATOMICOS = {
  pared: "#36cabb",
  reflejo: cuarto(turquesa.luz, papel.luz),
  noche: cuarto(tinta.base, azul.sombra),
  nucleo: rojo.base,
  penumbra: rojo.sombra,
  lumbre: rojo.luz,
};
/** Las canas. */
export const PLATA = medio(papel.luz, tinta.luz);
/** El fondo de todo, detrás de la mesa y de la página. */
export const LEJOS = oro.sombra;
/** Lo de arriba: el cielo del menú, que es el mismo en todos los lugares
 * (ADR 0025), y el de la mesa de cada uno. */
export const CIELO = {
  menu: {
    rayos: { claro: papel.luz, oscuro: cuarto(azul.base, azul.luz) },
    // El sol: su papel y sus puntos. Si tu trompo es de papel va celeste, para
    // que no se pierda contra él.
    sol: [papel.luz, azul.base],
    solDePapel: [azul.luz, azul.base],
    // Lo que asoma donde se descarapeló, y lo de más allá de la barda.
    pelado: [cuarto(azul.luz, papel.base), azul.luz],
    lejos: azul.sombra,
  },
  // El del trompo que se estrena.
  fiesta: {
    rayos: { claro: oro.base, oscuro: rojo.base },
    pelado: [cuarto(oro.base, papel.base), rojo.sombra],
  },
  patio: { mesa: medio(papel.base, oro.base) },
  cancha: {
    mesa: {
      lejos: cuarto(papel.sombra, oro.luz),
      cerca: medio(papel.base, oro.base),
    },
  },
  azotea: {
    // Las franjas, de arriba al horizonte, y la bruma de la ciudad.
    mesa: {
      franjas: [
        rojo.luz,
        medio(rojo.luz, papel.sombra),
        cuarto(papel.sombra, oro.luz),
        medio(papel.base, oro.base),
      ],
      bruma: cuarto(papel.base, oro.base),
    },
  },
};
