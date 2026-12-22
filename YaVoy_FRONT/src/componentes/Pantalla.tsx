import type { JSX, ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTema } from "@/tema/useTema";

export function Pantalla({
  children,
  style,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}): JSX.Element {
  const { paleta } = useTema();
  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: paleta.fondo }, style]}>
      {children}
    </SafeAreaView>
  );
}
