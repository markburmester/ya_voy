import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';

import { cancelarPlanActivo } from '@/avisos/cancelarPlan';
import { programadorExpo } from '@/avisos/expo';
import { esDestinoEnCasa } from '@/calculo/pasoDestino';
import { armarPlanActivo, formatearCuentaAtras } from '@/calculo/planActivo';
import { Boton } from '@/componentes/Boton';
import { Contenido } from '@/componentes/Contenido';
import { Encabezado } from '@/componentes/Encabezado';
import { Horario } from '@/componentes/Horario';
import { Mensaje } from '@/componentes/Mensaje';
import { Tarjeta } from '@/componentes/Tarjeta';
import { Pantalla } from '@/componentes/Pantalla';
import { Texto } from '@/componentes/Texto';
import { abrirBase } from '@/datos/abrirBase';
import { crearRepositorio } from '@/datos/repositorio';
import type { Plan } from '@/datos/tipos';
import { interpolar, textos } from '@/tema/textos';
import { useTema } from '@/tema/useTema';

type Carga =
  | { estado: 'cargando' }
  | { estado: 'errorCarga' }
  | { estado: 'sinPlan' }
  | { estado: 'listo'; plan: Plan; destinoNombre: string; margenMin: number; trayectoMin: number; colchonMin: number };

type Cancelacion = 'ninguna' | 'confirmando' | 'ocupado' | 'errorPlan' | 'avisosNoQuitados';

export default function PlanActivo() {
  const { espaciado } = useTema();
  const router = useRouter();
  const t = textos.planActivo;

  const [carga, setCarga] = useState<Carga>({ estado: 'cargando' });
  const [ahora, setAhora] = useState(() => Date.now());
  const [cancelacion, setCancelacion] = useState<Cancelacion>('ninguna');
  const [enfocada, setEnfocada] = useState(false);

  const cargar = useCallback(async (esVigente: () => boolean) => {
    try {
      const repo = crearRepositorio(await abrirBase());
      const plan = await repo.planes.obtenerActivo();
      if (plan === null) {
        if (esVigente()) setCarga({ estado: 'sinPlan' });
        return;
      }
      const ajustes = await repo.ajustes.leer();
      const destino = await repo.destinos.obtener(plan.destinoId);
      if (destino === null) {
        throw new Error(`El destino ${plan.destinoId} del plan no existe`);
      }
      if (esVigente()) {
        setAhora(Date.now());
        setCarga({
          estado: 'listo',
          plan,
          destinoNombre: destino.nombre,
          margenMin: ajustes.margenMin,
          trayectoMin: destino.trayectoMin,
          colchonMin: destino.colchonMin,
        });
      }
    } catch (error) {
      console.error(error);
      if (esVigente()) setCarga({ estado: 'errorCarga' });
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setEnfocada(true);
      let vigente = true;
      void cargar(() => vigente);
      return () => {
        vigente = false;
        setEnfocada(false);
      };
    }, [cargar]),
  );

  const vista =
    carga.estado === 'listo'
      ? armarPlanActivo({
          horaPlan: carga.plan.horaPlan,
          margenMin: carga.margenMin,
          trayectoMin: carga.trayectoMin,
          colchonMin: carga.colchonMin,
          tareas: carga.plan.tareas,
          ahora,
        })
      : null;
  const fase = vista?.fase ?? null;

  useEffect(() => {
    if (carga.estado !== 'listo' || !enfocada || fase === 'pasado') {
      return;
    }
    const id = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [carga.estado, enfocada, fase]);

  function irAlInicio() {
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace('/');
  }

  async function cancelarPlan() {
    if (carga.estado !== 'listo' || cancelacion === 'ocupado') {
      return;
    }
    setCancelacion('ocupado');
    let resultado: 'ok' | 'error' | 'avisosNoQuitados';
    try {
      const repo = crearRepositorio(await abrirBase());
      resultado = await cancelarPlanActivo({ repo, programador: programadorExpo, planId: carga.plan.id });
    } catch (error) {
      console.error(error);
      resultado = 'error';
    }
    if (resultado === 'ok') {
      irAlInicio();
    } else {
      setCancelacion(resultado === 'error' ? 'errorPlan' : 'avisosNoQuitados');
    }
  }

  function tiempo(ms: number | null): string {
    return formatearCuentaAtras(ms ?? 0);
  }

  if (carga.estado === 'cargando') {
    return <Pantalla />;
  }

  if (carga.estado === 'errorCarga') {
    return (
      <Pantalla>
        <Contenido centrado>
          <Mensaje texto={t.errorCargar} />
          <Boton
            titulo={t.reintentar}
            onPress={() => {
              setCarga({ estado: 'cargando' });
              void cargar(() => true);
            }}
          />
        </Contenido>
      </Pantalla>
    );
  }

  if (carga.estado === 'sinPlan' || vista === null) {
    return (
      <Pantalla>
        <Contenido centrado>
          <Encabezado titulo={t.titulo} subtitulo={t.sinPlan} />
          <Boton titulo={t.crearPlan} onPress={() => router.push('/plan/hora')} />
        </Contenido>
      </Pantalla>
    );
  }

  const { plan } = carga;
  const etiquetas = { hecha: t.etiquetaHecha, actual: t.etiquetaActual, pendiente: t.etiquetaPendiente };

  if (cancelacion === 'avisosNoQuitados') {
    return (
      <Pantalla>
        <Contenido centrado>
          <Mensaje tono="atencion" texto={t.avisosNoQuitados} />
          <Boton titulo={t.volverAlInicio} onPress={irAlInicio} />
        </Contenido>
      </Pantalla>
    );
  }

  const destino = esDestinoEnCasa({
    nombre: carga.destinoNombre,
    trayectoMin: carga.trayectoMin,
    colchonMin: carga.colchonMin,
  })
    ? interpolar(textos.asistente.resultadoPlanEnCasa, { hora: vista.horaPlan })
    : interpolar(textos.asistente.resultadoPlan, { destino: carga.destinoNombre, hora: vista.horaPlan });

  return (
    <Pantalla>
      <Contenido>
        <Encabezado
          antetitulo={plan.nombre ? destino : "\u00A0"}
          titulo={plan.nombre ?? destino}
        />

        <Tarjeta tono="destacada" style={{ gap: espaciado.s }}>
          {vista.fase === 'antes' ? (
            <>
              <Texto variante="etiqueta" color="sobrePrimario" style={{ opacity: 0.85 }}>
                {interpolar(t.empiezasA, { hora: vista.horaEmpezar })}
              </Texto>
              <Texto variante="display" color="sobrePrimario" style={{ fontSize: 32, lineHeight: 40, letterSpacing: -0.5 }}>
                {interpolar(t.faltaParaEmpezar, { tiempo: tiempo(vista.msParaEmpezar) })}
              </Texto>
              <Pastilla texto={`${interpolar(t.salesA, { hora: vista.horaSalida })} · ${tiempo(vista.msParaSalir)}`} />
            </>
          ) : null}
          {vista.fase === 'preparando' && vista.actual ? (
            <>
              <Texto variante="etiqueta" color="sobrePrimario" style={{ opacity: 0.85 }}>
                {interpolar(t.ahoraToca, { tarea: vista.actual.nombre })}
              </Texto>
              <Texto variante="display" color="sobrePrimario">
                {tiempo(vista.actual.msRestantes)}
              </Texto>
              <Texto color="sobrePrimario" style={{ opacity: 0.9 }}>
                {vista.siguiente
                  ? interpolar(t.despues, {
                      tarea: vista.siguiente.nombre,
                      tiempo: tiempo(vista.siguiente.msParaEmpezar),
                    })
                  : t.ultimaTarea}
              </Texto>
              <Pastilla texto={interpolar(t.paraSalir, { tiempo: tiempo(vista.msParaSalir) })} />
            </>
          ) : null}
          {vista.fase === 'salida' ? (
            <>
              <Texto variante="display" color="sobrePrimario" style={{ fontSize: 36, lineHeight: 44 }}>
                {t.salYa}
              </Texto>
              <Pastilla texto={interpolar(t.paraElPlan, { tiempo: tiempo(vista.msParaElPlan) })} />
            </>
          ) : null}
          {vista.fase === 'pasado' ? (
            <Texto variante="subtitulo" color="sobrePrimario">
              {t.planPasado}
            </Texto>
          ) : null}
        </Tarjeta>

        {vista.fase === 'pasado' ? (
          <Boton titulo={t.revisar} onPress={() => router.push('/revision')} />
        ) : (
          <Horario
            filas={vista.filas.map((fila) => ({
              clave: fila.tareaId,
              nombre: fila.nombre,
              inicio: fila.inicio,
              fin: fila.fin,
              minutos: interpolar(textos.asistente.resultadoMinutos, { n: fila.duracionMin }),
              estado: fila.estado,
              etiquetaEstado: etiquetas[fila.estado],
            }))}
            textoSalida={textos.asistente.resultadoSalida}
            horaSalida={vista.horaSalida}
          />
        )}

        {cancelacion === 'errorPlan' ? <Mensaje texto={t.errorCancelar} /> : null}

        {cancelacion === 'confirmando' || cancelacion === 'ocupado' ? (
          <Tarjeta tono="marcada" style={{ gap: espaciado.m, padding: espaciado.l }}>
            <Texto variante="subtitulo">{t.confirmarCancelar}</Texto>
            <View style={{ flexDirection: 'row', gap: espaciado.s }}>
              <View style={{ flex: 1 }}>
                <Boton
                  titulo={t.noCancelar}
                  variante="primario"
                  deshabilitado={cancelacion === 'ocupado'}
                  onPress={() => setCancelacion('ninguna')}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Boton
                  titulo={t.siCancelar}
                  variante="rojo"
                  deshabilitado={cancelacion === 'ocupado'}
                  onPress={cancelarPlan}
                />
              </View>
            </View>
          </Tarjeta>
        ) : (
          <View style={{ flexDirection: 'row', gap: espaciado.s }}>
            {vista.fase !== 'pasado' ? (
              <View style={{ flex: 1 }}>
                <Boton
                  titulo={t.editar}
                  variante="secundario"
                  onPress={() => router.push({ pathname: '/plan/editar', params: { id: String(plan.id) } })}
                />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Boton titulo={t.cancelar} variante="rojoBorde" onPress={() => setCancelacion('confirmando')} />
            </View>
          </View>
        )}
      </Contenido>
    </Pantalla>
  );
}

function Pastilla({ texto }: { texto: string }) {
  const { espaciado, radios, paleta } = useTema();
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: `${paleta.sobrePrimario}24`,
        borderRadius: radios.esquina,
        paddingVertical: espaciado.xs + 2,
        paddingHorizontal: espaciado.m,
        marginTop: espaciado.xs,
      }}
    >
      <Texto variante="pequeno" color="sobrePrimario" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
        {texto}
      </Texto>
    </View>
  );
}
