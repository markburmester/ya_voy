import type { JSX, ReactNode } from "react";
import { Pressable, View } from "react-native";

import { Texto } from "@/componentes/Texto";
import { useTema } from "@/tema/useTema";

export function Opcion({
  titulo,
  detalle,
  marcada,
  onPress,
  rol = "radio",
  deshabilitada = false,
  derecha,
  etiquetaAccesible,
  compacta = false,
}: {
  titulo: string;
  detalle?: string;
  marcada: boolean;
  onPress: () => void;
  rol?: "radio" | "button";
  deshabilitada?: boolean;
  derecha?: ReactNode;
  etiquetaAccesible?: string;
  compacta?: boolean;
}): JSX.Element {
  const { paleta, espaciado, radios, sombras } = useTema();

  return (
    <Pressable
      accessibilityRole={rol}
      accessibilityLabel={etiquetaAccesible}
      accessibilityState={rol === "radio" ? { checked: marcada, disabled: deshabilitada } : { selected: marcada, disabled: deshabilitada }}
      disabled={deshabilitada}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: compacta ? 1 : undefined,
        minHeight: compacta ? 52 : 64,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: compacta ? "center" : "flex-start",
        gap: espaciado.m,
        paddingVertical: espaciado.m - 2,
        paddingHorizontal: espaciado.m - 1,
        borderRadius: radios.l,
        borderWidth: 2,
        borderColor: marcada ? paleta.primario : paleta.borde,
        backgroundColor: marcada ? paleta.primarioSuave : paleta.superficie,
        boxShadow: marcada ? undefined : sombras.tarjeta,
        opacity: deshabilitada ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      {rol === "radio" && !compacta ? (
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: radios.redondo,
            borderWidth: 2,
            borderColor: marcada ? paleta.primario : paleta.bordeFuerte,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {marcada ? (
            <View style={{ width: 10, height: 10, borderRadius: radios.redondo, backgroundColor: paleta.primario }} />
          ) : null}
        </View>
      ) : null}
      <View style={{ flex: compacta ? undefined : 1, gap: 2 }}>
        <Texto
          color={marcada ? "sobrePrimarioSuave" : "texto"}
          style={{ fontWeight: "700", textAlign: compacta ? "center" : "left" }}
        >
          {titulo}
        </Texto>
        {detalle ? (
          <Texto variante="pequeno" color="textoSuave">
            {detalle}
          </Texto>
        ) : null}
      </View>
      {derecha}
    </Pressable>
  );
}
