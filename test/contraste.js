// Contraste de WCAG entre dos colores «#rrggbb».
const brillo = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contraste = (a, b) => {
  const [x, y] = [brillo(a), brillo(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
