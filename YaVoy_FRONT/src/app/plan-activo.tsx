import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { cancelarPlanActivo } from '@/avisos/cancelarPlan';
import { programadorExpo } from '@/avisos/expo';
import { armarPlanActivo, formatearCuentaAtras } from '@/calculo/planActivo';
import { Boton } from '@/componentes/Boton';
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
  const { espaciado, paleta, radios } = useTema();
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

  const contenedor = { padding: espaciado.l, gap: espaciado.l };

  if (carga.estado === 'cargando') {
    return (
      <Pantalla>
        <View style={contenedor}>
          <Texto color="textoSuave">…</Texto>
        </View>
      </Pantalla>
    );
  }

  if (carga.estado === 'errorCarga') {
    return (
      <Pantalla>
        <View style={contenedor}>
          <Texto color="error">{t.errorCargar}</Texto>
          <Boton titulo={t.reintentar} onPress={() => {
              setCarga({ estado: 'cargando' });
              void cargar(() => true);
            }} />
        </View>
      </Pantalla>
    );
  }

  if (carga.estado === 'sinPlan' || vista === null) {
    return (
      <Pantalla>
        <View style={contenedor}>
          <Texto variante="titulo">{t.titulo}</Texto>
          <Texto>{t.sinPlan}</Texto>
          <Boton titulo={t.crearPlan} onPress={() => router.push('/plan/hora')} />
        </View>
      </Pantalla>
    );
  }

  const { plan } = carga;
  const etiquetas = { hecha: t.etiquetaHecha, actual: t.etiquetaActual, pendiente: t.etiquetaPendiente };

  if (cancelacion === 'avisosNoQuitados') {
    return (
      <Pantalla>
        <View style={contenedor}>
          <Texto>{t.avisosNoQuitados}</Texto>
          <Boton titulo={t.volverAlInicio} onPress={irAlInicio} />
        </View>
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      <ScrollView contentContainerStyle={contenedor}>
        <View style={{ gap: espaciado.xs }}>
          <Texto variante="titulo">{plan.nombre ?? t.titulo}</Texto>
          <Texto>
            {interpolar(textos.asistente.resultadoPlan, { destino: carga.destinoNombre, hora: vista.horaPlan })}
          </Texto>
        </View>

        <View
          style={{ backgroundColor: paleta.primario, borderRadius: radios.m, padding: espaciado.l, gap: espaciado.s }}
        >
          {vista.fase === 'antes' ? (
            <>
              <Texto variante="subtitulo" color="sobrePrimario">
                {interpolar(t.empiezasA, { hora: vista.horaEmpezar })}
              </Texto>
              <Texto variante="titulo" color="sobrePrimario">
                {interpolar(t.faltaParaEmpezar, { tiempo: tiempo(vista.msParaEmpezar) })}
              </Texto>
              <Texto color="sobrePrimario">
                {`${interpolar(t.salesA, { hora: vista.horaSalida })} (${tiempo(vista.msParaSalir)})`}
              </Texto>
            </>
          ) : null}
          {vista.fase === 'preparando' && vista.actual ? (
            <>
              <Texto variante="subtitulo" color="sobrePrimario">
                {interpolar(t.ahoraToca, { tarea: vista.actual.nombre })}
              </Texto>
              <Texto variante="titulo" color="sobrePrimario">
                {tiempo(vista.actual.msRestantes)}
              </Texto>
              <Texto color="sobrePrimario">
                {vista.siguiente
                  ? interpolar(t.despues, {
                      tarea: vista.siguiente.nombre,
                      tiempo: tiempo(vista.siguiente.msParaEmpezar),
                    })
                  : t.ultimaTarea}
              </Texto>
              <Texto color="sobrePrimario">{interpolar(t.paraSalir, { tiempo: tiempo(vista.msParaSalir) })}</Texto>
            </>
          ) : null}
          {vista.fase === 'salida' ? (
            <>
              <Texto variante="titulo" color="sobrePrimario">
                {t.salYa}
              </Texto>
              <Texto color="sobrePrimario">{interpolar(t.paraElPlan, { tiempo: tiempo(vista.msParaElPlan) })}</Texto>
            </>
          ) : null}
          {vista.fase === 'pasado' ? (
            <Texto variante="subtitulo" color="sobrePrimario">
              {t.planPasado}
            </Texto>
          ) : null}
        </View>

        {vista.fase === 'pasado' ? (
          <Boton titulo={t.revisar} onPress={() => router.push('/revision')} />
        ) : (
          <View style={{ gap: espaciado.s }}>
            {vista.filas.map((fila) => (
              <View
                key={fila.tareaId}
                style={{
                  backgroundColor: paleta.superficie,
                  borderRadius: radios.m,
                  padding: espaciado.m,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  gap: espaciado.s,
                  borderWidth: fila.estado === 'actual' ? 2 : 0,
                  borderColor: paleta.primario,
                  opacity: fila.estado === 'hecha' ? 0.6 : 1,
                }}
              >
                <View style={{ flex: 1, gap: espaciado.xs }}>
                  <Texto variante="subtitulo">{fila.nombre}</Texto>
                  <Texto variante="pequeno" color="textoSuave">
                    {`${fila.inicio}–${fila.fin} · ${etiquetas[fila.estado]}`}
                  </Texto>
                </View>
                <Texto variante="subtitulo">
                  {interpolar(textos.asistente.resultadoMinutos, { n: fila.duracionMin })}
                </Texto>
              </View>
            ))}
            <View
              style={{
                backgroundColor: paleta.superficie,
                borderRadius: radios.m,
                padding: espaciado.m,
                flexDirection: 'row',
                justifyContent: 'space-between',
                gap: espaciado.s,
              }}
            >
              <Texto variante="subtitulo">{textos.asistente.resultadoSalida}</Texto>
              <Texto variante="subtitulo">{vista.horaSalida}</Texto>
            </View>
          </View>
        )}

        {cancelacion === 'errorPlan' ? <Texto color="error">{t.errorCancelar}</Texto> : null}

        {vista.fase !== 'pasado' ? (
          <Boton
            titulo={t.editar}
            variante="secundario"
            onPress={() => router.push({ pathname: '/plan/editar', params: { id: String(plan.id) } })}
          />
        ) : null}

        {cancelacion === 'confirmando' || cancelacion === 'ocupado' ? (
          <View style={{ gap: espaciado.s }}>
            <Texto variante="subtitulo">{t.confirmarCancelar}</Texto>
            <Boton titulo={t.siCancelar} deshabilitado={cancelacion === 'ocupado'} onPress={cancelarPlan} />
            <Boton
              titulo={t.noCancelar}
              variante="secundario"
              deshabilitado={cancelacion === 'ocupado'}
              onPress={() => setCancelacion('ninguna')}
            />
          </View>
        ) : (
          <Boton titulo={t.cancelar} variante="secundario" onPress={() => setCancelacion('confirmando')} />
        )}
      </ScrollView>
    </Pantalla>
  );
}
