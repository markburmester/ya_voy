import type { TextStyle } from "react-native";

export const espaciado = { xs: 4, s: 8, m: 16, l: 24, xl: 32, xxl: 48 } as const;

// `esquina`: casi en ángulo recto, con un punto de redondez; la usan botones y
// contenedores. `redondo` solo para círculos (puntos, indicador de pasos, insignias).
export const radios = { esquina: 4, redondo: 999 } as const;

export const anchoMaximo = 560;

export const sombras = {
  tarjeta: "0px 1px 2px rgba(20, 18, 50, 0.06), 0px 4px 12px rgba(20, 18, 50, 0.05)",
  destacada: "3px 4px 0px #000000",
} as const;

export type VarianteTexto = "display" | "titulo" | "subtitulo" | "cuerpo" | "pequeno" | "etiqueta";

type EstiloTipografia = Pick<
  TextStyle,
  | "fontFamily"
  | "fontSize"
  | "fontWeight"
  | "lineHeight"
  | "letterSpacing"
  | "textTransform"
  | "fontVariant"
>;

// Archivo Black (Google Fonts) para títulos, cifras y botones, como las letras del logo.
// Solo tiene un grosor, así que va con fontWeight "400": con otro grosor Android puede
// sustituirla por la fuente del sistema. El texto corrido sigue en la fuente del sistema.
export const fuenteMarca = "ArchivoBlack_400Regular";

export const tipografia: Record<VarianteTexto, EstiloTipografia> = {
  display: {
    fontFamily: fuenteMarca,
    fontSize: 42,
    fontWeight: "400",
    lineHeight: 52,
    letterSpacing: -0.5,
    fontVariant: ["tabular-nums"],
  },
  titulo: { fontFamily: fuenteMarca, fontSize: 26, fontWeight: "400", lineHeight: 34, letterSpacing: -0.3 },
  subtitulo: { fontFamily: fuenteMarca, fontSize: 17, fontWeight: "400", lineHeight: 24 },
  cuerpo: { fontSize: 16, fontWeight: "400", lineHeight: 24 },
  pequeno: { fontSize: 14, fontWeight: "500", lineHeight: 20 },
  etiqueta: {
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
};
