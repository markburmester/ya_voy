export type Paleta = {
  fondo: string;
  superficie: string;
  borde: string;
  texto: string;
  textoSuave: string;
  primario: string;
  sobrePrimario: string;
  secundario: string;
  sobreSecundario: string;
  acento: string;
  sobreAcento: string;
  exito: string;
  error: string;
};

export type EsquemaColor = "light" | "dark";

export const paletaClara: Paleta = {
  fondo: "#FFF8F3",
  superficie: "#FFFFFF",
  borde: "#E6D5CB",
  texto: "#2B1D17",
  textoSuave: "#6E5B52",
  primario: "#C23B22",
  sobrePrimario: "#FFFFFF",
  secundario: "#0E7C7B",
  sobreSecundario: "#FFFFFF",
  acento: "#FFC83D",
  sobreAcento: "#2B1D17",
  exito: "#2E7D32",
  error: "#C62828",
};

export const paletaOscura: Paleta = {
  fondo: "#1A1420",
  superficie: "#2A2133",
  borde: "#4B3F57",
  texto: "#FCF4EF",
  textoSuave: "#C7B9C4",
  primario: "#FF7B63",
  sobrePrimario: "#1A1420",
  secundario: "#3DD6C6",
  sobreSecundario: "#10201F",
  acento: "#FFD65A",
  sobreAcento: "#1A1420",
  exito: "#7BD88F",
  error: "#FF8A80",
};

export function elegirPaleta(esquema: EsquemaColor | null | undefined): Paleta {
  return esquema === "dark" ? paletaOscura : paletaClara;
}
