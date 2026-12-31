// Un resorte: `x` persigue a su `meta`. En la mano no se mueve solo, y con calma
// salta a su lugar.
const PASO = 0.008;

/**
 * @typedef {object} Resorte
 * @property {number} x
 * @property {number} v
 * @property {number} meta
 * @property {boolean} mano  lo trae el dedo
 * @property {(dt: number) => void} avanza
 * @property {(meta: number) => void} salta  de una vez, y quieto
 */
/** `jala` (1/s²) y `frena` (1/s).
 * @type {(x: number, jala: number, frena: number, calma: boolean) => Resorte} */
export const resorte = (x, jala, frena, calma) => ({
  x,
  v: 0,
  meta: x,
  mano: false,
  avanza(dt) {
    if (this.mano) return;
    if (calma) return this.salta(this.meta);
    // En pasos cortos (s), para que no truene si se pierde un cuadro.
    for (let t = dt; t > 0; t -= PASO) {
      const h = Math.min(t, PASO);
      this.v += (this.meta - this.x) * jala * h;
      this.v *= Math.exp(-frena * h);
      this.x += this.v * h;
    }
  },
  salta(meta) {
    this.x = this.meta = meta;
    this.v = 0;
  },
});
