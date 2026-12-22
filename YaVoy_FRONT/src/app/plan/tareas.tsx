import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { useBorrador } from '@/asistente/BorradorContexto';
import { NUM_MEDICIONES } from '@/calculo/estimacion';
import { MINUTOS_MAX, MINUTOS_MIN } from '@/calculo/minutosOnboarding';
import { armarFilasPerfil, type FilaPerfil, validarEdicion } from '@/calculo/perfil';
import {
  aTareasDelBorrador,
  marcarTarea,
  moverTarea,
  quitarTarea,
  restaurarElegidas,
  type Sentido,
  sumarMinutos,
} from '@/calculo/pasoTareas';
import { Boton } from '@/componentes/Boton';
import { CampoTexto } from '@/componentes/CampoTexto';
import { Contenido } from '@/componentes/Contenido';
import { Encabezado } from '@/componentes/Encabezado';
import { IconoFlecha } from '@/componentes/IconoFlecha';
import { IconoMas } from '@/componentes/IconoMas';
import { Pildora } from '@/componentes/Pildora';
import { Mensaje } from '@/componentes/Mensaje';
import { Opcion } from '@/componentes/Opcion';
import { Tarjeta } from '@/componentes/Tarjeta';
import { CampoMinutos } from '@/componentes/CampoMinutos';
import { Pantalla } from '@/componentes/Pantalla';
import { Texto } from '@/componentes/Texto';
import { abrirBase } from '@/datos/abrirBase';
import { crearRepositorio } from '@/datos/repositorio';
import type { Medicion } from '@/datos/tipos';
import { interpolar, textos } from '@/tema/textos';
import { textoDiferencia } from '@/tema/textosDiferencia';
import { useTema } from '@/tema/useTema';

type Estado = 'cargando' | 'listo' | 'errorCarga';
type ErroresAlta = { nombre?: boolean; minutos?: boolean };

async function cargarFilas(): Promise<FilaPerfil[]> {
  const repo = crearRepositorio(await abrirBase());
  const tareas = await repo.tareas.listar();
  const medicionesPorTarea = new Map<number, Medicion[]>();
  for (const tarea of tareas) {
    medicionesPorTarea.set(tarea.id, await repo.mediciones.ultimas(tarea.id, NUM_MEDICIONES));
  }
  return armarFilasPerfil(tareas, medicionesPorTarea);
}

export default function PasoTareas() {
  const { espaciado, paleta, radios } = useTema();
  const router = useRouter();
  const { borrador, despachar } = useBorrador();
  const t = textos.asistente;
  const [tareasGuardadas] = useState(() => borrador.tareas);

  const [estado, setEstado] = useState<Estado>('cargando');
  const [filas, setFilas] = useState<FilaPerfil[]>([]);
  const [elegidas, setElegidas] = useState<number[]>([]);
  const [alta, setAlta] = useState(false);
  const [nombreNueva, setNombreNueva] = useState('');
  const [minutosNueva, setMinutosNueva] = useState('');
  const [erroresAlta, setErroresAlta] = useState<ErroresAlta>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let vigente = true;
    cargarFilas()
      .then((lista) => {
        if (!vigente) {
          return;
        }
        setFilas(lista);
        setElegidas(
          restaurarElegidas(
            tareasGuardadas,
            lista.map((fila) => fila.id),
          ),
        );
        setEstado('listo');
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
  }, [tareasGuardadas]);

  const ordenPorDefecto = filas.map((fila) => fila.id);
  const disponibles = filas.filter((fila) => !elegidas.includes(fila.id));
  const total = sumarMinutos(elegidas, filas);
  const sinTareas = estado === 'listo' && filas.length === 0;

  function fijar(nuevas: number[], lista: FilaPerfil[]) {
    setElegidas(nuevas);
    despachar({ tipo: 'fijarTareas', tareas: aTareasDelBorrador(nuevas, lista) });
  }

  function mover(id: number, sentido: Sentido) {
    fijar(moverTarea(elegidas, id, sentido), filas);
  }

  function abrirAlta() {
    setNombreNueva('');
    setMinutosNueva('');
    setErroresAlta({});
    setAviso(null);
    setAlta(true);
  }

  function cerrarAlta() {
    setErroresAlta({});
    setAviso(null);
    setAlta(false);
  }

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  async function crearYAnadir() {
    const resultado = validarEdicion(nombreNueva, minutosNueva);
    if (!resultado.ok) {
      setErroresAlta({
        nombre: resultado.error === 'nombreVacio',
        minutos: resultado.error === 'minutosInvalidos',
      });
      return;
    }
    setErroresAlta({});
    setAviso(null);
    setOcupado(true);
    let creadaId: number;
    try {
      const repo = crearRepositorio(await abrirBase());
      const creada = await repo.tareas.crear({
        nombre: resultado.valor.nombre,
        estimacionMin: resultado.valor.estimacionMin,
      });
      creadaId = creada.id;
    } catch (error) {
      console.error(error);
      setAviso(t.tareasErrorGuardar);
      setOcupado(false);
      return;
    }
    try {
      const lista = await cargarFilas();
      setFilas(lista);
      fijar(
        marcarTarea(
          elegidas,
          creadaId,
          lista.map((fila) => fila.id),
        ),
        lista,
      );
      setAlta(false);
    } catch (error) {
      console.error(error);
      setAviso(t.tareasErrorCargar);
    }
    setOcupado(false);
  }

  function siguiente() {
    if (elegidas.length === 0) {
      return;
    }
    despachar({ tipo: 'fijarTareas', tareas: aTareasDelBorrador(elegidas, filas) });
    router.push('/plan/resultado');
  }

  const botonCrear = alta ? null : (
    <Boton
      variante="contorno"
      titulo={t.tareasCrear}
      icono={<IconoMas />}
      onPress={abrirAlta}
      deshabilitado={ocupado}
    />
  );

  const formularioAlta = alta ? (
    <Tarjeta tono="marcada" style={{ gap: espaciado.l, padding: espaciado.l }}>
      <Texto variante="subtitulo">{t.tareasNuevaTitulo}</Texto>
      <CampoTexto
        etiqueta={t.tareasNombre}
        valor={nombreNueva}
        onCambio={(texto) => {
          setNombreNueva(texto);
          setErroresAlta((e) => ({ ...e, nombre: false }));
        }}
        error={erroresAlta.nombre ? t.tareasErrorNombre : undefined}
      />
      <CampoMinutos
        etiqueta={t.tareasEstimacion}
        valor={minutosNueva}
        onCambio={(texto) => {
          setMinutosNueva(texto);
          setErroresAlta((e) => ({ ...e, minutos: false }));
        }}
        rango={{ minimo: MINUTOS_MIN, maximo: MINUTOS_MAX }}
        error={
          erroresAlta.minutos
            ? interpolar(t.tareasErrorMinutos, { minimo: MINUTOS_MIN, maximo: MINUTOS_MAX })
            : undefined
        }
      />
      <View style={{ gap: espaciado.s }}>
        <Boton titulo={t.tareasCrearYAnadir} alto onPress={crearYAnadir} deshabilitado={ocupado} />
        <Boton
          variante="rojo"
          titulo={textos.general.cancelar}
          onPress={cerrarAlta}
          deshabilitado={ocupado}
        />
      </View>
    </Tarjeta>
  ) : null;

  function minutos(n: number) {
    return (
      <Pildora texto={interpolar(t.tareasMinutos, { n })} />
    );
  }

  return (
    <Pantalla>
      <Contenido>
        <Encabezado
          alVolver={volver}
          paso={{ actual: 3, total: 4 }}
          antetitulo={"\u00A0"}
          titulo={sinTareas ? undefined : t.tareasPregunta}
        />

        {estado === 'errorCarga' ? <Mensaje texto={t.tareasErrorCargar} /> : null}

        {estado === 'listo' ? (
          <>
            {alta ? null : sinTareas ? (
              <Mensaje tono="info" texto={t.tareasSinTareas} />
            ) : (
              <>
                <View style={{ gap: espaciado.s }}>
                  {elegidas.length > 0 ? (
                    <View style={{ alignItems: 'flex-end' }}>
                      <Pildora conBorde texto={interpolar(t.tareasTotal, { n: total })} />
                    </View>
                  ) : null}
                  {elegidas.length === 0 ? (
                    <Texto style={{ textAlign: 'center', fontWeight: '700' }}>{t.tareasVacioPlan}</Texto>
                  ) : null}
                  {elegidas.map((id, indice) => {
                    const fila = filas.find((candidata) => candidata.id === id);
                    if (!fila) {
                      return null;
                    }
                    const ultima = indice === elegidas.length - 1;
                    return (
                      <Tarjeta key={id} style={{ gap: espaciado.m }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: espaciado.m }}>
                          <View
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: radios.redondo,
                              backgroundColor: paleta.primario,
                              borderWidth: 2,
                              borderColor: paleta.tinta,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Texto variante="pequeno" color="sobrePrimario" style={{ fontWeight: '800' }}>
                              {indice + 1}
                            </Texto>
                          </View>
                          <View style={{ flex: 1, gap: 2 }}>
                            <Texto variante="subtitulo">{fila.nombre}</Texto>
                            {fila.diferencia ? (
                              <Texto variante="pequeno" color="texto">
                                {textoDiferencia(fila.diferencia)}
                              </Texto>
                            ) : null}
                          </View>
                          {minutos(fila.pesimistaMin)}
                        </View>
                        <View style={{ flexDirection: 'row', gap: espaciado.s }}>
                          <View style={{ flex: 1 }}>
                            <Boton
                              compacto
                              variante="mas"
                              titulo={t.tareasSubir}
                              icono={<IconoFlecha sentido="arriba" />}
                              etiquetaAccesible={interpolar(t.tareasSubirA, { nombre: fila.nombre })}
                              deshabilitado={indice === 0}
                              onPress={() => mover(id, 'arriba')}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Boton
                              compacto
                              variante="menos"
                              titulo={t.tareasBajar}
                              icono={<IconoFlecha sentido="abajo" />}
                              etiquetaAccesible={interpolar(t.tareasBajarA, { nombre: fila.nombre })}
                              deshabilitado={ultima}
                              onPress={() => mover(id, 'abajo')}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Boton
                              compacto
                              variante="rojo"
                              titulo={t.tareasQuitar}
                              etiquetaAccesible={interpolar(t.tareasQuitarA, { nombre: fila.nombre })}
                              onPress={() => fijar(quitarTarea(elegidas, id), filas)}
                            />
                          </View>
                        </View>
                      </Tarjeta>
                    );
                  })}
                </View>

                {disponibles.length > 0 ? (
                  <View style={{ gap: espaciado.s }}>
                    {disponibles.map((fila) => (
                      <Opcion
                        key={fila.id}
                        rol="button"
                        marcada={false}
                        titulo={fila.nombre}
                        detalle={fila.diferencia ? textoDiferencia(fila.diferencia) : undefined}
                        etiquetaAccesible={interpolar(t.tareasAnadirA, { nombre: fila.nombre })}
                        onPress={() => fijar(marcarTarea(elegidas, fila.id, ordenPorDefecto), filas)}
                        derecha={
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: espaciado.m }}>
                            {minutos(fila.pesimistaMin)}
                            <IconoMas simple />
                          </View>
                        }
                      />
                    ))}
                  </View>
                ) : null}
              </>
            )}

            {formularioAlta}
            {botonCrear}
            {aviso ? <Mensaje texto={aviso} /> : null}
            {sinTareas || alta ? null : (
              <Boton
                titulo={textos.general.siguiente}
                alto
                deshabilitado={elegidas.length === 0 || ocupado}
                onPress={siguiente}
              />
            )}
          </>
        ) : null}
      </Contenido>
    </Pantalla>
  );
}
