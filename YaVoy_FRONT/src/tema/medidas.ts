import type { TextStyle } from "react-native";

export const espaciado = { xs: 4, s: 8, m: 16, l: 24, xl: 32, xxl: 48 } as const;

export const radios = { s: 10, m: 14, l: 20, redondo: 999 } as const;

export const anchoMaximo = 560;

export const sombras = {
  tarjeta: "0px 1px 2px rgba(20, 18, 50, 0.06), 0px 4px 12px rgba(20, 18, 50, 0.05)",
  destacada: "0px 8px 24px rgba(79, 70, 229, 0.28)",
} as const;

export type VarianteTexto = "display" | "titulo" | "subtitulo" | "cuerpo" | "pequeno" | "etiqueta";

type EstiloTipografia = Pick<
  TextStyle,
  "fontSize" | "fontWeight" | "lineHeight" | "letterSpacing" | "textTransform" | "fontVariant"
>;

export const tipografia: Record<VarianteTexto, EstiloTipografia> = {
  display: {
    fontSize: 44,
    fontWeight: "800",
    lineHeight: 52,
    letterSpacing: -1,
    fontVariant: ["tabular-nums"],
  },
  titulo: { fontSize: 28, fontWeight: "800", lineHeight: 34, letterSpacing: -0.5 },
  subtitulo: { fontSize: 18, fontWeight: "700", lineHeight: 24, letterSpacing: -0.2 },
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
