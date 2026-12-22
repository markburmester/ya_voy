import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import {
  COLCHON_POR_DEFECTO_MIN,
  type ErrorMinutos,
  type ErrorNombre,
  RANGOS,
  validarDestino,
} from "@/calculo/ajustes";
import { Boton } from "@/componentes/Boton";
import { CampoTexto } from "@/componentes/CampoTexto";
import { Contenido } from "@/componentes/Contenido";
import { Encabezado } from "@/componentes/Encabezado";
import { Mensaje } from "@/componentes/Mensaje";
import { Tarjeta } from "@/componentes/Tarjeta";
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
  const { espaciado } = useTema();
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
      router.replace("/perfil");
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
      <Contenido>
        <Encabezado alVolver={volver} titulo={estado === "listo" ? titulo : undefined} />

        {estado === "noExiste" ? <Mensaje texto={textos.ajustes.destinoNoExiste} /> : null}

        {estado === "listo" ? (
          <>
            <Tarjeta tono="marcada" style={{ gap: espaciado.l, padding: espaciado.l }}>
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
            </Tarjeta>

            {aviso ? <Mensaje texto={aviso} /> : null}
            <Boton titulo={textos.general.guardar} deshabilitado={guardando} onPress={guardar} />
          </>
        ) : null}
      </Contenido>
    </Pantalla>
  );
}
