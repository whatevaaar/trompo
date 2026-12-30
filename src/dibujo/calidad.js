// La calidad se ajusta sola: si el aparato no alcanza, primero baja la
// resolución y luego las sombras. Vale más que corra a que se vea fino.

/** Resolución (partes de la pantalla) y lado del mapa de sombras (px).
 * @typedef {{ dpr: number, sombra: number }} Nivel */

/** @type {Nivel[]} */
const NIVELES = [
  { dpr: 1, sombra: 2048 },
  { dpr: 0.75, sombra: 2048 },
  { dpr: 0.55, sombra: 1024 },
  { dpr: 0.4, sombra: 512 },
  { dpr: 0.3, sombra: 0 },
];
const MIDE = {
  // Se juzga cada tantos milisegundos, y con al menos estos cuadros.
  cada: 1200,
  cuadros: 3,
  // Más lento que esto (ms por cuadro) baja un nivel; más que el doble, dos.
  lento: 25,
  // Una pausa así (ms) es la pestaña dormida o una carga, no lentitud.
  pausa: 2500,
};

/** Devuelve el reloj que se llama en cada cuadro, con su hora (ms).
 * @type {(cambia: (n: Nivel) => void) => { cuadro: (ahora: number) => void, olvida: () => void }} */
export function calidad(cambia) {
  let nivel = 0;
  let desde = -Infinity;
  let antes = -Infinity;
  let cuadros = 0;
  let lentas = 0;
  /** @type {(ahora: number) => void} */
  const empieza = (ahora) => {
    desde = ahora;
    cuadros = 0;
  };
  return {
    cuadro(ahora) {
      const salto = ahora - antes;
      antes = ahora;
      if (salto > MIDE.pausa) return empieza(ahora);
      cuadros++;
      if (ahora - desde < MIDE.cada || cuadros < MIDE.cuadros) return;
      const ms = (ahora - desde) / cuadros;
      empieza(ahora);
      // Una vez puede ser una carga; dos seguidas ya es el aparato.
      lentas = ms > MIDE.lento ? lentas + 1 : 0;
      if (lentas < 2) return;
      const baja = ms > 2 * MIDE.lento ? 2 : 1;
      const nuevo = Math.min(NIVELES.length - 1, nivel + baja);
      if (nuevo === nivel) return;
      nivel = nuevo;
      cambia(NIVELES[nivel]);
    },
    /** Lo que viene es una carga: no cuenta. */
    olvida() {
      antes = -Infinity;
    },
  };
}
