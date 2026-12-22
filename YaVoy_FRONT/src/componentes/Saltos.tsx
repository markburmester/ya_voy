import type { JSX } from "react";
import { View } from "react-native";

import { Boton } from "@/componentes/Boton";
import { useTema } from "@/tema/useTema";

export function Saltos({
  saltos,
  alPulsar,
  bloqueado,
  masMenos = false,
}: {
  saltos: readonly number[];
  alPulsar: (salto: number) => void;
  bloqueado?: (salto: number) => boolean;
  /** Positivos como «+» y negativos como «−» del selector de hora (variantes `mas` y `menos`). */
  masMenos?: boolean;
}): JSX.Element {
  const { espaciado } = useTema();
  return (
    <View style={{ flexDirection: "row", gap: espaciado.s }}>
      {saltos.map((salto) => (
        <View key={salto} style={{ flex: 1 }}>
          <Boton
            compacto
            variante={masMenos ? (salto > 0 ? "mas" : "menos") : "contorno"}
            titulo={salto > 0 ? `+${salto}` : `−${Math.abs(salto)}`}
            deshabilitado={bloqueado?.(salto) ?? false}
            onPress={() => alPulsar(salto)}
          />
        </View>
      ))}
    </View>
  );
}
