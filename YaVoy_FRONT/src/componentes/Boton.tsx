import type { JSX, ReactNode } from "react";
import { Pressable, View } from "react-native";

import type { Paleta } from "@/tema/paleta";
import { useTema } from "@/tema/useTema";
import { Texto } from "@/componentes/Texto";
import { fuenteMarca } from "@/tema/medidas";

export type VarianteBoton = "primario" | "secundario" | "contorno" | "rojo" | "rojoBorde" | "mas" | "menos" | "texto" | "peligro";

const COLORES: Record<
  VarianteBoton,
  { fondo: keyof Paleta | null; texto: keyof Paleta; borde: keyof Paleta | null }
> = {
  primario: { fondo: "primario", texto: "sobrePrimario", borde: "tinta" },
  secundario: { fondo: "superficie", texto: "texto", borde: "tinta" },
  contorno: { fondo: "superficie", texto: "texto", borde: "tinta" },
  rojo: { fondo: "rojoMarca", texto: "superficie", borde: null },
  rojoBorde: { fondo: "rojoMarca", texto: "superficie", borde: "tinta" },
  mas: { fondo: "acento", texto: "sobreAcento", borde: null },
  menos: { fondo: "superficie", texto: "sobreAcento", borde: "acento" },
  texto: { fondo: null, texto: "texto", borde: null },
  peligro: { fondo: "superficie", texto: "rojoMarca", borde: "rojoMarca" },
};

export function Boton({
  titulo,
  onPress,
  variante = "primario",
  deshabilitado = false,
  compacto = false,
  grande = false,
  alto = false,
  icono,
  etiquetaAccesible,
}: {
  titulo: string;
  onPress: () => void;
  variante?: VarianteBoton;
  deshabilitado?: boolean;
  compacto?: boolean;
  /** Botón principal de una pantalla de entrada: más alto y con letra más grande. */
  grande?: boolean;
  alto?: boolean;
  icono?: ReactNode;
  etiquetaAccesible?: string;
}): JSX.Element {
  const { paleta, espaciado, radios, sombras } = useTema();
  const colores = COLORES[variante];

  const etiqueta = (
    <Texto
      color={colores.texto}
      variante={compacto ? "pequeno" : "cuerpo"}
      style={{
        fontFamily: fuenteMarca,
        fontWeight: "400",
        textAlign: "center",
        textDecorationLine: variante === "texto" ? "underline" : "none",
        ...(grande ? { fontSize: 22, lineHeight: 28 } : null),
      }}
    >
      {titulo}
    </Texto>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiquetaAccesible}
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={() => {
        if (!deshabilitado) {
          onPress();
        }
      }}
      style={({ pressed }) => ({
        minHeight: grande ? 68 : alto ? 60 : compacto ? 40 : 52,
        paddingHorizontal: variante === "texto" ? espaciado.s : compacto ? espaciado.m : espaciado.l,
        borderRadius: radios.esquina,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colores.fondo ? paleta[colores.fondo] : "transparent",
        borderWidth: colores.borde ? (variante === "menos" ? 3 : 2) : 0,
        borderColor: colores.borde ? paleta[colores.borde] : "transparent",
        boxShadow:
          variante === "secundario" && !compacto && !deshabilitado && !pressed
            ? sombras.destacada
            : undefined,
        opacity: deshabilitado ? 0.45 : pressed ? 0.8 : 1,
        transform: [
          { translateX: pressed && variante === "secundario" && !compacto && !deshabilitado ? 2 : 0 },
          { translateY: pressed && variante === "secundario" && !compacto && !deshabilitado ? 3 : 0 },
          { scale: pressed && variante === "primario" && !deshabilitado ? 0.98 : 1 },
        ],
      })}
    >
      {icono ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: espaciado.s }}>
          {icono}
          {etiqueta}
        </View>
      ) : (
        etiqueta
      )}
    </Pressable>
  );
}
