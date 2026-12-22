import type { JSX, ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

import { useTema } from "@/tema/useTema";

export function Tarjeta({
  children,
  tono = "normal",
  style,
}: {
  children: ReactNode;
  tono?: "normal" | "marcada" | "atenuada" | "destacada";
  style?: StyleProp<ViewStyle>;
}): JSX.Element {
  const { paleta, espaciado, radios, sombras } = useTema();
  const destacada = tono === "destacada";
  return (
    <View
      style={[
        {
          backgroundColor: destacada ? paleta.primario : paleta.superficie,
          borderRadius: radios.esquina,
          padding: destacada ? espaciado.l : espaciado.m,
          gap: espaciado.s,
          borderWidth: destacada || tono === "marcada" ? 2 : 1,
          borderColor: destacada ? paleta.tinta : tono === "marcada" ? paleta.texto : paleta.borde,
          boxShadow: destacada ? sombras.destacada : sombras.tarjeta,
          opacity: tono === "atenuada" ? 0.6 : 1,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
