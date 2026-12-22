import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { useBorrador } from '@/asistente/BorradorContexto';
import {
  COLCHON_POR_DEFECTO_MIN,
  type ErrorMinutos,
  type ErrorNombre,
  RANGOS,
  validarDestino,
} from '@/calculo/ajustes';
import { buscarDestinoEnCasa, DESTINO_EN_CASA, quitarDestinoEnCasa } from '@/calculo/pasoDestino';
import { Boton } from '@/componentes/Boton';
import { CampoTexto } from '@/componentes/CampoTexto';
import { Contenido } from '@/componentes/Contenido';
import { Encabezado } from '@/componentes/Encabezado';
import { IconoMas } from '@/componentes/IconoMas';
import { Mensaje } from '@/componentes/Mensaje';
import { Opcion } from '@/componentes/Opcion';
import { Tarjeta } from '@/componentes/Tarjeta';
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
type Eleccion = number | 'casa' | null;
type ErroresDestino = {
  nombre?: ErrorNombre;
  trayectoMin?: ErrorMinutos;
  colchonMin?: ErrorMinutos;
};

const COLCHON_INICIAL = String(COLCHON_POR_DEFECTO_MIN);

export default function PasoDestino() {
  const { espaciado } = useTema();
  const router = useRouter();
  const { borrador, despachar } = useBorrador();
  const t = textos.asistente;

  const [estado, setEstado] = useState<Estado>('cargando');
  const [destinos, setDestinos] = useState<Destino[]>([]);
  const [vista, setVista] = useState<Vista>('lista');
  const [elegido, setElegido] = useState<Eleccion>(null);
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
        const casa = buscarDestinoEnCasa(lista);
        const resto = quitarDestinoEnCasa(lista);
        const previo = borrador.destinoId;
        setDestinos(resto);
        setElegido(
          previo !== null && casa?.id === previo
            ? 'casa'
            : resto.some((d) => d.id === previo)
              ? previo
              : null,
        );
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
    // Solo al montar: el destino del borrador sirve de elección inicial.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  function irAlSiguiente(destinoId: number, lista: Destino[]) {
    setDestinos(quitarDestinoEnCasa(lista));
    setElegido(buscarDestinoEnCasa(lista)?.id === destinoId ? 'casa' : destinoId);
    setVista('lista');
    despachar({ tipo: 'fijarDestino', destinoId });
    router.push('/plan/tareas');
  }

  async function elegirEnCasa() {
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

  function siguiente() {
    if (elegido === 'casa') {
      elegirEnCasa();
    } else if (elegido !== null) {
      despachar({ tipo: 'fijarDestino', destinoId: elegido });
      router.push('/plan/tareas');
    }
  }

  return (
    <Pantalla>
      <Contenido>
        <Encabezado
          alVolver={volver}
          paso={{ actual: 2, total: 4 }}
          antetitulo={"\u00A0"}
          titulo={t.destinoPregunta}
        />

        {estado === 'errorCarga' ? <Mensaje texto={t.destinoErrorCargar} /> : null}

        {estado === 'listo' && vista === 'lista' ? (
          <>
            <View style={{ gap: espaciado.s }}>
              <Opcion
                titulo={t.destinoEnCasa}
                marcada={elegido === 'casa'}
                atenuada={elegido !== null && elegido !== 'casa'}
                deshabilitada={ocupado}
                onPress={() => setElegido('casa')}
              />
              {destinos.map((destino) => (
                <Opcion
                  key={destino.id}
                  titulo={destino.nombre}
                  detalle={interpolar(t.destinoResumen, {
                    trayecto: destino.trayectoMin,
                    colchon: destino.colchonMin,
                  })}
                  marcada={destino.id === elegido}
                  atenuada={elegido !== null && destino.id !== elegido}
                  deshabilitada={ocupado}
                  onPress={() => setElegido(destino.id)}
                />
              ))}
            </View>
            <View style={{ gap: espaciado.s }}>
              <Boton
                titulo={t.destinoNuevo}
                variante="contorno"
                icono={<IconoMas />}
                onPress={abrirFormulario}
                deshabilitado={ocupado}
              />
              <Boton
                titulo={textos.general.siguiente}
                alto
                deshabilitado={elegido === null || ocupado}
                onPress={siguiente}
              />
            </View>
          </>
        ) : null}

        {estado === 'listo' && vista === 'formulario' ? (
          <Tarjeta tono="marcada" style={{ gap: espaciado.l, padding: espaciado.l }}>
            <Texto variante="subtitulo">{textos.ajustes.destinoNuevo}</Texto>
            <CampoTexto
              etiqueta={textos.ajustes.destinoNombre}
              valor={nombre}
              onCambio={(texto) => {
                setNombre(texto);
                setErrores((e) => ({ ...e, nombre: undefined }));
                setAviso(null);
              }}
              error={errores.nombre ? textos.ajustes.errorNombreVacio : undefined}
            />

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

            <View style={{ gap: espaciado.xs }}>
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
              <Texto variante="pequeno" color="texto">
                {textos.ajustes.destinoColchonAyuda}
              </Texto>
            </View>

            <Boton
              titulo={textos.general.cancelar}
              variante="rojo"
              deshabilitado={ocupado}
              onPress={cancelarFormulario}
            />
          </Tarjeta>
        ) : null}

        {estado === 'listo' && vista === 'formulario' ? (
          <Boton
            titulo={textos.general.siguiente}
            alto
            deshabilitado={ocupado}
            onPress={guardarYElegir}
          />
        ) : null}

        {aviso ? <Mensaje texto={aviso} /> : null}
      </Contenido>
    </Pantalla>
  );
}
