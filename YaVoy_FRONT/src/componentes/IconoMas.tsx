import type { JSX } from "react";
import { View } from "react-native";

import { useTema } from "@/tema/useTema";

// Medidas impares a juego: así los desplazamientos son enteros y las barras no caen entre dos píxeles.
const DIAMETRO = 25;
const LARGO = 13;
const GROSOR = 3;
const BORDE = (DIAMETRO - LARGO) / 2;
const CENTRO = (DIAMETRO - GROSOR) / 2;

// El «+» se dibuja con dos barras: un carácter de texto queda descentrado por las métricas de la fuente.
export function IconoMas({ simple = false }: { simple?: boolean }): JSX.Element {
  const { paleta, radios } = useTema();
  const colorBarra = simple ? paleta.tinta : paleta.superficie;
  return (
    <View
      style={{
        width: DIAMETRO,
        height: DIAMETRO,
        borderRadius: radios.redondo,
        backgroundColor: simple ? undefined : paleta.acento,
      }}
    >
      <View
        style={{
          position: "absolute",
          left: BORDE,
          top: CENTRO,
          width: LARGO,
          height: GROSOR,
          borderRadius: GROSOR / 2,
          backgroundColor: colorBarra,
        }}
      />
      <View
        style={{
          position: "absolute",
          left: CENTRO,
          top: BORDE,
          width: GROSOR,
          height: LARGO,
          borderRadius: GROSOR / 2,
          backgroundColor: colorBarra,
        }}
      />
    </View>
  );
}
