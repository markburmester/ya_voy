import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, Platform, Pressable, View } from "react-native";

import { type ErrorMinutos, RANGOS, validarAjustes } from "@/calculo/ajustes";
import { Boton } from "@/componentes/Boton";
import { quitarDestinoEnCasa } from "@/calculo/pasoDestino";
import { Contenido } from "@/componentes/Contenido";
import { Encabezado } from "@/componentes/Encabezado";
import { Mensaje } from "@/componentes/Mensaje";
import { Tarjeta } from "@/componentes/Tarjeta";
import { CampoMinutos, textoErrorMinutos } from "@/componentes/CampoMinutos";
import { Pantalla } from "@/componentes/Pantalla";
import { Texto } from "@/componentes/Texto";
import { abrirBase } from "@/datos/abrirBase";
import { crearRepositorio } from "@/datos/repositorio";
import type { Destino } from "@/datos/tipos";
import { interpolar, textos } from "@/tema/textos";
import { useTema } from "@/tema/useTema";

type ErroresAjustes = { margenMin?: ErrorMinutos; preavisoMin?: ErrorMinutos };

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

export default function Ajustes() {
  const { espaciado } = useTema();
  const router = useRouter();
  const [margen, setMargen] = useState("");
  const [preaviso, setPreaviso] = useState("");
  const [errores, setErrores] = useState<ErroresAjustes>({});
  const [avisoAjustes, setAvisoAjustes] = useState<string | null>(null);
  const [destinos, setDestinos] = useState<Destino[] | null>(null);
  const [avisoDestinos, setAvisoDestinos] = useState<string | null>(null);

  // Margen y preaviso se leen solo al abrir: al volver de un destino no deben pisar lo escrito sin guardar.
  useEffect(() => {
    let vigente = true;
    async function cargarAjustes() {
      try {
        const repo = crearRepositorio(await abrirBase());
        const ajustes = await repo.ajustes.leer();
        if (vigente) {
          setMargen(String(ajustes.margenMin));
          setPreaviso(String(ajustes.preavisoMin));
        }
      } catch (error) {
        console.error(error);
        if (vigente) {
          setAvisoAjustes(textos.ajustes.errorCargar);
        }
      }
    }
    cargarAjustes();
    return () => {
      vigente = false;
    };
  }, []);

  // Los destinos se releen al recuperar el foco, para ver lo creado, editado o archivado.
  useFocusEffect(
    useCallback(() => {
      let vigente = true;
      async function cargarDestinos() {
        try {
          const repo = crearRepositorio(await abrirBase());
          const lista = await repo.destinos.listar();
          if (vigente) {
            setDestinos(quitarDestinoEnCasa(lista));
            setAvisoDestinos(null);
          }
        } catch (error) {
          console.error(error);
          if (vigente) {
            setAvisoDestinos(textos.ajustes.errorCargar);
          }
        }
      }
      cargarDestinos();
      return () => {
        vigente = false;
      };
    }, []),
  );

  function cambiarMargen(texto: string) {
    setMargen(texto);
    setErrores((e) => ({ ...e, margenMin: undefined }));
    setAvisoAjustes(null);
  }

  function cambiarPreaviso(texto: string) {
    setPreaviso(texto);
    setErrores((e) => ({ ...e, preavisoMin: undefined }));
    setAvisoAjustes(null);
  }

  async function guardarAjustes() {
    const resultado = validarAjustes({ margen, preaviso });
    if (!resultado.ok) {
      setErrores(resultado.errores);
      setAvisoAjustes(null);
      return;
    }
    setErrores({});
    try {
      const repo = crearRepositorio(await abrirBase());
      const guardados = await repo.ajustes.guardar(resultado.ajustes);
      setMargen(String(guardados.margenMin));
      setPreaviso(String(guardados.preavisoMin));
      setAvisoAjustes(textos.ajustes.guardado);
    } catch (error) {
      console.error(error);
      setAvisoAjustes(textos.ajustes.errorGuardar);
    }
  }

  async function borrarDestino(destino: Destino) {
    const confirmado = await confirmar(
      interpolar(textos.ajustes.confirmarBorrar, { nombre: destino.nombre }),
    );
    if (!confirmado) {
      return;
    }
    try {
      const repo = crearRepositorio(await abrirBase());
      await repo.destinos.archivar(destino.id);
      setDestinos(quitarDestinoEnCasa(await repo.destinos.listar()));
      setAvisoDestinos(null);
    } catch (error) {
      console.error(error);
      setAvisoDestinos(textos.ajustes.errorBorrar);
    }
  }

  return (
    <Pantalla>
      <Contenido>
        <Encabezado
          alVolver={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          titulo={textos.ajustes.titulo}
        />

        <Tarjeta style={{ gap: espaciado.l, padding: espaciado.l }}>
          <View style={{ gap: espaciado.xs }}>
            <CampoMinutos
              etiqueta={textos.ajustes.margen}
              valor={margen}
              onCambio={cambiarMargen}
              rango={RANGOS.margenMin}
              error={errores.margenMin ? textoErrorMinutos(errores.margenMin, RANGOS.margenMin) : undefined}
            />
            <Texto variante="pequeno" color="textoSuave">
              {textos.ajustes.margenAyuda}
            </Texto>
          </View>
          <View style={{ gap: espaciado.xs }}>
            <CampoMinutos
              etiqueta={textos.ajustes.preaviso}
              valor={preaviso}
              onCambio={cambiarPreaviso}
              rango={RANGOS.preavisoMin}
              error={
                errores.preavisoMin ? textoErrorMinutos(errores.preavisoMin, RANGOS.preavisoMin) : undefined
              }
            />
            <Texto variante="pequeno" color="textoSuave">
              {textos.ajustes.preavisoAyuda}
            </Texto>
          </View>
          {avisoAjustes ? (
            <Mensaje tono={avisoAjustes === textos.ajustes.guardado ? "info" : "error"} texto={avisoAjustes} />
          ) : null}
          <Boton titulo={textos.general.guardar} onPress={guardarAjustes} />
        </Tarjeta>

        <View style={{ gap: espaciado.s }}>
          <Texto variante="etiqueta">{textos.ajustes.destinos}</Texto>
          {destinos && destinos.length === 0 ? (
            <Mensaje tono="info" texto={textos.ajustes.vacio} />
          ) : null}
          {(destinos ?? []).map((destino) => (
            <Tarjeta key={destino.id} style={{ flexDirection: "row", alignItems: "center", gap: espaciado.s }}>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: "/ajustes/destino", params: { id: String(destino.id) } })
                }
                style={({ pressed }) => ({ flex: 1, gap: 2, opacity: pressed ? 0.6 : 1 })}
              >
                <Texto variante="subtitulo">{destino.nombre}</Texto>
                <Texto variante="pequeno" color="textoSuave">
                  {interpolar(textos.ajustes.resumen, {
                    trayecto: destino.trayectoMin,
                    colchon: destino.colchonMin,
                  })}
                </Texto>
              </Pressable>
              <Boton
                compacto
                variante="peligro"
                titulo={textos.ajustes.borrar}
                onPress={() => borrarDestino(destino)}
              />
            </Tarjeta>
          ))}
          {avisoDestinos ? <Mensaje texto={avisoDestinos} /> : null}
          <Boton
            variante="texto"
            titulo={`+ ${textos.ajustes.anadir}`}
            onPress={() => router.push("/ajustes/destino")}
          />
        </View>
      </Contenido>
    </Pantalla>
  );
}
