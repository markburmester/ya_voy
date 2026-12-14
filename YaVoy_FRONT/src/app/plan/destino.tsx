import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { useBorrador } from '@/asistente/BorradorContexto';
import {
  COLCHON_POR_DEFECTO_MIN,
  type ErrorMinutos,
  type ErrorNombre,
  RANGOS,
  validarDestino,
} from '@/calculo/ajustes';
import { buscarDestinoEnCasa, DESTINO_EN_CASA } from '@/calculo/pasoDestino';
import { Boton } from '@/componentes/Boton';
import { CampoMinutos, textoErrorMinutos } from '@/componentes/CampoMinutos';
import { Pantalla } from '@/componentes/Pantalla';
import { Texto } from '@/componentes/Texto';
import { abrirBase } from '@/datos/abrirBase';
import { crearRepositorio } from '@/datos/repositorio';
import type { Destino } from '@/datos/tipos';
import { interpolar, textos } from '@/tema/textos';
import { useTema } from '@/tema/useTema';

type Estado = 'cargando' | 'listo' | 'errorCarga';
type Vista = 'lista' | 'formulario';
type ErroresDestino = {
  nombre?: ErrorNombre;
  trayectoMin?: ErrorMinutos;
  colchonMin?: ErrorMinutos;
};

const COLCHON_INICIAL = String(COLCHON_POR_DEFECTO_MIN);

export default function PasoDestino() {
  const { espaciado, paleta, radios, tipografia } = useTema();
  const router = useRouter();
  const { borrador, despachar } = useBorrador();
  const t = textos.asistente;

  const [estado, setEstado] = useState<Estado>('cargando');
  const [destinos, setDestinos] = useState<Destino[]>([]);
  const [vista, setVista] = useState<Vista>('lista');
  const [elegido, setElegido] = useState<number | null>(borrador.destinoId);
  const [nombre, setNombre] = useState('');
  const [trayecto, setTrayecto] = useState('');
  const [colchon, setColchon] = useState(COLCHON_INICIAL);
  const [errores, setErrores] = useState<ErroresDestino>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let vigente = true;
    async function cargar() {
      try {
        const repo = crearRepositorio(await abrirBase());
        const lista = await repo.destinos.listar();
        if (!vigente) {
          return;
        }
        setDestinos(lista);
        setElegido((previo) => (lista.some((d) => d.id === previo) ? previo : null));
        setVista(lista.length === 0 ? 'formulario' : 'lista');
        setEstado('listo');
      } catch (error) {
        console.error(error);
        if (vigente) {
          setEstado('errorCarga');
        }
      }
    }
    cargar();
    return () => {
      vigente = false;
    };
  }, []);

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  function abrirFormulario() {
    setNombre('');
    setTrayecto('');
    setColchon(COLCHON_INICIAL);
    setErrores({});
    setAviso(null);
    setVista('formulario');
  }

  function cancelarFormulario() {
    setErrores({});
    setAviso(null);
    setVista('lista');
  }

  // El paso siguiente aún no existe (FE-008 crea /plan/tareas): el cast lo retira FE-008.
  function irAlSiguiente(destinoId: number, lista: Destino[]) {
    setDestinos(lista);
    setElegido(destinoId);
    setVista('lista');
    despachar({ tipo: 'fijarDestino', destinoId });
    router.push('/plan/tareas' as never);
  }

  async function sinTrayecto() {
    setOcupado(true);
    setAviso(null);
    try {
      const repo = crearRepositorio(await abrirBase());
      const existentes = await repo.destinos.listar();
      const casa = buscarDestinoEnCasa(existentes);
      const destino = casa ?? (await repo.destinos.crear(DESTINO_EN_CASA));
      const lista = casa ? existentes : await repo.destinos.listar();
      irAlSiguiente(destino.id, lista);
    } catch (error) {
      console.error(error);
      setAviso(t.destinoErrorGuardar);
    }
    setOcupado(false);
  }

  async function guardarYElegir() {
    const resultado = validarDestino({ nombre, trayecto, colchon });
    if (!resultado.ok) {
      setErrores(resultado.errores);
      setAviso(null);
      return;
    }
    setErrores({});
    setAviso(null);
    setOcupado(true);
    try {
      const repo = crearRepositorio(await abrirBase());
      const creado = await repo.destinos.crear(resultado.destino);
      irAlSiguiente(creado.id, await repo.destinos.listar());
    } catch (error) {
      console.error(error);
      setAviso(t.destinoErrorGuardar);
    }
    setOcupado(false);
  }

  const sinDestinos = destinos.length === 0;

  const botonSinTrayecto = (
    <Boton
      variante="secundario"
      titulo={t.destinoSinTrayecto}
      deshabilitado={ocupado}
      onPress={sinTrayecto}
    />
  );

  return (
    <Pantalla>
      <ScrollView
        contentContainerStyle={{ padding: espaciado.l, gap: espaciado.l }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ alignItems: 'flex-start' }}>
          <Boton variante="secundario" titulo={textos.general.atras} onPress={volver} />
        </View>
        <Texto variante="titulo">{t.destinoTitulo}</Texto>

        {estado === 'errorCarga' ? (
          <Texto variante="subtitulo">{t.destinoErrorCargar}</Texto>
        ) : null}

        {estado === 'listo' && vista === 'lista' ? (
          <>
            <Texto variante="subtitulo">{t.destinoPregunta}</Texto>
            <View style={{ gap: espaciado.s }}>
              {destinos.map((destino) => {
                const marcado = destino.id === elegido;
                return (
                  <Pressable
                    key={destino.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: marcado }}
                    disabled={ocupado}
                    onPress={() => setElegido(destino.id)}
                    style={{
                      minHeight: 48,
                      borderWidth: marcado ? 2 : 1,
                      borderColor: marcado ? paleta.primario : paleta.borde,
                      borderRadius: radios.s,
                      padding: espaciado.m,
                      gap: espaciado.xs,
                      backgroundColor: paleta.superficie,
                    }}
                  >
                    <Texto variante="subtitulo">{destino.nombre}</Texto>
                    <Texto variante="pequeno" color="textoSuave">
                      {interpolar(t.destinoResumen, {
                        trayecto: destino.trayectoMin,
                        colchon: destino.colchonMin,
                      })}
                    </Texto>
                  </Pressable>
                );
              })}
            </View>
            <Boton
              titulo={t.destinoAnadir}
              variante="secundario"
              onPress={abrirFormulario}
              deshabilitado={ocupado}
            />
            <Boton
              titulo={textos.general.siguiente}
              deshabilitado={elegido === null || ocupado}
              onPress={() => {
                if (elegido !== null) {
                  despachar({ tipo: 'fijarDestino', destinoId: elegido });
                  router.push('/plan/tareas' as never);
                }
              }}
            />
          </>
        ) : null}

        {estado === 'listo' && vista === 'formulario' ? (
          <>
            {sinDestinos ? <Texto variante="subtitulo">{t.destinoVacio}</Texto> : null}
            <Texto variante="subtitulo">{textos.ajustes.destinoNuevo}</Texto>
            <View style={{ gap: espaciado.xs }}>
              <Texto variante="subtitulo">{textos.ajustes.destinoNombre}</Texto>
              <TextInput
                accessibilityLabel={textos.ajustes.destinoNombre}
                value={nombre}
                onChangeText={(texto) => {
                  setNombre(texto);
                  setErrores((e) => ({ ...e, nombre: undefined }));
                  setAviso(null);
                }}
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
              {errores.nombre ? (
                <Texto variante="pequeno" color="error">
                  {textos.ajustes.errorNombreVacio}
                </Texto>
              ) : null}
            </View>

            <CampoMinutos
              etiqueta={textos.ajustes.destinoTrayecto}
              valor={trayecto}
              onCambio={(texto) => {
                setTrayecto(texto);
                setErrores((e) => ({ ...e, trayectoMin: undefined }));
                setAviso(null);
              }}
              rango={RANGOS.trayectoMin}
              error={
                errores.trayectoMin
                  ? textoErrorMinutos(errores.trayectoMin, RANGOS.trayectoMin)
                  : undefined
              }
            />
            <Texto variante="pequeno" color="textoSuave">
              {textos.ajustes.destinoTrayectoAyuda}
            </Texto>

            <CampoMinutos
              etiqueta={textos.ajustes.destinoColchon}
              valor={colchon}
              onCambio={(texto) => {
                setColchon(texto);
                setErrores((e) => ({ ...e, colchonMin: undefined }));
                setAviso(null);
              }}
              rango={RANGOS.colchonMin}
              error={
                errores.colchonMin
                  ? textoErrorMinutos(errores.colchonMin, RANGOS.colchonMin)
                  : undefined
              }
            />
            <Texto variante="pequeno" color="textoSuave">
              {textos.ajustes.destinoColchonAyuda}
            </Texto>

            <Boton
              titulo={t.destinoGuardarYElegir}
              deshabilitado={ocupado}
              onPress={guardarYElegir}
            />
            {sinDestinos ? null : (
              <Boton
                titulo={textos.general.cancelar}
                variante="secundario"
                deshabilitado={ocupado}
                onPress={cancelarFormulario}
              />
            )}
          </>
        ) : null}

        {estado === 'listo' ? botonSinTrayecto : null}
        {estado === 'listo' ? (
          <Texto variante="pequeno" color="textoSuave">
            {t.destinoSinTrayectoAyuda}
          </Texto>
        ) : null}
        {aviso ? <Texto color="error">{aviso}</Texto> : null}
      </ScrollView>
    </Pantalla>
  );
}
