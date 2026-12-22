import type { JSX } from "react";
import { View } from "react-native";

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
    <Tarjeta style={{ padding: 0, gap: 0, overflow: "hidden" }}>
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
              borderBottomWidth: 1,
              borderBottomColor: paleta.borde,
              backgroundColor: actual ? paleta.primarioSuave : "transparent",
              opacity: hecha ? 0.55 : 1,
            }}
          >
            <Texto
              variante="pequeno"
              color={actual ? "sobrePrimarioSuave" : "textoSuave"}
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
                borderColor: hecha || actual ? paleta.texto : paleta.bordeFuerte,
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
              <Texto variante="pequeno" color="textoSuave" style={{ fontVariant: ["tabular-nums"] }}>
                {fila.etiquetaEstado
                  ? `${fila.inicio}–${fila.fin} · ${fila.etiquetaEstado}`
                  : `${fila.inicio}–${fila.fin}`}
              </Texto>
            </View>
            <Texto
              color={actual ? "sobrePrimarioSuave" : "texto"}
              style={{ fontWeight: "700", fontVariant: ["tabular-nums"] }}
            >
              {fila.minutos}
            </Texto>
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
          backgroundColor: paleta.superficieAlterna,
        }}
      >
        <Texto style={{ fontWeight: "700" }}>{textoSalida}</Texto>
        <Texto variante="subtitulo" color="enfasis" style={{ fontVariant: ["tabular-nums"] }}>
          {horaSalida}
        </Texto>
      </View>
    </Tarjeta>
  );
}
