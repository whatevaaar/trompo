// La carta del abuelo (ADR 0044): cómo empieza y cómo se
// despide lo escribió Emiliano, y lo de en medio se escribió con él. Cada renglón es un párrafo;
// `dibujo`, el garabato que lleva al margen.
/** @typedef {{ dice: string, dibujo?: "dedo" | "trompo" | "lluvia", firma?: boolean }} Parrafo */
/** @type {readonly Parrafo[]} */
export const CARTA = [
  { dice: "Para mi nieto:" },
  {
    dice: "Tal vez no te acuerdes de mí. Te cargué una vez. Tenías tres días y me agarraste el dedo como si fuera cuerda.",
    dibujo: "dedo",
  },
  {
    dice: "En esta cuadra todos los pleitos se arreglan a trompo. Yo los arreglé todos menos uno, el de mi propia casa. Por eso creciste lejos, y por eso te escribo en vez de contártelo.",
  },
  {
    dice: "Ahí te va El Renegado. Le puse así porque nunca giró para donde le dijeron. Salió a mí.",
    dibujo: "trompo",
  },
  {
    dice: "Píntalo como quieras, pero no le tapes los golpes: cada uno es de alguien. Ve a la cuadra y pregúntales. Te van a contar de mí mejor que yo, aunque Don Clavo exagera.",
  },
  {
    dice: "La cuerda te la debo. Se quedó en una partida que nos paró la lluvia.",
    dibujo: "lluvia",
  },
  { dice: "Jálale para donde se te acomode." },
  {
    dice: "Piensa en mí cuando tires este trompo. Nos faltó tiempo.",
  },
  { dice: "Con cariño,", firma: true },
  { dice: "Tu abuelo, el Zurdo", firma: true },
];
