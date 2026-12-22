export type Paleta = {
  fondo: string;
  superficie: string;
  superficieAlterna: string;
  borde: string;
  bordeFuerte: string;
  texto: string;
  textoSuave: string;
  primario: string;
  sobrePrimario: string;
  primarioSuave: string;
  sobrePrimarioSuave: string;
  secundario: string;
  sobreSecundario: string;
  acento: string;
  sobreAcento: string;
  acentoSuave: string;
  sobreAcentoSuave: string;
  exito: string;
  error: string;
  errorSuave: string;
};

export type EsquemaColor = "light" | "dark";

// El rojo (error) se reserva para errores y acciones destructivas; nunca como acento.
export const paletaClara: Paleta = {
  fondo: "#F5F4FA",
  superficie: "#FFFFFF",
  superficieAlterna: "#EFEEF6",
  borde: "#E3E1EE",
  bordeFuerte: "#C9C6DA",
  texto: "#1B1A2E",
  textoSuave: "#5B5973",
  primario: "#4F46E5",
  sobrePrimario: "#FFFFFF",
  primarioSuave: "#EAE9FE",
  sobrePrimarioSuave: "#3730A3",
  secundario: "#0F766E",
  sobreSecundario: "#FFFFFF",
  acento: "#F5A524",
  sobreAcento: "#1B1A2E",
  acentoSuave: "#FFF3DA",
  sobreAcentoSuave: "#7A4A00",
  exito: "#15803D",
  error: "#B42318",
  errorSuave: "#FDECEA",
};

export const paletaOscura: Paleta = {
  fondo: "#111120",
  superficie: "#1B1A2E",
  superficieAlterna: "#24233A",
  borde: "#2E2C47",
  bordeFuerte: "#46436A",
  texto: "#F3F2FA",
  textoSuave: "#ABA8C3",
  primario: "#A5A1FF",
  sobrePrimario: "#16143A",
  primarioSuave: "#2B2960",
  sobrePrimarioSuave: "#D6D4FF",
  secundario: "#5EE0CF",
  sobreSecundario: "#062B27",
  acento: "#FFC04D",
  sobreAcento: "#111120",
  acentoSuave: "#3A2E14",
  sobreAcentoSuave: "#FFD98A",
  exito: "#5FD98A",
  error: "#FF8A80",
  errorSuave: "#3B1E25",
};

export function elegirPaleta(esquema: EsquemaColor | null | undefined): Paleta {
  return esquema === "dark" ? paletaOscura : paletaClara;
}
