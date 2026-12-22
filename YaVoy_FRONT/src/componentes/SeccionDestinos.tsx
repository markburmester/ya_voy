import { useFocusEffect, useRouter } from "expo-router";
import { type JSX, useCallback, useState } from "react";
import { Alert, Platform, Pressable, View } from "react-native";

import {
  COLCHON_POR_DEFECTO_MIN,
  type ErrorMinutos,
  type ErrorNombre,
  RANGOS,
  validarDestino,
} from "@/calculo/ajustes";
import { quitarDestinoEnCasa } from "@/calculo/pasoDestino";
import { Boton } from "@/componentes/Boton";
import { CampoMinutos, textoErrorMinutos } from "@/componentes/CampoMinutos";
import { CampoTexto } from "@/componentes/CampoTexto";
import { IconoMas } from "@/componentes/IconoMas";
import { Mensaje } from "@/componentes/Mensaje";
import { Tarjeta } from "@/componentes/Tarjeta";
import { Texto } from "@/componentes/Texto";
import { TituloSeccion } from "@/componentes/TituloSeccion";
import { abrirBase } from "@/datos/abrirBase";
import { crearRepositorio } from "@/datos/repositorio";
import type { Destino } from "@/datos/tipos";
import { interpolar, textos } from "@/tema/textos";
import { useTema } from "@/tema/useTema";

type ErroresDestino = {
  nombre?: ErrorNombre;
  trayectoMin?: ErrorMinutos;
  colchonMin?: ErrorMinutos;
};

const COLCHON_INICIAL = String(COLCHON_POR_DEFECTO_MIN);

function confirmar(mensaje: string): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(window.confirm(mensaje));
  }
  return new Promise((resolver) => {
    Alert.alert(
      mensaje,
      undefined,
      [
        { text: textos.general.cancelar, style: "cancel", onPress: () => resolver(false) },
        { text: textos.general.borrar, style: "destructive", onPress: () => resolver(true) },
      ],
      { cancelable: true, onDismiss: () => resolver(false) },
    );
  });
}

export function SeccionDestinos(): JSX.Element {
  const { espaciado } = useTema();
  const router = useRouter();
  const [destinos, setDestinos] = useState<Destino[] | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [alta, setAlta] = useState(false);
  const [nombre, setNombre] = useState("");
  const [trayecto, setTrayecto] = useState("");
  const [colchon, setColchon] = useState(COLCHON_INICIAL);
  const [errores, setErrores] = useState<ErroresDestino>({});
  const [guardando, setGuardando] = useState(false);

  // Los destinos se releen al recuperar el foco, para ver lo creado, editado o archivado.
  useFocusEffect(
    useCallback(() => {
      let vigente = true;
      async function cargar() {
        try {
          const repo = crearRepositorio(await abrirBase());
          const lista = await repo.destinos.listar();
          if (vigente) {
            setDestinos(quitarDestinoEnCasa(lista));
            setAviso(null);
          }
        } catch (error) {
          console.error(error);
          if (vigente) {
            setAviso(textos.ajustes.errorCargar);
          }
        }
      }
      cargar();
      return () => {
        vigente = false;
      };
    }, []),
  );

  async function borrar(destino: Destino) {
    const confirmado = await confirmar(interpolar(textos.ajustes.confirmarBorrar, { nombre: destino.nombre }));
    if (!confirmado) {
      return;
    }
    try {
      const repo = crearRepositorio(await abrirBase());
      await repo.destinos.archivar(destino.id);
      setDestinos(quitarDestinoEnCasa(await repo.destinos.listar()));
      setAviso(null);
    } catch (error) {
      console.error(error);
      setAviso(textos.ajustes.errorBorrar);
    }
  }

  function abrirAlta() {
    setNombre("");
    setTrayecto("");
    setColchon(COLCHON_INICIAL);
    setErrores({});
    setAviso(null);
    setAlta(true);
  }

  function cerrarAlta() {
    setErrores({});
    setAviso(null);
    setAlta(false);
  }

  async function crear() {
    const resultado = validarDestino({ nombre, trayecto, colchon });
    if (!resultado.ok) {
      setErrores(resultado.errores);
      setAviso(null);
      return;
    }
    setErrores({});
    setAviso(null);
    setGuardando(true);
    try {
      const repo = crearRepositorio(await abrirBase());
      await repo.destinos.crear(resultado.destino);
      setDestinos(quitarDestinoEnCasa(await repo.destinos.listar()));
      setAlta(false);
    } catch (error) {
      console.error(error);
      setAviso(textos.ajustes.destinoErrorGuardar);
    }
    setGuardando(false);
  }

  return (
    <View style={{ gap: espaciado.s }}>
      <TituloSeccion texto={textos.perfil.seccionDestinos} />
      {destinos && destinos.length === 0 ? <Mensaje tono="info" texto={textos.ajustes.vacio} /> : null}
      {(destinos ?? []).map((destino) => (
        <Tarjeta
          key={destino.id}
          tono="marcada"
          style={{ flexDirection: "row", alignItems: "center", gap: espaciado.s }}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/ajustes/destino", params: { id: String(destino.id) } })}
            style={({ pressed }) => ({ flex: 1, gap: 2, opacity: pressed ? 0.6 : 1 })}
          >
            <Texto variante="subtitulo">{destino.nombre}</Texto>
            <Texto variante="pequeno" color="texto">
              {interpolar(textos.ajustes.resumen, {
                trayecto: destino.trayectoMin,
                colchon: destino.colchonMin,
              })}
            </Texto>
          </Pressable>
          <Boton compacto variante="rojo" titulo={textos.ajustes.borrar} onPress={() => borrar(destino)} />
        </Tarjeta>
      ))}
      {alta ? (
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
                errores.trayectoMin ? textoErrorMinutos(errores.trayectoMin, RANGOS.trayectoMin) : undefined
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
                errores.colchonMin ? textoErrorMinutos(errores.colchonMin, RANGOS.colchonMin) : undefined
              }
            />
            <Texto variante="pequeno" color="textoSuave">
              {textos.ajustes.destinoColchonAyuda}
            </Texto>
          </View>
          {aviso ? <Mensaje texto={aviso} /> : null}
          <View style={{ gap: espaciado.s }}>
            <Boton titulo={textos.general.guardar} alto deshabilitado={guardando} onPress={crear} />
            <Boton
              variante="rojo"
              titulo={textos.general.cancelar}
              onPress={cerrarAlta}
              deshabilitado={guardando}
            />
          </View>
        </Tarjeta>
      ) : (
        <>
          {aviso ? <Mensaje texto={aviso} /> : null}
          <Boton variante="contorno" titulo={textos.ajustes.anadir} icono={<IconoMas />} onPress={abrirAlta} />
        </>
      )}
    </View>
  );
}
