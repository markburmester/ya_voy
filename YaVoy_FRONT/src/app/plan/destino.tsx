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
import { buscarDestinoEnCasa, DESTINO_EN_CASA } from '@/calculo/pasoDestino';
import { Boton } from '@/componentes/Boton';
import { CampoTexto } from '@/componentes/CampoTexto';
import { Contenido } from '@/componentes/Contenido';
import { Encabezado } from '@/componentes/Encabezado';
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
type ErroresDestino = {
  nombre?: ErrorNombre;
  trayectoMin?: ErrorMinutos;
  colchonMin?: ErrorMinutos;
};

const COLCHON_INICIAL = String(COLCHON_POR_DEFECTO_MIN);

export default function PasoDestino() {
  const { espaciado, paleta } = useTema();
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

  function irAlSiguiente(destinoId: number, lista: Destino[]) {
    setDestinos(lista);
    setElegido(destinoId);
    setVista('lista');
    despachar({ tipo: 'fijarDestino', destinoId });
    router.push('/plan/tareas');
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

  return (
    <Pantalla>
      <Contenido>
        <Encabezado
          alVolver={volver}
          paso={{ actual: 2, total: 4 }}
          antetitulo={t.destinoTitulo}
          titulo={t.destinoPregunta}
        />

        {estado === 'errorCarga' ? <Mensaje texto={t.destinoErrorCargar} /> : null}

        {estado === 'listo' && vista === 'lista' ? (
          <>
            <View style={{ gap: espaciado.s }}>
              {destinos.map((destino) => (
                <Opcion
                  key={destino.id}
                  titulo={destino.nombre}
                  detalle={interpolar(t.destinoResumen, {
                    trayecto: destino.trayectoMin,
                    colchon: destino.colchonMin,
                  })}
                  marcada={destino.id === elegido}
                  deshabilitada={ocupado}
                  onPress={() => setElegido(destino.id)}
                />
              ))}
              <Boton
                titulo={`+ ${t.destinoAnadir}`}
                variante="texto"
                onPress={abrirFormulario}
                deshabilitado={ocupado}
              />
            </View>
            <Boton
              titulo={textos.general.siguiente}
              deshabilitado={elegido === null || ocupado}
              onPress={() => {
                if (elegido !== null) {
                  despachar({ tipo: 'fijarDestino', destinoId: elegido });
                  router.push('/plan/tareas');
                }
              }}
            />
          </>
        ) : null}

        {estado === 'listo' && vista === 'formulario' ? (
          <Tarjeta style={{ gap: espaciado.l, padding: espaciado.l }}>
            <View style={{ gap: espaciado.xs }}>
              <Texto variante="subtitulo">{textos.ajustes.destinoNuevo}</Texto>
              {sinDestinos ? <Texto color="textoSuave">{t.destinoVacio}</Texto> : null}
            </View>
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

            <View style={{ gap: espaciado.xs }}>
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
            </View>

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
              <Texto variante="pequeno" color="textoSuave">
                {textos.ajustes.destinoColchonAyuda}
              </Texto>
            </View>

            <View style={{ gap: espaciado.s }}>
              <Boton
                titulo={t.destinoGuardarYElegir}
                deshabilitado={ocupado}
                onPress={guardarYElegir}
              />
              {sinDestinos ? null : (
                <Boton
                  titulo={textos.general.cancelar}
                  variante="contorno"
                  deshabilitado={ocupado}
                  onPress={cancelarFormulario}
                />
              )}
            </View>
          </Tarjeta>
        ) : null}

        {aviso ? <Mensaje texto={aviso} /> : null}

        {estado === 'listo' ? (
          <View style={{ gap: espaciado.s, alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: espaciado.s, alignSelf: 'stretch' }}>
              <View style={{ flex: 1, height: 1, backgroundColor: paleta.borde }} />
              <Texto variante="etiqueta">{t.destinoO}</Texto>
              <View style={{ flex: 1, height: 1, backgroundColor: paleta.borde }} />
            </View>
            <View style={{ alignSelf: 'stretch' }}>
              <Boton
                variante="contorno"
                titulo={t.destinoSinTrayecto}
                deshabilitado={ocupado}
                onPress={sinTrayecto}
              />
            </View>
            <Texto variante="pequeno" color="textoSuave" style={{ textAlign: 'center' }}>
              {t.destinoSinTrayectoAyuda}
            </Texto>
          </View>
        ) : null}
      </Contenido>
    </Pantalla>
  );
}
