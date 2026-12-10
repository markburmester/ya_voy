import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { useBorrador } from '@/asistente/BorradorContexto';
import {
  horaInicial,
  LONGITUD_MAX_NOMBRE,
  validarPasoHora,
  type HoraDelDia,
} from '@/calculo/pasoHora';
import { Boton } from '@/componentes/Boton';
import { Pantalla } from '@/componentes/Pantalla';
import { SelectorHora } from '@/componentes/SelectorHora';
import { Texto } from '@/componentes/Texto';
import { interpolar, textos } from '@/tema/textos';
import { useTema } from '@/tema/useTema';

function horaDelBorrador(horaPlan: number | null, ahora: number): HoraDelDia | null {
  if (horaPlan !== null && horaPlan > ahora) {
    const fecha = new Date(horaPlan);
    return { horas: fecha.getHours(), minutos: fecha.getMinutes() };
  }
  return horaInicial(ahora);
}

export default function PasoHora() {
  const { espaciado, paleta, radios, tipografia } = useTema();
  const router = useRouter();
  const { borrador, despachar } = useBorrador();
  const t = textos.asistente;

  const [ahora, setAhora] = useState(() => Date.now());
  const [hora, setHora] = useState<HoraDelDia | null>(() =>
    horaDelBorrador(borrador.horaPlan, Date.now()),
  );
  const [nombre, setNombre] = useState(() =>
    borrador.horaPlan !== null && borrador.horaPlan > Date.now() ? (borrador.nombre ?? '') : '',
  );

  const resultado = hora ? validarPasoHora({ ...hora, nombre }, ahora) : null;

  function cambiarHora(nueva: HoraDelDia) {
    setAhora(Date.now());
    setHora(nueva);
  }

  function siguiente() {
    if (!hora) {
      return;
    }
    const instante = Date.now();
    setAhora(instante);
    const validado = validarPasoHora({ ...hora, nombre }, instante);
    if (!validado.ok) {
      return;
    }
    despachar({ tipo: 'fijarHoraYNombre', horaPlan: validado.horaPlan, nombre: validado.nombre });
    router.push('/plan/destino' as never);
  }

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  const errorHora = resultado && !resultado.ok ? resultado.errorHora : undefined;
  const errorNombre = resultado && !resultado.ok ? resultado.errorNombre : undefined;

  return (
    <Pantalla>
      <ScrollView
        contentContainerStyle={{ padding: espaciado.l, gap: espaciado.l }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ alignItems: 'flex-start' }}>
          <Boton variante="secundario" titulo={textos.general.atras} onPress={volver} />
        </View>
        <Texto variante="titulo">{t.horaTitulo}</Texto>

        {hora === null ? (
          <Texto variante="subtitulo">{t.horaSinHoras}</Texto>
        ) : (
          <>
            <View style={{ gap: espaciado.s }}>
              <Texto variante="subtitulo">{t.horaPregunta}</Texto>
              <SelectorHora hora={hora} onCambio={cambiarHora} />
              {errorHora ? (
                <Texto variante="pequeno" color="error" style={{ textAlign: 'center' }}>
                  {t.horaErrorPasada}
                </Texto>
              ) : null}
            </View>

            <View style={{ gap: espaciado.xs }}>
              <Texto variante="subtitulo">{t.horaNombre}</Texto>
              <TextInput
                accessibilityLabel={t.horaNombre}
                value={nombre}
                onChangeText={setNombre}
                placeholder={t.horaNombreEjemplo}
                placeholderTextColor={paleta.textoSuave}
                style={{
                  minHeight: 48,
                  borderWidth: 1,
                  borderColor: paleta.borde,
                  borderRadius: radios.s,
                  paddingHorizontal: espaciado.m,
                  backgroundColor: paleta.superficie,
                  color: paleta.texto,
                  fontSize: tipografia.cuerpo.fontSize,
                }}
              />
              {errorNombre ? (
                <Texto variante="pequeno" color="error">
                  {interpolar(t.horaErrorNombreLargo, {
                    maximo: LONGITUD_MAX_NOMBRE,
                    n: nombre.trim().length,
                  })}
                </Texto>
              ) : null}
            </View>

            <Boton
              titulo={textos.general.siguiente}
              deshabilitado={!resultado?.ok}
              onPress={siguiente}
            />
          </>
        )}
      </ScrollView>
    </Pantalla>
  );
}
