import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useBorrador } from '@/asistente/BorradorContexto';
import {
  horaInicial,
  LONGITUD_MAX_NOMBRE,
  validarPasoHora,
  type HoraDelDia,
} from '@/calculo/pasoHora';
import { Boton } from '@/componentes/Boton';
import { CampoTexto } from '@/componentes/CampoTexto';
import { Contenido } from '@/componentes/Contenido';
import { Encabezado } from '@/componentes/Encabezado';
import { Mensaje } from '@/componentes/Mensaje';
import { Pantalla } from '@/componentes/Pantalla';
import { SelectorHora } from '@/componentes/SelectorHora';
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
  const { espaciado } = useTema();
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
    router.push('/plan/destino');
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
      <Contenido>
        <Encabezado
          alVolver={volver}
          paso={{ actual: 1, total: 4 }}
          antetitulo={"\u00A0"}
          titulo={hora === null ? undefined : t.horaPregunta}
        />

        {hora === null ? (
          <Mensaje tono="atencion" texto={t.horaSinHoras} />
        ) : (
          <>
            <View style={{ gap: espaciado.s }}>
              <SelectorHora hora={hora} onCambio={cambiarHora} />
              {errorHora ? <Mensaje texto={t.horaErrorPasada} /> : null}
            </View>

            <CampoTexto
              etiqueta={t.horaNombre}
              valor={nombre}
              onCambio={setNombre}
              placeholder={t.horaNombreEjemplo}
              error={
                errorNombre
                  ? interpolar(t.horaErrorNombreLargo, {
                      maximo: LONGITUD_MAX_NOMBRE,
                      n: nombre.trim().length,
                    })
                  : undefined
              }
            />

            <Boton
              titulo={textos.general.siguiente}
              alto
              deshabilitado={!resultado?.ok}
              onPress={siguiente}
            />
          </>
        )}
      </Contenido>
    </Pantalla>
  );
}
