import type { JSX } from "react";
import { Image, View } from "react-native";

import { textos } from "@/tema/textos";

const PERSONAJE = require("../../assets/images/personaje.webp");
const LETRAS = require("../../assets/images/letras.png");

// Proporción de las letras «Ya voy!» (945 × 750).
const PROPORCION_LETRAS = 945 / 750;

const TAMANOS = {
  grande: { personaje: 150, letras: 120 },
  pequena: { personaje: 48, letras: 38 },
} as const;

// Personaje y letras de la marca. El personaje ocupa algo más de la mitad del ancho
// de su imagen cuadrada, así que se recorta el aire de los lados con márgenes negativos.
export function Marca({ tamano = "pequena" }: { tamano?: "grande" | "pequena" }): JSX.Element {
  const medidas = TAMANOS[tamano];
  const recorte = -medidas.personaje * 0.22;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={textos.app.nombre}
      style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}
    >
      <Image
        source={PERSONAJE}
        style={{
          width: medidas.personaje,
          height: medidas.personaje,
          marginLeft: recorte,
          marginRight: recorte,
        }}
      />
      <Image
        source={LETRAS}
        style={{ width: medidas.letras * PROPORCION_LETRAS, height: medidas.letras }}
      />
    </View>
  );
}
