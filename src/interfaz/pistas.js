// Las pistas de los dos gestos (ADR 0019): de una en una, cuando sirven, y
// hasta que ya te salen. No detienen nada.

/** @typedef {"latigazo" | "mantener" | "orilla"} Gesto  la orilla no es gesto:
 *   se da por sabida con verla (ADR 0026) */
/** @typedef {Record<Gesto, number>} Sabidas  cuántas veces le ha salido */

const DICE = {
  latigazo: "Lánzale un latigazo con el dedo",
  mantener: "¡Te embiste! Mantén el dedo",
  orilla: "¡Aguas! Aquí no hay bordo: si te caes, pierdes",
};
const PISTA = {
  // Con esto ya se la sabe.
  veces: 2,
  // Cuánto se queda y cuánto descansa antes de la siguiente (s).
  dura: 2,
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
      orilla: cuenta(s?.orilla),
    };
  } catch {
    return { latigazo: 0, mantener: 0, orilla: 0 };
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
    /** Es momento de enseñar ese gesto. Mantener urge: quita a la otra. */
    toca(cual) {
      if (sabe[cual] >= PISTA.veces || puesta === cual) return;
      if (cual !== "mantener" && (puesta || descansa > 0)) return;
      puesta = cual;
      queda = cual === "orilla" ? PISTA.lee : PISTA.dura;
      descansa = PISTA.dura + PISTA.descansa;
      on.dice(DICE[cual]);
      if (cual === "orilla") {
        sabe.orilla++;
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
