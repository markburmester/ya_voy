import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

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

function BotonFila({
  titulo,
  etiqueta,
  deshabilitado = false,
  onPress,
}: {
  titulo: string;
  etiqueta: string;
  deshabilitado?: boolean;
  onPress: () => void;
}) {
  const { paleta, espaciado, radios } = useTema();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        minWidth: 48,
        paddingHorizontal: espaciado.s,
        borderRadius: radios.s,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: paleta.secundario,
        opacity: deshabilitado ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      <Texto color="sobreSecundario" variante="pequeno">
        {titulo}
      </Texto>
    </Pressable>
  );
}

export default function PasoTareas() {
  const { espaciado, paleta, radios, tipografia } = useTema();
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
    // La ruta /plan/resultado la crea FE-009, que retira este cast.
    router.push('/plan/resultado' as never);
  }

  const botonCrear = alta ? null : (
    <Boton variante="secundario" titulo={t.tareasCrear} onPress={abrirAlta} deshabilitado={ocupado} />
  );

  const formularioAlta = alta ? (
    <View style={{ gap: espaciado.m, backgroundColor: paleta.superficie, borderRadius: radios.m, padding: espaciado.m }}>
      <Texto variante="subtitulo">{t.tareasNuevaTitulo}</Texto>
      <View style={{ gap: espaciado.xs }}>
        <Texto variante="subtitulo">{t.tareasNombre}</Texto>
        <TextInput
          accessibilityLabel={t.tareasNombre}
          value={nombreNueva}
          onChangeText={(texto) => {
            setNombreNueva(texto);
            setErroresAlta((e) => ({ ...e, nombre: false }));
          }}
          placeholderTextColor={paleta.textoSuave}
          style={{
            minHeight: 48,
            borderWidth: 1,
            borderColor: paleta.borde,
            borderRadius: radios.s,
            paddingHorizontal: espaciado.m,
            backgroundColor: paleta.fondo,
            color: paleta.texto,
            fontSize: tipografia.cuerpo.fontSize,
          }}
        />
        {erroresAlta.nombre ? (
          <Texto variante="pequeno" color="error">
            {t.tareasErrorNombre}
          </Texto>
        ) : null}
      </View>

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

      <Boton titulo={t.tareasCrearYAnadir} onPress={crearYAnadir} deshabilitado={ocupado} />
      <Boton
        variante="secundario"
        titulo={textos.general.cancelar}
        onPress={cerrarAlta}
        deshabilitado={ocupado}
      />
    </View>
  ) : null;

  return (
    <Pantalla>
      <ScrollView
        contentContainerStyle={{ padding: espaciado.l, gap: espaciado.l }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ alignItems: 'flex-start' }}>
          <Boton variante="secundario" titulo={textos.general.atras} onPress={volver} />
        </View>
        <Texto variante="titulo">{t.tareasTitulo}</Texto>

        {estado === 'errorCarga' ? (
          <Texto variante="subtitulo">{t.tareasErrorCargar}</Texto>
        ) : null}

        {estado === 'listo' ? (
          <>
            {sinTareas ? (
              <Texto variante="subtitulo">{t.tareasSinTareas}</Texto>
            ) : (
              <>
                <Texto variante="subtitulo">{t.tareasPregunta}</Texto>

                <View style={{ gap: espaciado.s }}>
                  <Texto variante="subtitulo">{t.tareasTuPlan}</Texto>
                  {elegidas.length === 0 ? (
                    <Texto variante="pequeno" color="textoSuave">
                      {t.tareasVacioPlan}
                    </Texto>
                  ) : null}
                  {elegidas.map((id, indice) => {
                    const fila = filas.find((candidata) => candidata.id === id);
                    if (!fila) {
                      return null;
                    }
                    const ultima = indice === elegidas.length - 1;
                    return (
                      <View
                        key={id}
                        style={{
                          backgroundColor: paleta.superficie,
                          borderRadius: radios.m,
                          padding: espaciado.m,
                          gap: espaciado.s,
                        }}
                      >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espaciado.s }}>
                          <View style={{ flex: 1, gap: espaciado.xs }}>
                            <Texto variante="subtitulo">{fila.nombre}</Texto>
                            {fila.diferencia ? (
                              <Texto variante="pequeno" color="textoSuave">
                                {textoDiferencia(fila.diferencia)}
                              </Texto>
                            ) : null}
                          </View>
                          <Texto variante="subtitulo">
                            {interpolar(t.tareasMinutos, { n: fila.pesimistaMin })}
                          </Texto>
                        </View>
                        <View style={{ flexDirection: 'row', gap: espaciado.s }}>
                          <BotonFila
                            titulo={t.tareasSubir}
                            etiqueta={interpolar(t.tareasSubirA, { nombre: fila.nombre })}
                            deshabilitado={indice === 0}
                            onPress={() => mover(id, 'arriba')}
                          />
                          <BotonFila
                            titulo={t.tareasBajar}
                            etiqueta={interpolar(t.tareasBajarA, { nombre: fila.nombre })}
                            deshabilitado={ultima}
                            onPress={() => mover(id, 'abajo')}
                          />
                          <BotonFila
                            titulo={t.tareasQuitar}
                            etiqueta={interpolar(t.tareasQuitarA, { nombre: fila.nombre })}
                            onPress={() => fijar(quitarTarea(elegidas, id), filas)}
                          />
                        </View>
                      </View>
                    );
                  })}
                  {elegidas.length > 0 ? (
                    <Texto variante="subtitulo">{interpolar(t.tareasTotal, { n: total })}</Texto>
                  ) : null}
                </View>

                {disponibles.length > 0 ? (
                  <View style={{ gap: espaciado.s }}>
                    <Texto variante="subtitulo">{t.tareasAnadir}</Texto>
                    {disponibles.map((fila) => (
                      <Pressable
                        key={fila.id}
                        accessibilityRole="button"
                        accessibilityLabel={interpolar(t.tareasAnadirA, { nombre: fila.nombre })}
                        onPress={() => fijar(marcarTarea(elegidas, fila.id, ordenPorDefecto), filas)}
                        style={({ pressed }) => ({
                          minHeight: 48,
                          borderWidth: 1,
                          borderColor: paleta.borde,
                          borderRadius: radios.m,
                          padding: espaciado.m,
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          gap: espaciado.s,
                          backgroundColor: paleta.superficie,
                          opacity: pressed ? 0.85 : 1,
                        })}
                      >
                        <View style={{ flex: 1, gap: espaciado.xs }}>
                          <Texto variante="subtitulo">{fila.nombre}</Texto>
                          {fila.diferencia ? (
                            <Texto variante="pequeno" color="textoSuave">
                              {textoDiferencia(fila.diferencia)}
                            </Texto>
                          ) : null}
                        </View>
                        <Texto variante="subtitulo">
                          {interpolar(t.tareasMinutos, { n: fila.pesimistaMin })}
                        </Texto>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </>
            )}

            {formularioAlta}
            {botonCrear}
            {sinTareas ? null : (
              <Boton
                titulo={textos.general.siguiente}
                deshabilitado={elegidas.length === 0 || ocupado}
                onPress={siguiente}
              />
            )}
          </>
        ) : null}

        {aviso ? <Texto color="error">{aviso}</Texto> : null}
      </ScrollView>
    </Pantalla>
  );
}
