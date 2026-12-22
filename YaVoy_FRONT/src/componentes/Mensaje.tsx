import type { JSX } from "react";
import { View } from "react-native";

import { Texto } from "@/componentes/Texto";
import type { Paleta } from "@/tema/paleta";
import { useTema } from "@/tema/useTema";

const TONOS: Record<
  "error" | "atencion" | "info",
  { fondo: keyof Paleta; texto: keyof Paleta; borde?: keyof Paleta }
> = {
  error: { fondo: "superficie", texto: "rojoMarca", borde: "rojoMarca" },
  atencion: { fondo: "superficie", texto: "naranja", borde: "naranja" },
  info: { fondo: "superficie", texto: "texto", borde: "superficie" },
};

export function Mensaje({
  texto,
  tono = "error",
}: {
  texto: string;
  tono?: "error" | "atencion" | "info";
}): JSX.Element {
  const { paleta, espaciado, radios } = useTema();
  const colores = TONOS[tono];
  return (
    <View
      accessibilityRole={tono === "error" ? "alert" : undefined}
      style={{
        backgroundColor: paleta[colores.fondo],
        borderRadius: radios.esquina,
        borderWidth: colores.borde ? 2 : 0,
        borderColor: colores.borde ? paleta[colores.borde] : "transparent",
        paddingVertical: espaciado.s + espaciado.xs,
        paddingHorizontal: espaciado.m,
      }}
    >
      <Texto color={colores.texto} style={{ fontWeight: "600" }}>
        {texto}
      </Texto>
    </View>
  );
}
