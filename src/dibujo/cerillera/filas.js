// Cómo se enseña una pieza suelta.

/** El resto del trompo, cuando solo importa una pieza. */
export const NEUTRO = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
export const BARNIZ = { roughness: 0.42, metalness: 0, envMapIntensity: 1.4 };
/** Qué tan inclinada hacia quien mira (rad). La punta va casi de perfil: ahí se ve si
 * está chueca. */
export const LADEA = { cabeza: -0.35, cuerpo: -0.62, punta: -0.42 };
/** En el taller se comparan: de pie se ve cuál es alta y cuál es ancha. */
export const DE_PIE = { cabeza: 0.1, cuerpo: 0, punta: -0.42 };
