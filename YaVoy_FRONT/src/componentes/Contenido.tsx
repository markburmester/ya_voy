import { Children, isValidElement, type JSX, type ReactElement, type ReactNode } from "react";
import { ScrollView, View, type StyleProp, type ViewStyle } from "react-native";

import { Encabezado, type PropsEncabezado, tieneFila } from "@/componentes/Encabezado";
import { useTema } from "@/tema/useTema";

// Si el primer hijo es un `Encabezado` con fila (volver o pasos), esa fila se pinta fuera
// del ScrollView: así queda fija y el contenido se corta debajo de su padding, sin asomar.
export function Contenido({
  children,
  centrado = false,
  style,
}: {
  children: ReactNode;
  centrado?: boolean;
  style?: StyleProp<ViewStyle>;
}): JSX.Element {
  const { espaciado, anchoMaximo } = useTema();
  const hijos = Children.toArray(children);
  const primero = hijos[0];
  const encabezado =
    isValidElement(primero) && primero.type === Encabezado && tieneFila(primero.props as PropsEncabezado)
      ? (primero as ReactElement<PropsEncabezado>)
      : null;
  const conTitulos =
    encabezado !== null &&
    Boolean(encabezado.props.titulo || encabezado.props.subtitulo || encabezado.props.antetitulo);
  const resto = encabezado
    ? [conTitulos ? <Encabezado key="titulos" {...encabezado.props} parte="titulos" /> : null, ...hijos.slice(1)]
    : hijos;

  const ancho: ViewStyle = { width: "100%", maxWidth: anchoMaximo, alignSelf: "center" };

  return (
    <View style={{ flex: 1 }}>
      {encabezado ? (
        <View style={{ paddingHorizontal: espaciado.l, paddingTop: espaciado.l, paddingBottom: espaciado.s }}>
          <View style={ancho}>
            <Encabezado {...encabezado.props} parte="fila" />
          </View>
        </View>
      ) : null}
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: espaciado.l,
          paddingTop: encabezado ? (conTitulos ? espaciado.m : espaciado.l) - espaciado.s : espaciado.l,
          paddingBottom: espaciado.xxl,
        }}
      >
        <View
          style={[
            ancho,
            {
              gap: espaciado.l,
              flexGrow: centrado ? 1 : 0,
              justifyContent: centrado ? "center" : "flex-start",
            },
            style,
          ]}
        >
          {resto}
        </View>
      </ScrollView>
    </View>
  );
}
