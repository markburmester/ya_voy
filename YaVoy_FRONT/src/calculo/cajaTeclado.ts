// `yTeclado` es la coordenada del borde superior del teclado, o null si no se ve. Si Android
// ya ha encogido la ventana, la capa termina en ese borde y no hace falta hueco.
export function espacioBajoCaja(
  altoCapa: number,
  yTeclado: number | null,
  margenInferior: number,
): number {
  return yTeclado === null ? margenInferior : Math.max(0, altoCapa - yTeclado);
}
