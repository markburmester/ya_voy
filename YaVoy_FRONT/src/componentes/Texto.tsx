import type { JSX } from "react";
import { Text, type TextProps } from "react-native";

import type { Paleta } from "@/tema/paleta";
import type { VarianteTexto } from "@/tema/medidas";
import { useTema } from "@/tema/useTema";

export function Texto(
  props: TextProps & { variante?: VarianteTexto; color?: keyof Paleta },
): JSX.Element {
  const { variante = "cuerpo", color, style, ...resto } = props;
  const { paleta, tipografia } = useTema();
  const colorPorDefecto: keyof Paleta = variante === "etiqueta" ? "textoSuave" : "texto";
  return (
    <Text
      {...resto}
      style={[tipografia[variante], { color: paleta[color ?? colorPorDefecto] }, style]}
    />
  );
}
