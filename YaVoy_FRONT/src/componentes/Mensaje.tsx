import type { JSX } from "react";
import { View } from "react-native";

import { Texto } from "@/componentes/Texto";
import type { Paleta } from "@/tema/paleta";
import { useTema } from "@/tema/useTema";

const TONOS: Record<"error" | "atencion" | "info", { fondo: keyof Paleta; texto: keyof Paleta }> = {
  error: { fondo: "errorSuave", texto: "error" },
  atencion: { fondo: "acentoSuave", texto: "sobreAcentoSuave" },
  info: { fondo: "secundarioSuave", texto: "sobreSecundarioSuave" },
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
