import type { JSX } from "react";
import { Pressable, TextInput, View } from "react-native";

import { ajustarMinutos, type ErrorMinutos, type Rango } from "@/calculo/ajustes";
import { Texto } from "@/componentes/Texto";
import { interpolar, textos } from "@/tema/textos";
import { useTema } from "@/tema/useTema";

export function textoErrorMinutos(error: ErrorMinutos, rango: Rango): string {
  switch (error) {
    case "vacio":
      return textos.ajustes.errorVacio;
    case "noEntero":
      return textos.ajustes.errorNoEntero;
    case "fueraDeRango":
      return interpolar(textos.ajustes.errorFueraDeRango, {
        minimo: rango.minimo,
        maximo: rango.maximo,
      });
  }
}

export function CampoMinutos({
  etiqueta,
  valor,
  onCambio,
  rango,
  error,
}: {
  etiqueta: string;
  valor: string;
  onCambio: (texto: string) => void;
  rango: Rango;
  error?: string;
}): JSX.Element {
  const { paleta, espaciado, radios, tipografia } = useTema();

  const pasos = [
    { delta: -1 as const, simbolo: textos.ajustes.menos, nombre: textos.ajustes.restar },
    { delta: 1 as const, simbolo: textos.ajustes.mas, nombre: textos.ajustes.sumar },
  ];

  return (
    <View style={{ gap: espaciado.xs }}>
      <Texto variante="subtitulo">{etiqueta}</Texto>
      <View style={{ flexDirection: "row", alignItems: "center", gap: espaciado.s }}>
        {pasos.map(({ delta, simbolo, nombre }) => {
          const siguiente = ajustarMinutos(valor, delta, rango);
          const bloqueado = siguiente === valor;
          return (
            <Pressable
              key={delta}
              accessibilityRole="button"
              accessibilityLabel={nombre}
              accessibilityState={{ disabled: bloqueado }}
              disabled={bloqueado}
              onPress={() => onCambio(siguiente)}
              style={({ pressed }) => ({
                width: 48,
                height: 48,
                borderRadius: radios.m,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: paleta.secundario,
                opacity: bloqueado ? 0.5 : pressed ? 0.85 : 1,
              })}
            >
              <Texto color="sobreSecundario" variante="subtitulo">
                {simbolo}
              </Texto>
            </Pressable>
          );
        })}
        <TextInput
          accessibilityLabel={etiqueta}
          value={valor}
          onChangeText={onCambio}
          keyboardType="number-pad"
          placeholderTextColor={paleta.textoSuave}
          style={{
            flex: 1,
            minHeight: 48,
            borderWidth: 1,
            borderColor: paleta.borde,
            borderRadius: radios.s,
            paddingHorizontal: espaciado.m,
            backgroundColor: paleta.superficie,
            color: paleta.texto,
            fontSize: tipografia.subtitulo.fontSize,
            textAlign: "center",
          }}
        />
      </View>
      {error ? (
        <Texto variante="pequeno" color="error">
          {error}
        </Texto>
      ) : null}
    </View>
  );
}
