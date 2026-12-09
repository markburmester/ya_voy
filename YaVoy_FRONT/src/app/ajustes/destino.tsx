import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, TextInput, View } from "react-native";

import {
  COLCHON_POR_DEFECTO_MIN,
  type ErrorMinutos,
  type ErrorNombre,
  RANGOS,
  validarDestino,
} from "@/calculo/ajustes";
import { Boton } from "@/componentes/Boton";
import { CampoMinutos, textoErrorMinutos } from "@/componentes/CampoMinutos";
import { Pantalla } from "@/componentes/Pantalla";
import { Texto } from "@/componentes/Texto";
import { abrirBase } from "@/datos/abrirBase";
import { crearRepositorio } from "@/datos/repositorio";
import { textos } from "@/tema/textos";
import { useTema } from "@/tema/useTema";

type Estado = "cargando" | "noExiste" | "listo";
type ErroresDestino = {
  nombre?: ErrorNombre;
  trayectoMin?: ErrorMinutos;
  colchonMin?: ErrorMinutos;
};

export default function FormularioDestino() {
  const { espaciado, paleta, radios, tipografia } = useTema();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const idEditado = id === undefined ? null : Number(id);

  const [estado, setEstado] = useState<Estado>("cargando");
  const [nombre, setNombre] = useState("");
  const [trayecto, setTrayecto] = useState("");
  const [colchon, setColchon] = useState(String(COLCHON_POR_DEFECTO_MIN));
  const [errores, setErrores] = useState<ErroresDestino>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let vigente = true;
    async function cargar() {
      if (idEditado === null) {
        setEstado("listo");
        return;
      }
      try {
        const repo = crearRepositorio(await abrirBase());
        const destino = Number.isInteger(idEditado) ? await repo.destinos.obtener(idEditado) : null;
        // obtener también devuelve los archivados: se consideran inexistentes si no salen en listar.
        const activo =
          destino !== null && (await repo.destinos.listar()).some((d) => d.id === destino.id);
        if (!vigente) {
          return;
        }
        if (!destino || !activo) {
          setEstado("noExiste");
          return;
        }
        setNombre(destino.nombre);
        setTrayecto(String(destino.trayectoMin));
        setColchon(String(destino.colchonMin));
        setEstado("listo");
      } catch (error) {
        console.error(error);
        if (vigente) {
          setAviso(textos.ajustes.destinoErrorCargar);
          setEstado("listo");
        }
      }
    }
    cargar();
    return () => {
      vigente = false;
    };
  }, [idEditado]);

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/ajustes");
    }
  }

  async function guardar() {
    const resultado = validarDestino({ nombre, trayecto, colchon });
    if (!resultado.ok) {
      setErrores(resultado.errores);
      setAviso(null);
      return;
    }
    setErrores({});
    setGuardando(true);
    try {
      const repo = crearRepositorio(await abrirBase());
      if (idEditado === null) {
        await repo.destinos.crear(resultado.destino);
      } else {
        await repo.destinos.actualizar(idEditado, resultado.destino);
      }
      volver();
    } catch (error) {
      console.error(error);
      setAviso(textos.ajustes.destinoErrorGuardar);
      setGuardando(false);
    }
  }

  const titulo = idEditado === null ? textos.ajustes.destinoNuevo : textos.ajustes.destinoEditar;

  return (
    <Pantalla>
      <ScrollView contentContainerStyle={{ padding: espaciado.l, gap: espaciado.l }}>
        <View style={{ alignItems: "flex-start" }}>
          <Boton variante="secundario" titulo={textos.general.atras} onPress={volver} />
        </View>

        {estado === "noExiste" ? (
          <Texto variante="subtitulo">{textos.ajustes.destinoNoExiste}</Texto>
        ) : null}

        {estado === "listo" ? (
          <>
            <Texto variante="titulo">{titulo}</Texto>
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

            {aviso ? <Texto color="error">{aviso}</Texto> : null}
            <Boton
              titulo={textos.general.guardar}
              deshabilitado={guardando}
              onPress={guardar}
            />
          </>
        ) : null}
      </ScrollView>
    </Pantalla>
  );
}
