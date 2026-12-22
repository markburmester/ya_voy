export type Paleta = {
  fondo: string;
  superficie: string;
  superficieAlterna: string;
  borde: string;
  bordeFuerte: string;
  tinta: string;
  texto: string;
  textoSuave: string;
  primario: string;
  sobrePrimario: string;
  primarioSuave: string;
  sobrePrimarioSuave: string;
  enfasis: string;
  secundario: string;
  sobreSecundario: string;
  secundarioSuave: string;
  sobreSecundarioSuave: string;
  acento: string;
  sobreAcento: string;
  acentoSuave: string;
  sobreAcentoSuave: string;
  exito: string;
  error: string;
  errorSuave: string;
  rojoMarca: string;
  naranja: string;
};

export type EsquemaColor = "light" | "dark";

// Colores de la marca: amarillo de los rayos, ámbar, tinta negra pura y el azul del pantalón.
// El fondo de todas las pantallas es la imagen de rayos amarillos y ámbar; `fondo` es su
// color base. `texto` y `textoSuave` se leen sobre los dos tonos de los rayos (ámbar
// #FFB000). El rojo del personaje (`rojoMarca`, el del icono) se usa en los botones de
// cancelar y borrar y en los mensajes de error (`naranja` en los de atención); `error` marca errores y acciones
// destructivas.
export const paletaClara: Paleta = {
  fondo: "#FFC914",
  superficie: "#FFFFFF",
  superficieAlterna: "#FFF1CC",
  borde: "#F0E2BF",
  bordeFuerte: "#CDBB92",
  tinta: "#000000",
  texto: "#000000",
  textoSuave: "#3A3A3A",
  primario: "#000000",
  sobrePrimario: "#FFC914",
  primarioSuave: "#FFF0C2",
  sobrePrimarioSuave: "#5C4000",
  enfasis: "#1D4ED8",
  secundario: "#2255EE",
  sobreSecundario: "#FFFFFF",
  secundarioSuave: "#E6EDFF",
  sobreSecundarioSuave: "#1A3FB0",
  acento: "#FFB000",
  sobreAcento: "#000000",
  acentoSuave: "#FFE9C2",
  sobreAcentoSuave: "#7A4100",
  exito: "#15803D",
  error: "#C8261B",
  errorSuave: "#FDECEA",
  rojoMarca: "#F0323C",
  naranja: "#E06A00",
};

export const paletaOscura: Paleta = {
  fondo: "#17131D",
  superficie: "#221C2A",
  superficieAlterna: "#2B2433",
  borde: "#3A3145",
  bordeFuerte: "#5A4E68",
  tinta: "#0B0910",
  texto: "#FFF8EC",
  textoSuave: "#BDB3C8",
  primario: "#FFC914",
  sobrePrimario: "#000000",
  primarioSuave: "#3A2F12",
  sobrePrimarioSuave: "#FFDD73",
  enfasis: "#8FB0FF",
  secundario: "#7FA2FF",
  sobreSecundario: "#0D1A45",
  secundarioSuave: "#1E2747",
  sobreSecundarioSuave: "#B9CCFF",
  acento: "#FFB000",
  sobreAcento: "#17131D",
  acentoSuave: "#3A2C0E",
  sobreAcentoSuave: "#FFD27A",
  exito: "#5FD98A",
  error: "#FF8A80",
  errorSuave: "#3B1E25",
  rojoMarca: "#F0323C",
  naranja: "#FFA552",
};

export function elegirPaleta(esquema: EsquemaColor | null | undefined): Paleta {
  return esquema === "dark" ? paletaOscura : paletaClara;
}
