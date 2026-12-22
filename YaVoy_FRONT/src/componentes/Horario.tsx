import type { JSX } from "react";
import { View } from "react-native";

import { Pildora } from "@/componentes/Pildora";
import { Tarjeta } from "@/componentes/Tarjeta";
import { Texto } from "@/componentes/Texto";
import { useTema } from "@/tema/useTema";

export type FilaHorario = {
  clave: number;
  nombre: string;
  inicio: string;
  fin: string;
  minutos: string;
  estado?: "hecha" | "actual" | "pendiente";
  etiquetaEstado?: string;
};

export function Horario({
  filas,
  textoSalida,
  horaSalida,
}: {
  filas: FilaHorario[];
  textoSalida: string;
  horaSalida: string;
}): JSX.Element {
  const { paleta, espaciado, radios } = useTema();

  return (
    <Tarjeta tono="marcada" style={{ padding: 0, gap: 0, overflow: "hidden" }}>
      {filas.map((fila) => {
        const actual = fila.estado === "actual";
        const hecha = fila.estado === "hecha";
        return (
          <View
            key={fila.clave}
            accessibilityLabel={
              fila.etiquetaEstado
                ? `${fila.nombre}, ${fila.inicio}–${fila.fin}, ${fila.etiquetaEstado}`
                : undefined
            }
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: espaciado.m,
              paddingVertical: espaciado.m,
              paddingHorizontal: espaciado.m,
              backgroundColor: actual ? paleta.primarioSuave : "transparent",
              opacity: hecha ? 0.55 : 1,
            }}
          >
            <Texto
              variante="pequeno"
              color={actual ? "sobrePrimarioSuave" : "texto"}
              style={{ width: 48, fontWeight: "700", fontVariant: ["tabular-nums"] }}
            >
              {fila.inicio}
            </Texto>
            <View
              style={{
                width: 12,
                height: 12,
                borderRadius: radios.redondo,
                borderWidth: 2,
                borderColor: hecha || actual ? paleta.texto : paleta.fondo,
                backgroundColor: actual ? paleta.acento : hecha ? paleta.texto : "transparent",
              }}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Texto
                color={actual ? "sobrePrimarioSuave" : "texto"}
                style={{ fontWeight: "700", textDecorationLine: hecha ? "line-through" : "none" }}
              >
                {fila.nombre}
              </Texto>
            </View>
            <Pildora texto={fila.minutos} />
          </View>
        );
      })}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: espaciado.m,
          paddingVertical: espaciado.m,
          paddingHorizontal: espaciado.m,
          backgroundColor: paleta.acento,
        }}
      >
        <Texto color="sobreAcento" style={{ fontWeight: "700" }}>{textoSalida}</Texto>
        <Pildora conBorde grande texto={horaSalida} />
      </View>
    </Tarjeta>
  );
}
