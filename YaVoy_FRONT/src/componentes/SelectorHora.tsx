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
  const { paleta, espaciado, radios } = useTema();
  const t = textos.asistente;

  function boton(columna: 'horas' | 'minutos', sentido: 1 | -1, nombre: string) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={nombre}
        onPress={() => onCambio(ajustarHoraDelDia(hora, columna, sentido))}
        style={({ pressed }) => ({
          width: 64,
          height: 48,
          borderRadius: radios.m,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: paleta.secundario,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <Texto color="sobreSecundario" variante="subtitulo">
          {sentido === 1 ? t.horaMas : t.horaMenos}
        </Texto>
      </Pressable>
    );
  }

  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: espaciado.m }}
    >
      <View style={{ alignItems: 'center', gap: espaciado.s }}>
        {boton('horas', 1, t.horaMasHoras)}
        <Texto variante="titulo" accessibilityLabel={t.horaHoras}>
          {dosCifras(hora.horas)}
        </Texto>
        {boton('horas', -1, t.horaMenosHoras)}
      </View>
      <Texto variante="titulo">:</Texto>
      <View style={{ alignItems: 'center', gap: espaciado.s }}>
        {boton('minutos', 1, t.horaMasMinutos)}
        <Texto variante="titulo" accessibilityLabel={t.horaMinutos}>
          {dosCifras(hora.minutos)}
        </Texto>
        {boton('minutos', -1, t.horaMenosMinutos)}
      </View>
    </View>
  );
}
