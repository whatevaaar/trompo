// Lo que se dibuja en la apertura (ADR 0044): la puerta, el paquete, el mecate, la caja
// por dentro y lo que se ve desde el camión. Los colores los pone el estilo: en casa,
// las mismas clases salen en dos tintas.

/** @type {(caja: string, clase: string, dentro: string) => string} */
const svg = (caja, clase, dentro) =>
  `<svg class="${clase}" viewBox="${caja}" aria-hidden="true">${dentro}</svg>`;
/** @type {(n: number, f: (i: number) => string) => string} */
const veces = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

/** Un timbre de correo, con su orilla picada. @type {(x: number, y: number, a: number, fondo: string, dentro: string) => string} */
const timbre = (x, y, a, fondo, dentro) =>
  `<g transform="translate(${x} ${y}) rotate(${a})"><path class="luz pica" d="M0 0H40V48H0Z"/><path class="${fondo}" d="M5 5H35V43H5Z"/>${dentro}</g>`;
const TIMBRES =
  timbre(
    64,
    20,
    5,
    "rojo",
    `<path class="oro" d="M20 10 29 20 24 32 20 39 16 32 11 20Z"/>`,
  ) +
  timbre(
    18,
    18,
    -6,
    "azul",
    `<circle class="papel" cx="20" cy="22" r="9"/><path class="raya" d="M8 38H32"/>`,
  ) +
  timbre(
    114,
    20,
    -3,
    "nopal",
    `<path class="papel" d="M20 9 23 19 33 20 25 26 28 36 20 30 12 36 15 26 7 20 17 19Z"/>`,
  );
/** Lo que tiznó el del correo. */
const SELLADO = `<g class="tizne" transform="translate(-98 -18)"><circle cx="150" cy="66" r="25"/><circle cx="150" cy="66" r="17"/><path d="M172 54Q186 48 200 54T228 54M173 66Q187 60 201 66T229 66M172 78Q186 72 200 78T228 78"/></g>`;

/** La caja de frente, con su etiqueta: lo del abuelo, chueco; la dirección, derechita. */
const ETIQUETA = `<g transform="rotate(-2 92 168)"><path class="luz" d="M18 112H176V222H18Z"/><path class="guia" d="M30 190H164M30 207H130"/><text class="chueca" x="28" y="136">De: tu abuelo</text><text class="derechita" x="28" y="168">Para: su nieto</text><text class="derechita chica" x="30" y="187">Calle Norte 12, int. 4</text><text class="derechita chica" x="30" y="204">Lejos de la cuadra</text></g>`;
export const PAQUETE = `<path class="carton" d="M0 14Q128 4 256 12L260 246Q130 256 -3 248Z"/><path class="cinta" d="M0 128Q130 122 258 128V150Q130 144 0 150Z"/><path class="pliegue" d="M6 30 20 24M240 236 252 226M8 236 22 242"/>${ETIQUETA}${SELLADO}${TIMBRES}`;

/** Tu casa: la puerta abierta, el tapete y el paquete. */
export const PUERTA = svg(
  "0 0 390 844",
  "fondo casa",
  `<path class="papel" d="M-400-200H800V1100H-400Z"/>
  <path class="sombra" d="M-400 620H800V1100H-400Z"/>
  <path class="raya" d="M-400 620H800"/>
  <g class="fina">${veces(13, (i) => `<path d="M${-280 + i * 80} 620 ${-780 + i * 162} 1100"/>`)}</g>
  <path class="papel" d="M70 96H320V622H70Z"/>
  <path class="sombra" d="M90 118H300V622H90Z"/>
  <path class="papel" d="M90 118 172 150V650L90 622Z"/>
  <path class="raya" d="M106 176 156 194V330L106 318ZM106 360 156 372V560L106 546Z"/>
  <circle class="tinta" cx="160" cy="412" r="6"/>
  <g class="fina">${veces(9, (i) => `<path d="M${188 + i * 12} ${150 + (i % 3) * 18}V${560 - (i % 4) * 30}"/>`)}</g>
  <path class="papel" d="M338 300H368V344H338Z"/><circle class="tinta" cx="353" cy="322" r="7"/>
  <g class="suena"><path d="M378 300 392 290M382 322H398M378 344 392 354"/></g>
  <path class="papel" d="M66 654H330L366 744H30Z"/>
  <g class="fina">${veces(22, (i) => `<path d="M${34 + i * 15.6} 744V754"/>`)}</g>`,
);

/** Un cordel: su orilla de tinta y, encima, el trenzado. @type {(d: string) => string} */
const cordel = (d) =>
  `<path class="mecate" d="${d}"/><path class="mecate-luz" d="${d}"/>`;
/** El mecate amarrado: dos vueltas y su moño, que se deshace. */
export const MECATE = `<g class="vueltas">${cordel("M206 8V250")}${cordel("M-2 92H260")}${cordel("M206 92Q226 120 224 152")}</g><g class="mono">${cordel("M206 92C166 46 140 70 154 92 164 108 190 102 206 92Z")}${cordel("M206 92C240 46 264 70 252 92 244 108 222 102 206 92Z")}<path class="nudo" d="M194 82Q206 74 218 82 224 92 217 102 206 110 195 102 189 92 194 82Z"/></g>`;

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

/** Por dentro: el periódico, el hueco de la cuerda y la cajita. */
export const ADENTRO = svg(
  "0 0 390 844",
  "fondo",
  `<path class="hondo" d="M-400-200H800V1100H-400Z"/>
  <path class="carton" d="M20 150 370 140 382 660 10 668Z"/>
  <path class="fondo-caja" d="M46 178 344 170 354 634 38 640Z"/>
  <g class="fina">${veces(16, (i) => `<path d="M${48 + i * 19} ${176 + (i % 2)}L${42 + i * 20} 638"/>`)}</g>
  <path class="papel" d="M40 190 96 176 130 196 176 172 226 198 276 174 346 182 340 250 300 236 262 262 210 240 158 266 112 240 74 262 44 248Z"/>
  <g class="letritas">${veces(7, (i) => `<path d="M${62 + i * 39} ${204 + (i % 2) * 8}h26m-26 8h22m-22 8h25"/>`)}</g>
  <circle class="hueco" cx="130" cy="384" r="74"/>
  <circle class="hueco-dentro" cx="130" cy="384" r="26"/>
  <g class="huella"><circle cx="130" cy="384" r="62"/><circle cx="130" cy="384" r="50"/><circle cx="130" cy="384" r="38"/></g>`,
);
/** La cajita de cerillos que lleva a la cuadra. */
export const CAJITA = svg(
  "0 0 150 190",
  "cajita",
  `<path class="azul" d="M8 10H142V150H8Z"/><path class="rojo" d="M8 150H142V182H8Z"/>
  <path class="oro" d="M18 20H132V140H18Z"/><path class="rojo" d="M24 26H126V134H24Z"/>
  <g class="rayos">${veces(12, (i) => `<path transform="rotate(${i * 30} 75 74)" d="M75 74 69 20H81Z"/>`)}</g>
  <circle class="papel" cx="75" cy="74" r="25"/>
  <path class="azul" d="M60 66Q75 56 90 66 94 76 83 84L75 96 67 84Q56 76 60 66Z"/><path class="oro" d="M70 61 71 55H79L80 61Z"/>
  <path class="luz" d="M20 110H130V132H20Z"/><text class="cartel" x="75" y="127">LA CUADRA</text>
  <g class="puntos">${veces(24, (i) => `<circle cx="${14 + (i % 12) * 11}" cy="${160 + Math.floor(i / 12) * 12}" r="2.4"/>`)}</g>`,
);

// --- Desde el camión ----------------------------------------------------------
/** @type {(x: number, w: number, alto: number, clase: string, cols: number) => string} */
function edificio(x, w, alto, clase, cols) {
  const paso = w / cols;
  const pisos = Math.floor((alto - 30) / 44);
  return `<path class="${clase}" d="M${x} ${560 - alto}H${x + w}V560H${x}Z"/>${veces(
    cols * pisos,
    (i) =>
      `<path class="vidrio" d="M${x + (i % cols) * paso + paso * 0.26} ${560 - alto + 20 + Math.floor(i / cols) * 44}h${paso * 0.48}v24h${-paso * 0.48}z"/>`,
  )}`;
}
/** @type {(x: number, w: number, alto: number, clase: string, puerta: string, techo: string) => string} */
const casa = (x, w, alto, clase, puerta, techo) =>
  `<path class="${clase}" d="M${x} ${560 - alto}H${x + w}V560H${x}Z"/><path class="${techo}" d="M${x - 6} ${560 - alto}H${x + w + 6}V${574 - alto}H${x - 6}Z"/><path class="${puerta}" d="M${x + 16} 560V482H${x + 52}V560Z"/><path class="papel" d="M${x + w - 62} 476H${x + w - 18}V514H${x + w - 62}Z"/><path class="raya" d="M${x + w - 40} 476V514M${x + w - 62} 495H${x + w - 18}"/>`;
/** @type {(x: number, n: number) => string} */
const picado = (x, n) =>
  `<path class="raya" d="M${x} 300Q${x + n * 17} 340 ${x + n * 34} 300"/>${veces(
    n,
    (i) => {
      const k = (i + 0.5) / n;
      const y = 300 + 80 * k * (1 - k);
      const color = ["rosa", "oro", "turquesa", "rojo", "nopal"][i % 5];
      return `<path class="${color}" d="M${x + i * 34 + 3} ${y}h28v28l-7-6-7 6-7-6-7 6z"/>`;
    },
  )}`;
/** Lo que pasa por la ventana, de tu casa a la suya: 2400 de largo. */
const CALLE = `<path class="cielo" d="M0 0H2400V600H0Z"/>
  <circle class="oro" cx="2010" cy="190" r="74"/>
  ${edificio(20, 130, 300, "sombra", 3)}${edificio(170, 96, 380, "papel", 2)}${edificio(290, 150, 250, "sombra", 4)}${edificio(470, 110, 340, "papel", 3)}${edificio(610, 140, 210, "sombra", 3)}
  <path class="cerro" d="M760 560Q900 380 1060 470T1380 430 1700 500V560Z"/>
  ${veces(5, (i) => `<path class="raya" d="M${800 + i * 110} 560V400M${782 + i * 110} 416H${818 + i * 110}"/>`)}
  <path class="raya" d="M800 416Q855 436 910 416T1020 416 1130 416 1240 416"/>
  ${casa(1290, 150, 130, "turquesa", "oro", "rojo")}${casa(1452, 130, 170, "rosa", "azul", "oro")}
  ${casa(1600, 170, 140, "oro", "rojo", "azul")}${casa(1786, 140, 190, "rojo", "turquesa", "papel")}
  ${casa(1944, 180, 150, "azul", "rosa", "oro")}${casa(2140, 150, 180, "nopal", "oro", "rojo")}${casa(2300, 140, 140, "rosa", "papel", "azul")}
  <path class="tinta" d="M1490 390V360H1540V390ZM1836 370V336H1890V370Z"/>
  ${picado(1440, 9)}${picado(1750, 10)}${picado(2096, 9)}
  <path class="suelo" d="M0 560H2400V700H0Z"/><path class="raya" d="M0 560H2400M0 592H2400"/>
  <text class="letrero" x="1620" y="466">TIENDITA</text>`;
/** @type {(clase: string) => string} */
export const calle = (clase) =>
  `<div class="calle ${clase}">${svg("0 130 2400 520", "", CALLE)}</div>`;
/** El camión por dentro: el marco, la cortina con sus bolitas y tu asiento. */
export const CAMION = svg(
  "0 0 390 844",
  "fondo camion",
  `<path class="lamina" fill-rule="evenodd" d="M-400-200H800V1100H-400ZM52 210Q34 210 34 230V566Q34 586 52 586H338Q356 586 356 566V230Q356 210 338 210Z"/>
  <path class="marco" d="M52 210Q34 210 34 230V566Q34 586 52 586H338Q356 586 356 566V230Q356 210 338 210Z"/>
  <path class="raya" d="M34 380H356"/>
  <path class="rojo" d="M28 200H362V236Q338 258 314 236 290 258 267 236 243 258 219 236 195 258 171 236 147 258 123 236 99 258 76 236 52 258 28 236Z"/>
  ${veces(7, (i) => `<circle class="oro" cx="${52 + i * 47.6}" cy="258" r="8"/>`)}
  <path class="azul" d="M-400 690H800V1100H-400Z"/><path class="oro" d="M-400 690H800V706H-400Z"/>
  <g class="puntos">${veces(40, (i) => `<circle cx="${10 + (i % 10) * 42}" cy="${736 + Math.floor(i / 10) * 30}" r="4"/>`)}</g>
  <path class="tubo" d="M-400 130H800V142H-400Z"/>${veces(3, (i) => `<g class="agarradera"><path class="raya" d="M${80 + i * 115} 142V160"/><path class="aro" d="M${66 + i * 115} 160H${94 + i * 115}L${98 + i * 115} 186H${62 + i * 115}Z"/></g>`)}`,
);
