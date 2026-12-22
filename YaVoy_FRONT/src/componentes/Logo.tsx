import type { JSX } from "react";
import { View } from "react-native";

import { useTema } from "@/tema/useTema";

export function Logo({ tamano = 88 }: { tamano?: number }): JSX.Element {
  const { paleta, sombras } = useTema();
  const esfera = tamano * 0.5;
  const grosor = Math.max(3, Math.round(tamano * 0.05));
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: tamano,
        height: tamano,
        borderRadius: tamano * 0.3,
        backgroundColor: paleta.primario,
        alignItems: "center",
        justifyContent: "center",
        boxShadow: sombras.destacada,
        transform: [{ rotate: "-6deg" }],
      }}
    >
      <View
        style={{
          width: esfera,
          height: esfera,
          borderRadius: esfera,
          borderWidth: grosor,
          borderColor: paleta.sobrePrimario,
        }}
      >
        <View
          style={{
            position: "absolute",
            left: esfera / 2 - grosor - grosor / 2,
            top: esfera * 0.14,
            width: grosor,
            height: esfera / 2 - esfera * 0.14 - grosor / 2,
            borderRadius: grosor,
            backgroundColor: paleta.sobrePrimario,
          }}
        />
        <View
          style={{
            position: "absolute",
            left: esfera / 2 - grosor - grosor / 2,
            top: esfera / 2 - grosor - grosor / 2,
            width: esfera * 0.3,
            height: grosor,
            borderRadius: grosor,
            backgroundColor: paleta.acento,
          }}
        />
      </View>
    </View>
  );
}
