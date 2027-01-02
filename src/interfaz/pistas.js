// Las pistas de los dos gestos (ADR 0019): de una en una, cuando sirven, y
// hasta que ya te salen. No detienen nada.

/** @typedef {"latigazo" | "mantener" | "quitate" | "orilla" | "bolita"} Gesto  las dos
 *   últimas no son gestos: se saben con leerlas (ADR 0026 y 0036) */
/** @typedef {Record<Gesto, number>} Sabidas  cuántas veces le ha salido */

const DICE = {
  latigazo: "Lánzale un latigazo con el dedo",
  mantener: "¡Te embiste! Mantén el dedo",
  quitate: "¡Te va a caer! Un latigazo te quita",
  orilla: "¡Aguas! Aquí no hay bordo: si te caes, pierdes",
  bolita: "Sacar vale 1. Llega a 3.",
};
const PISTA = {
  // Con esto ya se la sabe.
  veces: 2,
  // Cuánto se queda y cuánto descansa antes de la siguiente (s).
  dura: 2,
  // Las que se leen: cuánto cuenta cada vez. Con una de la bolita basta.
  lecturas: { orilla: 1, bolita: 2 },
  // La de la orilla se lee antes de lanzar, con calma (s).
  lee: 4,
  descansa: 5,
};

/** Lo guardado; lo que no se entiende, en cero.
 * @type {(texto: string | null) => Sabidas} */
export function sabidas(texto) {
  /** @type {(n: unknown) => number} */
  const cuenta = (n) => (Number.isSafeInteger(n) ? Math.max(0, Number(n)) : 0);
  try {
    const s = JSON.parse(texto ?? "");
    return {
      latigazo: cuenta(s?.latigazo),
      mantener: cuenta(s?.mantener),
      quitate: cuenta(s?.quitate),
      orilla: cuenta(s?.orilla),
      bolita: cuenta(s?.bolita),
    };
  } catch {
    return { latigazo: 0, mantener: 0, quitate: 0, orilla: 0, bolita: 0 };
  }
}

/** @type {(sabe: Sabidas, on: { dice: (texto: string) => void, guarda: (s: Sabidas) => void }) => {
 *   toca: (cual: Gesto) => void, salio: (cual: Gesto) => void,
 *   avanza: (dt: number) => void, calla: () => void }} */
export function pistas(sabe, on) {
  /** @type {Gesto | null} */
  let puesta = null;
  let queda = 0;
  let descansa = 0;
  const calla = () => {
    if (puesta) on.dice("");
    puesta = null;
    queda = 0;
  };
  return {
    calla,
    /** Es momento de enseñar ese gesto. Mantener y quitarse urgen: quitan a la otra. */
    toca(cual) {
      if (sabe[cual] >= PISTA.veces || puesta === cual) return;
      const urge = cual === "mantener" || cual === "quitate";
      if (!urge && (puesta || descansa > 0)) return;
      puesta = cual;
      const lee = cual === "orilla" || cual === "bolita";
      queda = lee ? PISTA.lee : PISTA.dura;
      descansa = PISTA.dura + PISTA.descansa;
      on.dice(DICE[cual]);
      if (lee) {
        sabe[cual] += PISTA.lecturas[cual];
        on.guarda(sabe);
      }
    },
    salio(cual) {
      if (puesta === cual) calla();
      if (sabe[cual] >= PISTA.veces) return;
      sabe[cual]++;
      on.guarda(sabe);
    },
    avanza(dt) {
      descansa -= dt;
      queda -= dt;
      if (puesta && queda <= 0) calla();
    },
  };
}
