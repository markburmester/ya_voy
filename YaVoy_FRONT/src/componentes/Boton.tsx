import type { JSX } from "react";
import { Pressable } from "react-native";

import type { Paleta } from "@/tema/paleta";
import { useTema } from "@/tema/useTema";
import { Texto } from "@/componentes/Texto";

export function Boton({
  titulo,
  onPress,
  variante = "primario",
  deshabilitado = false,
}: {
  titulo: string;
  onPress: () => void;
  variante?: "primario" | "secundario";
  deshabilitado?: boolean;
}): JSX.Element {
  const { paleta, espaciado, radios } = useTema();
  const colorFondo: keyof Paleta = variante === "primario" ? "primario" : "secundario";
  const colorTexto: keyof Paleta = variante === "primario" ? "sobrePrimario" : "sobreSecundario";

  return (
    <Pressable
      accessibilityRole="button"
      disabled={deshabilitado}
      onPress={() => {
        if (!deshabilitado) {
          onPress();
        }
      }}
      style={({ pressed }) => ({
        minHeight: 48,
        paddingHorizontal: espaciado.m,
        borderRadius: radios.m,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: paleta[colorFondo],
        opacity: deshabilitado ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      <Texto color={colorTexto} style={{ fontWeight: "600" }}>
        {titulo}
      </Texto>
    </Pressable>
  );
}
