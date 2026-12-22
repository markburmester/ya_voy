import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { useBorrador } from '@/asistente/BorradorContexto';
import { aDatosPlan } from '@/asistente/borrador';
import { armarResultado, type VistaResultado } from '@/calculo/pasoResultado';
import { Boton } from '@/componentes/Boton';
import { Contenido } from '@/componentes/Contenido';
import { Encabezado } from '@/componentes/Encabezado';
import { Horario } from '@/componentes/Horario';
import { Mensaje } from '@/componentes/Mensaje';
import { Tarjeta } from '@/componentes/Tarjeta';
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
  const { espaciado } = useTema();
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
      <Contenido>
        <Encabezado
          alVolver={fase !== 'final' ? volver : undefined}
          paso={fase === 'horario' ? { actual: 4, total: 4 } : undefined}
          antetitulo={t.resultadoTitulo}
          titulo={
            fase === 'horario' && resultado && vista
              ? (datos?.nombre ??
                interpolar(t.resultadoPlan, { destino: resultado.destinoNombre, hora: vista.horaPlan }))
              : undefined
          }
          subtitulo={
            fase === 'horario' && resultado && vista && datos?.nombre
              ? interpolar(t.resultadoPlan, { destino: resultado.destinoNombre, hora: vista.horaPlan })
              : undefined
          }
        />

        {estado === 'errorCarga' ? <Mensaje texto={t.resultadoErrorCargar} /> : null}

        {fase === 'explicacion' ? (
          <Tarjeta style={{ gap: espaciado.l, padding: espaciado.l }}>
            <View style={{ gap: espaciado.s }}>
              <Texto variante="subtitulo">{t.avisosExplicacionTitulo}</Texto>
              <Texto color="textoSuave">{t.avisosExplicacion}</Texto>
            </View>
            <View style={{ gap: espaciado.s }}>
              <Boton titulo={t.avisosContinuar} deshabilitado={ocupado} onPress={continuarConPermisos} />
              <Boton variante="contorno" titulo={t.avisosAhoraNo} deshabilitado={ocupado} onPress={ahoraNo} />
            </View>
          </Tarjeta>
        ) : null}

        {fase === 'final' ? (
          <>
            {textoFinal ? <Mensaje tono="atencion" texto={textoFinal} /> : null}
            <Boton titulo={t.avisosSeguir} onPress={irAlPlanActivo} />
          </>
        ) : null}

        {fase === 'horario' && estado === 'listo' && resultado && vista && datos ? (
          <>
            <Tarjeta tono="destacada" style={{ gap: espaciado.xs }}>
              <Texto variante="etiqueta" color="sobrePrimario" style={{ opacity: 0.85 }}>
                {t.resultadoEmpezar}
              </Texto>
              <Texto variante="display" color="sobrePrimario">
                {vista.horaEmpezar}
              </Texto>
            </Tarjeta>

            {vista.yaTarde ? (
              <Mensaje tono="atencion" texto={interpolar(fraseTarde, { hora: vista.horaEmpezar })} />
            ) : null}

            <Horario
              filas={vista.filas.map((fila) => ({
                clave: fila.tareaId,
                nombre: fila.nombre,
                inicio: fila.inicio,
                fin: fila.fin,
                minutos: interpolar(t.resultadoMinutos, { n: fila.duracionMin }),
              }))}
              textoSalida={t.resultadoSalida}
              horaSalida={vista.horaSalida}
            />

            {aviso ? <Mensaje texto={aviso} /> : null}

            <Boton
              titulo={planId !== null ? t.resultadoGuardarCambios : t.resultadoConfirmar}
              deshabilitado={ocupado}
              onPress={confirmar}
            />
          </>
        ) : null}
      </Contenido>
    </Pantalla>
  );
}
