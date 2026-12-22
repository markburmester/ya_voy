import { useState, type JSX } from "react";
import { TextInput, View } from "react-native";

import { Texto } from "@/componentes/Texto";
import { useTema } from "@/tema/useTema";

export function CampoTexto({
  etiqueta,
  valor,
  onCambio,
  placeholder,
  error,
  ayuda,
}: {
  etiqueta: string;
  valor: string;
  onCambio: (texto: string) => void;
  placeholder?: string;
  error?: string;
  ayuda?: string;
}): JSX.Element {
  const { paleta, espaciado, radios, tipografia } = useTema();
  const [enfocado, setEnfocado] = useState(false);
  const colorBorde = error ? paleta.error : enfocado ? paleta.enfasis : paleta.bordeFuerte;

  return (
    <View style={{ gap: espaciado.s }}>
      <Texto style={{ fontWeight: "600" }}>{etiqueta}</Texto>
      <TextInput
        accessibilityLabel={etiqueta}
        value={valor}
        onChangeText={onCambio}
        placeholder={placeholder}
        placeholderTextColor={paleta.textoSuave}
        onFocus={() => setEnfocado(true)}
        onBlur={() => setEnfocado(false)}
        style={{
          minHeight: 52,
          borderWidth: enfocado || error ? 2 : 1,
          borderColor: colorBorde,
          borderRadius: radios.esquina,
          paddingHorizontal: espaciado.m - (enfocado || error ? 1 : 0),
          backgroundColor: paleta.superficie,
          color: paleta.texto,
          fontSize: tipografia.cuerpo.fontSize,
          outlineWidth: 0,
        }}
      />
      {error ? (
        <Texto variante="pequeno" color="error">
          {error}
        </Texto>
      ) : ayuda ? (
        <Texto variante="pequeno" color="textoSuave">
          {ayuda}
        </Texto>
      ) : null}
    </View>
  );
}
