import type { JSX } from "react";
import { View } from "react-native";

import { useTema } from "@/tema/useTema";

// Medidas pares a juego: así los desplazamientos son enteros y los trazos no caen entre dos píxeles.
const ANCHO = 14;
const ALTO = 14;
const GROSOR = 2;
const PUNTA = 8;

// Dibujada con vistas: las flechas de texto quedan descentradas por las métricas de la fuente.
export function IconoFlecha({ sentido }: { sentido: "arriba" | "abajo" }): JSX.Element {
  const { paleta } = useTema();
  return (
    <View
      style={{
        width: ANCHO,
        height: ALTO,
        transform: [{ rotate: sentido === "arriba" ? "0deg" : "180deg" }],
      }}
    >
      <View
        style={{
          position: "absolute",
          left: (ANCHO - PUNTA) / 2,
          top: 2,
          width: PUNTA,
          height: PUNTA,
          borderTopWidth: GROSOR,
          borderLeftWidth: GROSOR,
          borderColor: paleta.tinta,
          transform: [{ rotate: "45deg" }],
        }}
      />
      <View
        style={{
          position: "absolute",
          left: (ANCHO - GROSOR) / 2,
          top: 3,
          bottom: 0,
          width: GROSOR,
          backgroundColor: paleta.tinta,
        }}
      />
    </View>
  );
}
