import type { JSX } from 'react';
import { Pressable, View } from 'react-native';

import { ajustarHoraDelDia, type HoraDelDia } from '@/calculo/pasoHora';
import { Texto } from '@/componentes/Texto';
import { textos } from '@/tema/textos';
import { useTema } from '@/tema/useTema';

function dosCifras(n: number): string {
  return String(n).padStart(2, '0');
}

export function SelectorHora({
  hora,
  onCambio,
}: {
  hora: HoraDelDia;
  onCambio: (hora: HoraDelDia) => void;
}): JSX.Element {
  const { paleta, espaciado, radios, sombras, tipografia } = useTema();
  const t = textos.asistente;

  function boton(columna: 'horas' | 'minutos', sentido: 1 | -1, nombre: string) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={nombre}
        onPress={() => onCambio(ajustarHoraDelDia(hora, columna, sentido))}
        style={({ pressed }) => ({
          width: 72,
          height: 44,
          borderRadius: radios.esquina,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: sentido === 1 ? paleta.acento : paleta.superficie,
          borderWidth: sentido === 1 ? 0 : 3,
          borderColor: paleta.acento,
          opacity: pressed ? 0.75 : 1,
        })}
      >
        <Texto color="sobreAcento" variante="subtitulo" style={{ fontSize: 22 }}>
          {sentido === 1 ? t.horaMas : t.horaMenos}
        </Texto>
      </Pressable>
    );
  }

  const cifras = { ...tipografia.display, fontSize: 56, lineHeight: 64 };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: espaciado.m,
        backgroundColor: paleta.superficie,
        borderRadius: radios.esquina,
        borderWidth: 2,
        borderColor: paleta.tinta,
        paddingVertical: espaciado.l,
        boxShadow: sombras.tarjeta,
      }}
    >
      <View style={{ alignItems: 'center', gap: espaciado.s }}>
        {boton('horas', 1, t.horaMasHoras)}
        <Texto style={cifras} accessibilityLabel={t.horaHoras}>
          {dosCifras(hora.horas)}
        </Texto>
        {boton('horas', -1, t.horaMenosHoras)}
      </View>
      <Texto style={[cifras, { color: paleta.textoSuave }]}>:</Texto>
      <View style={{ alignItems: 'center', gap: espaciado.s }}>
        {boton('minutos', 1, t.horaMasMinutos)}
        <Texto style={cifras} accessibilityLabel={t.horaMinutos}>
          {dosCifras(hora.minutos)}
        </Texto>
        {boton('minutos', -1, t.horaMenosMinutos)}
      </View>
    </View>
  );
}
