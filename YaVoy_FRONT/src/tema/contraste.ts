const FORMATO_HEX = /^#[0-9A-Fa-f]{6}$/;

function luminancia(color: string): number {
  if (!FORMATO_HEX.test(color)) {
    throw new Error(`Color no válido: ${color}. Se espera #RRGGBB`);
  }
  const canales = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  const [r, g, b] = canales.map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(colorA: string, colorB: string): number {
  const a = luminancia(colorA);
  const b = luminancia(colorB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
