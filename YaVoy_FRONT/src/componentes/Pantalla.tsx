import type { JSX, ReactNode } from "react";
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Marca } from "@/componentes/Marca";
import { useTema } from "@/tema/useTema";

const FONDO = require("../../assets/images/fondo.webp");

// Marco de todas las pantallas: fondo de rayos de la marca y, arriba, la marca en
// pequeño. El inicio la muestra en grande dentro de su contenido (`marca={false}`).
export function Pantalla({
  children,
  style,
  marca = true,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  marca?: boolean;
}): JSX.Element {
  const { paleta, espaciado } = useTema();
  return (
    <View style={{ flex: 1, backgroundColor: paleta.fondo, overflow: "hidden" }}>
      {/* Capa absoluta: así el fondo (923 × 2000) no da su altura a la pantalla y el
          scroll solo mide el contenido. Con ImageBackground la web estiraba la página. */}
      <Image
        source={FONDO}
        resizeMode="cover"
        style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]}
      />
      <SafeAreaView style={[{ flex: 1 }, style]}>
        {marca ? (
          <View style={{ paddingTop: espaciado.s }}>
            <Marca />
          </View>
        ) : null}
        {children}
      </SafeAreaView>
    </View>
  );
}
