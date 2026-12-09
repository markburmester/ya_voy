export const espaciado = { xs: 4, s: 8, m: 16, l: 24, xl: 32 } as const;

export const radios = { s: 8, m: 16, redondo: 999 } as const;

export type VarianteTexto = "titulo" | "subtitulo" | "cuerpo" | "pequeno";

export const tipografia: Record<
  VarianteTexto,
  { fontSize: number; fontWeight: "400" | "500" | "600" | "700" | "800"; lineHeight: number }
> = {
  titulo: { fontSize: 32, fontWeight: "800", lineHeight: 40 },
  subtitulo: { fontSize: 22, fontWeight: "700", lineHeight: 28 },
  cuerpo: { fontSize: 16, fontWeight: "400", lineHeight: 22 },
  pequeno: { fontSize: 13, fontWeight: "500", lineHeight: 18 },
};
