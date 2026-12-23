import { useState, type JSX } from "react";
import { View } from "react-native";

import { EntradaTexto } from "@/componentes/EntradaTexto";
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
  const { paleta, espaciado, radios, sombras, tipografia } = useTema();
  const [enfocado, setEnfocado] = useState(false);
  const colorBorde = error ? paleta.error : enfocado ? paleta.enfasis : paleta.tinta;

  return (
    <View style={{ gap: espaciado.s }}>
      <Texto style={{ fontWeight: "800" }}>{etiqueta}</Texto>
      <EntradaTexto
        etiqueta={etiqueta}
        valor={valor}
        onCambio={onCambio}
        onEnfocado={setEnfocado}
        placeholder={placeholder}
        estiloCaja={{
          minHeight: 52,
          borderWidth: 2,
          borderColor: colorBorde,
          borderRadius: radios.esquina,
          paddingHorizontal: espaciado.m - 1,
          backgroundColor: paleta.superficie,
          boxShadow: sombras.tarjeta,
        }}
        estiloTexto={{ color: paleta.texto, fontSize: tipografia.cuerpo.fontSize }}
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
