import type { JSX } from "react";
import { Pressable, View } from "react-native";

import { Texto } from "@/componentes/Texto";
import { interpolar, textos } from "@/tema/textos";
import { useTema } from "@/tema/useTema";

export function Encabezado({
  titulo,
  subtitulo,
  antetitulo,
  alVolver,
  textoVolver = textos.general.atras,
  paso,
}: {
  titulo?: string;
  subtitulo?: string;
  antetitulo?: string;
  alVolver?: () => void;
  textoVolver?: string;
  paso?: { actual: number; total: number };
}): JSX.Element {
  const { paleta, espaciado, radios } = useTema();

  return (
    <View style={{ gap: espaciado.m }}>
      {alVolver || paso ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 40 }}>
          {alVolver ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={textoVolver}
              onPress={alVolver}
              hitSlop={8}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: espaciado.xs,
                paddingVertical: espaciado.s,
                paddingRight: espaciado.s,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Texto color="primario" style={{ fontSize: 22, lineHeight: 22, fontWeight: "700" }}>
                {"‹"}
              </Texto>
              <Texto color="primario" style={{ fontWeight: "700" }}>
                {textoVolver}
              </Texto>
            </Pressable>
          ) : (
            <View />
          )}
          {paso ? (
            <Texto variante="etiqueta">
              {interpolar(textos.general.paso, { actual: paso.actual, total: paso.total })}
            </Texto>
          ) : null}
        </View>
      ) : null}

      {paso ? (
        <View style={{ flexDirection: "row", gap: espaciado.xs }}>
          {Array.from({ length: paso.total }, (_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 4,
                borderRadius: radios.redondo,
                backgroundColor: i < paso.actual ? paleta.primario : paleta.borde,
              }}
            />
          ))}
        </View>
      ) : null}

      {titulo || subtitulo || antetitulo ? (
        <View style={{ gap: espaciado.s }}>
          {antetitulo ? <Texto variante="etiqueta" color="primario">{antetitulo}</Texto> : null}
          {titulo ? (
            <Texto variante="titulo" accessibilityRole="header">
              {titulo}
            </Texto>
          ) : null}
          {subtitulo ? <Texto color="textoSuave">{subtitulo}</Texto> : null}
        </View>
      ) : null}
    </View>
  );
}
