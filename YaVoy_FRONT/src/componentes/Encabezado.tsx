import type { JSX } from "react";
import { Pressable, View } from "react-native";

import { Texto } from "@/componentes/Texto";
import { interpolar, textos } from "@/tema/textos";
import { fuenteMarca } from "@/tema/medidas";
import { useTema } from "@/tema/useTema";

export type PropsEncabezado = {
  titulo?: string;
  subtitulo?: string;
  colorSubtitulo?: "textoSuave" | "texto";
  subtituloNegrita?: boolean;
  antetitulo?: string;
  alVolver?: () => void;
  textoVolver?: string;
  paso?: { actual: number; total: number };
};

export function tieneFila({ alVolver, paso }: PropsEncabezado): boolean {
  return Boolean(alVolver || paso);
}

// `Contenido` parte el encabezado en dos para fijar la fila al hacer scroll:
// pinta `parte="fila"` como cabecera fija y `parte="titulos"` a continuación.
export function Encabezado({
  parte = "todo",
  ...props
}: PropsEncabezado & { parte?: "todo" | "fila" | "titulos" }): JSX.Element {
  const { espaciado } = useTema();
  const { titulo, subtitulo, colorSubtitulo = "textoSuave", subtituloNegrita = false, antetitulo } = props;
  const fila = parte !== "titulos" && tieneFila(props) ? <FilaEncabezado {...props} /> : null;
  const titulos =
    parte !== "fila" && (titulo || subtitulo || antetitulo) ? (
      <View style={{ gap: espaciado.s }}>
        {antetitulo ? <Texto variante="etiqueta" color="texto">{antetitulo}</Texto> : null}
        {titulo ? (
          <Texto variante="titulo" accessibilityRole="header">
            {titulo}
          </Texto>
        ) : null}
        {subtitulo ? (
          <Texto color={colorSubtitulo} style={subtituloNegrita ? { fontWeight: "700" } : undefined}>
            {subtitulo}
          </Texto>
        ) : null}
      </View>
    ) : null;

  return (
    <View style={{ gap: espaciado.m }}>
      {fila}
      {titulos}
    </View>
  );
}

function FilaEncabezado({
  alVolver,
  textoVolver = textos.general.atras,
  paso,
}: PropsEncabezado): JSX.Element {
  const { paleta, espaciado, radios } = useTema();

  return (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            minHeight: 48,
            paddingHorizontal: espaciado.m,
            paddingVertical: espaciado.xs,
            backgroundColor: paleta.superficie,
            borderWidth: 2,
            borderColor: paleta.tinta,
            borderRadius: radios.esquina,
          }}
        >
          {alVolver ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={textoVolver}
              onPress={alVolver}
              hitSlop={8}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: espaciado.xs,
                paddingVertical: espaciado.s,
                paddingRight: espaciado.s,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Texto style={{ fontFamily: fuenteMarca, fontWeight: "400", fontSize: 20, lineHeight: 22 }}>
                {"‹"}
              </Texto>
              <Texto style={{ fontFamily: fuenteMarca, fontWeight: "400", fontSize: 15 }}>
                {textoVolver}
              </Texto>
            </Pressable>
          ) : (
            <View />
          )}
          {paso ? <IndicadorPasos actual={paso.actual} total={paso.total} /> : null}
        </View>
  );
}

// Circulitos: los pasos hechos rellenos de tinta, el actual más grande y en ámbar,
// los que faltan vacíos. Al lado, «1 de 4».
function IndicadorPasos({ actual, total }: { actual: number; total: number }): JSX.Element {
  const { paleta, espaciado, radios } = useTema();
  const texto = interpolar(textos.general.paso, { actual, total });
  return (
    <View
      accessible
      accessibilityLabel={texto}
      style={{ flexDirection: "row", alignItems: "center", gap: espaciado.s }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {Array.from({ length: total }, (_, i) => {
          const numero = i + 1;
          const esActual = numero === actual;
          const tamano = esActual ? 16 : 11;
          return (
            <View
              key={numero}
              style={{
                width: tamano,
                height: tamano,
                borderRadius: radios.redondo,
                borderWidth: 2,
                borderColor: paleta.tinta,
                backgroundColor: esActual ? paleta.acento : numero < actual ? paleta.tinta : paleta.superficie,
              }}
            />
          );
        })}
      </View>
      <Texto style={{ fontFamily: fuenteMarca, fontWeight: "400", fontSize: 13, fontVariant: ["tabular-nums"] }}>
        {texto}
      </Texto>
    </View>
  );
}

// «‹ Volver» suelto, del ancho de su texto, para la cabecera de `Pantalla` (junto a la marca).
export function BotonVolver({
  alVolver,
  texto = textos.general.atras,
}: {
  alVolver: () => void;
  texto?: string;
}): JSX.Element {
  const { paleta, espaciado, radios } = useTema();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={texto}
      onPress={alVolver}
      hitSlop={8}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: espaciado.xs,
        minHeight: 40,
        paddingHorizontal: espaciado.m,
        backgroundColor: paleta.superficie,
        borderWidth: 2,
        borderColor: paleta.tinta,
        borderRadius: radios.esquina,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Texto style={{ fontFamily: fuenteMarca, fontWeight: "400", fontSize: 20, lineHeight: 22 }}>{"‹"}</Texto>
      <Texto style={{ fontFamily: fuenteMarca, fontWeight: "400", fontSize: 15 }}>{texto}</Texto>
    </Pressable>
  );
}
