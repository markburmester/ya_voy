import type { JSX } from "react";
import { Pressable } from "react-native";

import type { Paleta } from "@/tema/paleta";
import { useTema } from "@/tema/useTema";
import { Texto } from "@/componentes/Texto";

export type VarianteBoton = "primario" | "secundario" | "contorno" | "texto" | "peligro";

const COLORES: Record<
  VarianteBoton,
  { fondo: keyof Paleta | null; texto: keyof Paleta; borde: keyof Paleta | null }
> = {
  primario: { fondo: "primario", texto: "sobrePrimario", borde: null },
  secundario: { fondo: "primarioSuave", texto: "sobrePrimarioSuave", borde: null },
  contorno: { fondo: "superficie", texto: "texto", borde: "bordeFuerte" },
  texto: { fondo: null, texto: "primario", borde: null },
  peligro: { fondo: "errorSuave", texto: "error", borde: null },
};

export function Boton({
  titulo,
  onPress,
  variante = "primario",
  deshabilitado = false,
  compacto = false,
  etiquetaAccesible,
}: {
  titulo: string;
  onPress: () => void;
  variante?: VarianteBoton;
  deshabilitado?: boolean;
  compacto?: boolean;
  etiquetaAccesible?: string;
}): JSX.Element {
  const { paleta, espaciado, radios, sombras } = useTema();
  const colores = COLORES[variante];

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
        minHeight: compacto ? 40 : 52,
        paddingHorizontal: variante === "texto" ? espaciado.s : compacto ? espaciado.m : espaciado.l,
        borderRadius: compacto ? radios.s : radios.m,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colores.fondo ? paleta[colores.fondo] : "transparent",
        borderWidth: colores.borde ? 1 : 0,
        borderColor: colores.borde ? paleta[colores.borde] : "transparent",
        boxShadow: variante === "primario" && !deshabilitado && !compacto ? sombras.destacada : undefined,
        opacity: deshabilitado ? 0.45 : pressed ? 0.8 : 1,
        transform: [{ scale: pressed && !deshabilitado ? 0.98 : 1 }],
      })}
    >
      <Texto
        color={colores.texto}
        variante={compacto ? "pequeno" : "cuerpo"}
        style={{ fontWeight: "700", textAlign: "center" }}
      >
        {titulo}
      </Texto>
    </Pressable>
  );
}
