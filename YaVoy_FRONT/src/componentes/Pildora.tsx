import type { JSX } from "react";
import { View } from "react-native";

import { Texto } from "@/componentes/Texto";
import { useTema } from "@/tema/useTema";

export function Pildora({
  texto,
  conBorde = false,
  grande = false,
}: {
  texto: string;
  conBorde?: boolean;
  grande?: boolean;
}): JSX.Element {
  const { paleta, espaciado, radios } = useTema();
  return (
    <View
      style={{
        paddingHorizontal: espaciado.s + 2 - (conBorde ? 2 : 0),
        paddingVertical: conBorde ? 1 : 3,
        borderWidth: conBorde ? 2 : 0,
        borderColor: paleta.tinta,
        borderRadius: radios.redondo,
        backgroundColor: paleta.fondo,
      }}
    >
      <Texto
        variante={grande ? "subtitulo" : "pequeno"}
        color="texto"
        style={{ fontWeight: grande ? "400" : "700", fontVariant: ["tabular-nums"] }}
      >
        {texto}
      </Texto>
    </View>
  );
}
