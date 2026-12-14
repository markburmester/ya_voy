import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useBorrador } from '@/asistente/BorradorContexto';
import { aDatosPlan } from '@/asistente/borrador';
import { armarResultado, type VistaResultado } from '@/calculo/pasoResultado';
import { Boton } from '@/componentes/Boton';
import { Pantalla } from '@/componentes/Pantalla';
import { Texto } from '@/componentes/Texto';
import { permisosCompletos, programarAvisosDelPlan, type EstadoPermisos } from '@/avisos/avisosPlan';
import { permisosExpo, programadorExpo } from '@/avisos/expo';
import { abrirBase } from '@/datos/abrirBase';
import { crearRepositorio } from '@/datos/repositorio';
import type { DatosPlan, TareaDePlan } from '@/datos/tipos';
import { elegirVariante, interpolar, textos } from '@/tema/textos';
import { useTema } from '@/tema/useTema';

type Estado = 'cargando' | 'listo' | 'errorCarga';

type Fase = 'horario' | 'explicacion' | 'final';

type Resultado = { vista: VistaResultado; destinoNombre: string };

async function cargarResultado(datos: DatosPlan, ahora: number): Promise<Resultado> {
  const repo = crearRepositorio(await abrirBase());
  const ajustes = await repo.ajustes.leer();
  const destino = await repo.destinos.obtener(datos.destinoId);
  if (!destino) {
    throw new Error('El destino del borrador no existe');
  }
  const tareas: TareaDePlan[] = [];
  for (const elegida of datos.tareas) {
    const tarea = await repo.tareas.obtener(elegida.tareaId);
    if (!tarea) {
      throw new Error(`La tarea ${elegida.tareaId} del borrador no existe`);
    }
    tareas.push({ tareaId: tarea.id, nombre: tarea.nombre, duracionMin: elegida.duracionMin });
  }
  const vista = armarResultado({
    horaPlan: datos.horaPlan,
    margenMin: ajustes.margenMin,
    trayectoMin: destino.trayectoMin,
    colchonMin: destino.colchonMin,
    tareas,
    ahora,
  });
  return { vista, destinoNombre: destino.nombre };
}

export default function PasoResultado() {
  const { espaciado, paleta, radios } = useTema();
  const router = useRouter();
  const { borrador } = useBorrador();
  const t = textos.asistente;
  const planId = borrador.planId;

  const [datos] = useState<DatosPlan | null>(() => aDatosPlan(borrador));
  const [ahora] = useState(() => Date.now());
  const [fraseTarde] = useState(() => elegirVariante(t.resultadoTarde));

  const [estado, setEstado] = useState<Estado>('cargando');
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [fase, setFase] = useState<Fase>('horario');
  const [explicacionVista, setExplicacionVista] = useState(false);
  const [textoFinal, setTextoFinal] = useState<string | null>(null);

  useEffect(() => {
    if (datos === null) {
      router.replace('/plan/hora');
      return;
    }
    let vigente = true;
    cargarResultado(datos, ahora)
      .then((cargado) => {
        if (vigente) {
          setResultado(cargado);
          setEstado('listo');
        }
      })
      .catch((error: unknown) => {
        console.error(error);
        if (vigente) {
          setEstado('errorCarga');
        }
      });
    return () => {
      vigente = false;
    };
  }, [datos, ahora, router]);

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/plan/tareas');
    }
  }

  function irAlPlanActivo() {
    router.dismissAll();
    router.replace('/plan-activo');
  }

  async function crearYProgramar() {
    if (datos === null) {
      return;
    }
    let plan;
    try {
      const repo = crearRepositorio(await abrirBase());
      plan =
        planId !== null
          ? await repo.planes.reemplazarActivo(planId, datos)
          : await repo.planes.crear(datos, Date.now());
    } catch (error) {
      console.error(error);
      let mensaje: string = planId !== null ? t.resultadoErrorEditar : t.resultadoErrorConfirmar;
      if (planId === null) {
        try {
          const repo = crearRepositorio(await abrirBase());
          if ((await repo.planes.obtenerActivo()) !== null) {
            mensaje = t.resultadoErrorYaActivo;
          }
        } catch (errorComprobacion) {
          console.error(errorComprobacion);
        }
      }
      setAviso(mensaje);
      setFase('horario');
      setOcupado(false);
      return;
    }

    let programados;
    try {
      const repo = crearRepositorio(await abrirBase());
      programados = await programarAvisosDelPlan({
        plan,
        repo,
        programador: programadorExpo,
        permisos: permisosExpo,
        ahora: Date.now(),
      });
    } catch (error) {
      console.error(error);
      programados = { estado: 'error' } as const;
    }

    if (programados.estado === 'programados') {
      if (programados.cantidad === 0 || programados.alarmasExactas) {
        irAlPlanActivo();
        return;
      }
      setTextoFinal(t.avisosSinAlarmaExacta);
    } else {
      setTextoFinal(programados.estado === 'sin-permiso' ? t.avisosSinPermiso : t.avisosErrorProgramar);
    }
    setFase('final');
    setOcupado(false);
  }

  async function confirmar() {
    if (datos === null || ocupado) {
      return;
    }
    setOcupado(true);
    setAviso(null);
    if (!explicacionVista) {
      let estado: EstadoPermisos;
      try {
        estado = await permisosExpo.consultar();
      } catch (error) {
        console.error(error);
        estado = { notificaciones: false, alarmasExactas: false };
      }
      if (!permisosCompletos(estado)) {
        setExplicacionVista(true);
        setFase('explicacion');
        setOcupado(false);
        return;
      }
    }
    await crearYProgramar();
  }

  async function continuarConPermisos() {
    if (ocupado) {
      return;
    }
    setOcupado(true);
    try {
      await permisosExpo.pedir();
    } catch (error) {
      console.error(error);
    }
    await crearYProgramar();
  }

  async function ahoraNo() {
    if (ocupado) {
      return;
    }
    setOcupado(true);
    await crearYProgramar();
  }

  const vista = resultado?.vista ?? null;

  return (
    <Pantalla>
      <ScrollView
        contentContainerStyle={{ padding: espaciado.l, gap: espaciado.l }}
        keyboardShouldPersistTaps="handled"
      >
        {fase !== 'final' ? (
          <View style={{ alignItems: 'flex-start' }}>
            <Boton variante="secundario" titulo={textos.general.atras} onPress={volver} />
          </View>
        ) : null}
        <Texto variante="titulo">{t.resultadoTitulo}</Texto>

        {estado === 'errorCarga' ? <Texto variante="subtitulo">{t.resultadoErrorCargar}</Texto> : null}

        {fase === 'explicacion' ? (
          <View style={{ gap: espaciado.l }}>
            <Texto variante="subtitulo">{t.avisosExplicacionTitulo}</Texto>
            <Texto>{t.avisosExplicacion}</Texto>
            <Boton titulo={t.avisosContinuar} deshabilitado={ocupado} onPress={continuarConPermisos} />
            <Boton variante="secundario" titulo={t.avisosAhoraNo} deshabilitado={ocupado} onPress={ahoraNo} />
          </View>
        ) : null}

        {fase === 'final' ? (
          <View style={{ gap: espaciado.l }}>
            <Texto>{textoFinal}</Texto>
            <Boton titulo={t.avisosSeguir} onPress={irAlPlanActivo} />
          </View>
        ) : null}

        {fase === 'horario' && estado === 'listo' && resultado && vista && datos ? (
          <>
            <View style={{ gap: espaciado.xs }}>
              {datos.nombre ? <Texto variante="subtitulo">{datos.nombre}</Texto> : null}
              <Texto>{interpolar(t.resultadoPlan, { destino: resultado.destinoNombre, hora: vista.horaPlan })}</Texto>
            </View>

            <View
              style={{
                backgroundColor: paleta.primario,
                borderRadius: radios.m,
                padding: espaciado.l,
                gap: espaciado.xs,
              }}
            >
              <Texto variante="subtitulo" color="sobrePrimario">
                {t.resultadoEmpezar}
              </Texto>
              <Texto variante="titulo" color="sobrePrimario">
                {vista.horaEmpezar}
              </Texto>
            </View>

            {vista.yaTarde ? (
              <Texto variante="subtitulo" color="primario">
                {interpolar(fraseTarde, { hora: vista.horaEmpezar })}
              </Texto>
            ) : null}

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
                  }}
                >
                  <View style={{ flex: 1, gap: espaciado.xs }}>
                    <Texto variante="subtitulo">{fila.nombre}</Texto>
                    <Texto variante="pequeno" color="textoSuave">
                      {`${fila.inicio}–${fila.fin}`}
                    </Texto>
                  </View>
                  <Texto variante="subtitulo">{interpolar(t.resultadoMinutos, { n: fila.duracionMin })}</Texto>
                </View>
              ))}
            </View>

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
              <Texto variante="subtitulo">{t.resultadoSalida}</Texto>
              <Texto variante="subtitulo">{vista.horaSalida}</Texto>
            </View>

            {aviso ? (
              <Texto color="error">{aviso}</Texto>
            ) : null}

            <Boton titulo={planId !== null ? t.resultadoGuardarCambios : t.resultadoConfirmar} deshabilitado={ocupado} onPress={confirmar} />
          </>
        ) : null}
      </ScrollView>
    </Pantalla>
  );
}
