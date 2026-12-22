import type { JSX, ReactNode } from "react";
import { ScrollView, View, type StyleProp, type ViewStyle } from "react-native";

import { useTema } from "@/tema/useTema";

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
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: espaciado.l,
        paddingTop: espaciado.l,
        paddingBottom: espaciado.xxl,
      }}
    >
      <View
        style={[
          {
            width: "100%",
            maxWidth: anchoMaximo,
            alignSelf: "center",
            gap: espaciado.l,
            flexGrow: centrado ? 1 : 0,
            justifyContent: centrado ? "center" : "flex-start",
          },
          style,
        ]}
      >
        {children}
      </View>
    </ScrollView>
  );
}
