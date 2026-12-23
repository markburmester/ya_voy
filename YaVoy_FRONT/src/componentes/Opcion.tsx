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
  atenuada = false,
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
  /** Otra opción del grupo está marcada: esta se ve más apagada, pero sigue pulsable. */
  atenuada?: boolean;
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
        borderRadius: radios.esquina,
        borderWidth: 2,
        borderColor: marcada ? (compacta ? paleta.acento : paleta.texto) : paleta.fondo,
        backgroundColor: marcada && compacta ? paleta.acento : paleta.superficie,
        boxShadow: marcada ? undefined : sombras.tarjeta,
        opacity: deshabilitada || atenuada ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      {rol === "radio" && !compacta ? (
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: radios.redondo,
            borderWidth: 2,
            borderColor: marcada ? paleta.acento : paleta.fondo,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {marcada ? (
            <View style={{ width: 10, height: 10, borderRadius: radios.redondo, backgroundColor: paleta.acento }} />
          ) : null}
        </View>
      ) : null}
      <View style={{ flex: compacta ? undefined : 1, gap: 2 }}>
        <Texto
          color="texto"
          style={{ fontWeight: "700", textAlign: compacta ? "center" : "left" }}
        >
          {titulo}
        </Texto>
        {detalle ? (
          <Texto variante="pequeno" color="texto" style={{ fontWeight: "400" }}>
            {detalle}
          </Texto>
        ) : null}
      </View>
      {derecha}
    </Pressable>
  );
}
