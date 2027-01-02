// Lo que dice cada vecino en la campaña (ADR 0045): hablan de ellos, de ti y de tu
// abuelo. Nunca explican el juego: eso lo enseñan las pantallas.
/** @typedef {{ llega: string, gana: string, pierde: string, entrega?: string }} Voz  al
 *   verte, cuando te gana, cuando le ganas y cuando te da su trompo */
/** @type {Record<string, Voz>} */
export const VOCES = {
  chicharo: {
    llega: "¿Tú eres sangre del Zurdo? ¿Y ése es El Renegado?",
    gana: "¿Gané? ¡¿Le gané a El Renegado?!",
    pierde: "Entonces sí era cierto.",
    entrega: "Ten. Brinca más que yo.",
  },
  clavo: {
    llega: "Esa mella se la hice yo. Aquí te espero, no me muevo.",
    gana: "El Zurdo tampoco sabía moverme.",
    pierde: "Así me ganaba él: desde arriba.",
    entrega: "Treinta años conmigo. Cárgalo con las dos manos.",
  },
  cuete: {
    llega: "Mi jefe perdió con ése. ¡Yo no me espero!",
    gana: "¡Díganle a mi jefe!",
    pierde: "Ni modo. Ya van dos de la familia.",
  },
  paloma: {
    llega: "Aquí se raspó tu trompo. No te me orilles.",
    gana: "Te dije que no te orillaras.",
    pierde: "Él también aprendió a quedarse en medio.",
  },
  aguja: {
    llega: "Yo no corro, mi vida. Yo apunto.",
    gana: "Ahí te quedaste, mi vida.",
    pierde: "Te moviste a tiempo. Él nunca.",
  },
  chispa: {
    llega: "Puro hablar del Zurdo. Hoy van a hablar de mí.",
    gana: "¿Ya ven? Puro cuento.",
    pierde: "Okey. Cuéntame de él.",
  },
  seno: {
    llega: "Llegaste. Íbamos uno a uno.",
    gana: "Otra vez quedó pendiente.",
    pierde: "Ahora sí: se acabó.",
    entrega: "Nadie me había ganado. Llévatelo.",
  },
};
