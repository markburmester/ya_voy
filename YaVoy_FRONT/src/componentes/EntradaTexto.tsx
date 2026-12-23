import { useEffect, useId, useRef, useState, type JSX } from "react";
import {
  Platform,
  Pressable,
  Text,
  TextInput,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import { useCajaTeclado } from "@/componentes/CajaTeclado";
import { useTema } from "@/tema/useTema";

// En web de escritorio no hay teclado en pantalla y se escribe en el propio campo.
function usaCajaTeclado(): boolean {
  return Platform.OS !== "web" || window.matchMedia("(pointer: coarse)").matches;
}

export function EntradaTexto({
  etiqueta,
  valor,
  onCambio,
  onEnfocado,
  placeholder,
  numerico = false,
  estiloCaja,
  estiloTexto,
}: {
  etiqueta: string;
  valor: string;
  onCambio: (texto: string) => void;
  onEnfocado: (enfocado: boolean) => void;
  placeholder?: string;
  numerico?: boolean;
  estiloCaja: StyleProp<ViewStyle>;
  estiloTexto: StyleProp<TextStyle>;
}): JSX.Element {
  const { paleta } = useTema();
  const id = useId();
  const { idActivo, abrir, cerrar } = useCajaTeclado();
  const [conCaja] = useState(usaCajaTeclado);
  const activo = idActivo === id;

  // La caja vive fuera de la pantalla: por la ref llama siempre al último `onCambio`.
  const cambioActual = useRef(onCambio);
  const enfoqueActual = useRef(onEnfocado);
  useEffect(() => {
    cambioActual.current = onCambio;
    enfoqueActual.current = onEnfocado;
  });

  useEffect(() => {
    if (conCaja) enfoqueActual.current(activo);
  }, [conCaja, activo]);

  useEffect(() => () => cerrar(id), [cerrar, id]);

  if (!conCaja) {
    return (
      <TextInput
        accessibilityLabel={etiqueta}
        value={valor}
        onChangeText={onCambio}
        placeholder={placeholder}
        placeholderTextColor={paleta.textoSuave}
        keyboardType={numerico ? "number-pad" : "default"}
        onFocus={() => onEnfocado(true)}
        onBlur={() => onEnfocado(false)}
        style={[estiloCaja as StyleProp<TextStyle>, estiloTexto, { outlineWidth: 0 }]}
      />
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityValue={{ text: valor }}
      onPress={() =>
        abrir({
          id,
          etiqueta,
          valor,
          onCambio: (texto) => cambioActual.current(texto),
          placeholder,
          numerico,
        })
      }
      style={[estiloCaja, { justifyContent: "center" }]}
    >
      <Text numberOfLines={1} style={[estiloTexto, valor ? null : { color: paleta.textoSuave }]}>
        {valor || placeholder || " "}
      </Text>
    </Pressable>
  );
}
