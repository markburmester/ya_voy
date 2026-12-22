import { useState, type JSX } from "react";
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
  const [enfocado, setEnfocado] = useState(false);

  const pasos = [
    { delta: -1 as const, simbolo: textos.ajustes.menos, nombre: textos.ajustes.restar },
    { delta: 1 as const, simbolo: textos.ajustes.mas, nombre: textos.ajustes.sumar },
  ];

  function botonPaso({ delta, simbolo, nombre }: (typeof pasos)[number]) {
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
          width: 52,
          height: 52,
          borderRadius: radios.esquina,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: delta === 1 ? paleta.acento : paleta.superficie,
          borderWidth: delta === 1 ? 0 : 3,
          borderColor: paleta.acento,
          opacity: bloqueado ? 0.4 : pressed ? 0.75 : 1,
        })}
      >
        <Texto color="sobreAcento" variante="subtitulo" style={{ fontSize: 22 }}>
          {simbolo}
        </Texto>
      </Pressable>
    );
  }

  return (
    <View style={{ gap: espaciado.s }}>
      <Texto style={{ fontWeight: "600" }}>{etiqueta}</Texto>
      <View style={{ flexDirection: "row", alignItems: "center", gap: espaciado.s }}>
        {botonPaso(pasos[0])}
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            minHeight: 52,
            borderWidth: enfocado || error ? 2 : 1,
            borderColor: error ? paleta.error : enfocado ? paleta.enfasis : paleta.bordeFuerte,
            borderRadius: radios.esquina,
            backgroundColor: paleta.superficie,
            paddingHorizontal: espaciado.m,
          }}
        >
          <TextInput
            accessibilityLabel={etiqueta}
            value={valor}
            onChangeText={onCambio}
            keyboardType="number-pad"
            placeholderTextColor={paleta.textoSuave}
            onFocus={() => setEnfocado(true)}
            onBlur={() => setEnfocado(false)}
            style={{
              flex: 1,
              minWidth: 0,
              color: paleta.texto,
              fontSize: tipografia.subtitulo.fontSize,
              fontWeight: "700",
              textAlign: "center",
              outlineWidth: 0,
            }}
          />
          <Texto color="textoSuave" variante="pequeno">
            {textos.ajustes.unidadMinutos}
          </Texto>
        </View>
        {botonPaso(pasos[1])}
      </View>
      {error ? (
        <Texto variante="pequeno" color="error">
          {error}
        </Texto>
      ) : null}
    </View>
  );
}
