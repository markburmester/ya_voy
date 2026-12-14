import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, TextInput, View } from "react-native";

import { NUM_MEDICIONES } from "@/calculo/estimacion";
import { MINUTOS_MAX, MINUTOS_MIN } from "@/calculo/minutosOnboarding";
import { armarFilasPerfil, type FilaPerfil, validarEdicion } from "@/calculo/perfil";
import { Boton } from "@/componentes/Boton";
import { CampoMinutos } from "@/componentes/CampoMinutos";
import { Pantalla } from "@/componentes/Pantalla";
import { Texto } from "@/componentes/Texto";
import { abrirBase } from "@/datos/abrirBase";
import { crearRepositorio } from "@/datos/repositorio";
import type { Medicion } from "@/datos/tipos";
import { textoDiferencia } from "@/tema/textosDiferencia";
import { interpolar, textos } from "@/tema/textos";
import { useTema } from "@/tema/useTema";

type ErrorEdicion = "nombreVacio" | "minutosInvalidos";

async function cargarFilas(): Promise<FilaPerfil[]> {
  const repo = crearRepositorio(await abrirBase());
  const tareas = await repo.tareas.listar();
  const medicionesPorTarea = new Map<number, Medicion[]>();
  for (const tarea of tareas) {
    medicionesPorTarea.set(tarea.id, await repo.mediciones.ultimas(tarea.id, NUM_MEDICIONES));
  }
  return armarFilasPerfil(tareas, medicionesPorTarea);
}

export default function Perfil() {
  const { espaciado, paleta, radios, tipografia } = useTema();
  const router = useRouter();
  const [filas, setFilas] = useState<FilaPerfil[] | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nombreEdit, setNombreEdit] = useState("");
  const [minutosEdit, setMinutosEdit] = useState("");
  const [errorEdit, setErrorEdit] = useState<ErrorEdicion | null>(null);
  const [confirmandoBorrar, setConfirmandoBorrar] = useState(false);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let vigente = true;
    cargarFilas()
      .then((lista) => {
        if (vigente) {
          setFilas(lista);
        }
      })
      .catch((error: unknown) => {
        console.error(error);
        if (vigente) {
          setAviso(textos.perfil.errorGuardar);
          setFilas([]);
        }
      });
    return () => {
      vigente = false;
    };
  }, []);

  async function recargar() {
    try {
      setFilas(await cargarFilas());
    } catch (error) {
      console.error(error);
      setAviso(textos.perfil.errorGuardar);
    }
  }

  function abrirEdicion(fila: FilaPerfil) {
    setEditandoId(fila.id);
    setNombreEdit(fila.nombre);
    setMinutosEdit(String(fila.estimacionMin));
    setErrorEdit(null);
    setConfirmandoBorrar(false);
    setAviso(null);
  }

  function cerrarEdicion() {
    setEditandoId(null);
    setErrorEdit(null);
    setConfirmandoBorrar(false);
  }

  async function guardar(fila: FilaPerfil) {
    const resultado = validarEdicion(nombreEdit, minutosEdit);
    if (!resultado.ok) {
      setErrorEdit(resultado.error);
      return;
    }
    setErrorEdit(null);
    setAviso(null);
    setGuardando(true);
    try {
      const repo = crearRepositorio(await abrirBase());
      if (resultado.valor.nombre !== fila.nombre) {
        await repo.tareas.renombrar(fila.id, resultado.valor.nombre);
      }
      if (resultado.valor.estimacionMin !== fila.estimacionMin) {
        await repo.tareas.fijarEstimacion(fila.id, resultado.valor.estimacionMin);
      }
      cerrarEdicion();
    } catch (error) {
      console.error(error);
      setAviso(textos.perfil.errorGuardar);
    }
    await recargar();
    setGuardando(false);
  }

  async function borrar(fila: FilaPerfil) {
    setAviso(null);
    setGuardando(true);
    try {
      const repo = crearRepositorio(await abrirBase());
      await repo.tareas.archivar(fila.id);
      cerrarEdicion();
    } catch (error) {
      console.error(error);
      setAviso(textos.perfil.errorGuardar);
    }
    await recargar();
    setGuardando(false);
  }

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  return (
    <Pantalla>
      <ScrollView contentContainerStyle={{ padding: espaciado.l, gap: espaciado.l }}>
        <View style={{ alignItems: "flex-start" }}>
          <Boton variante="secundario" titulo={textos.perfil.volver} onPress={volver} />
        </View>
        <Texto variante="titulo">{textos.perfil.titulo}</Texto>

        {filas && filas.length === 0 ? <Texto color="textoSuave">{textos.perfil.vacio}</Texto> : null}

        {(filas ?? []).map((fila) => {
          const editando = editandoId === fila.id;
          return (
            <View
              key={fila.id}
              style={{
                backgroundColor: paleta.superficie,
                borderRadius: radios.m,
                padding: espaciado.m,
                gap: espaciado.s,
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: espaciado.s }}>
                <View style={{ flex: 1, gap: espaciado.xs }}>
                  <Texto variante="subtitulo">{fila.nombre}</Texto>
                  {fila.predefinida ? (
                    <Texto variante="pequeno" color="textoSuave">
                      {textos.perfil.predefinida}
                    </Texto>
                  ) : null}
                </View>
                <View style={{ alignItems: "flex-end", gap: espaciado.xs }}>
                  <Texto variante="subtitulo">
                    {interpolar(textos.perfil.minutos, { n: fila.pesimistaMin })}
                  </Texto>
                  {fila.diferencia ? (
                    <Texto variante="pequeno" color="textoSuave">
                      {textoDiferencia(fila.diferencia)}
                    </Texto>
                  ) : null}
                </View>
              </View>

              {editando ? (
                <View style={{ gap: espaciado.m }}>
                  <View style={{ gap: espaciado.xs }}>
                    <Texto variante="subtitulo">{textos.perfil.nombre}</Texto>
                    <TextInput
                      accessibilityLabel={textos.perfil.nombre}
                      value={nombreEdit}
                      onChangeText={(texto) => {
                        setNombreEdit(texto);
                        setErrorEdit(null);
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
                    {errorEdit === "nombreVacio" ? (
                      <Texto variante="pequeno" color="error">
                        {textos.perfil.errorNombre}
                      </Texto>
                    ) : null}
                  </View>

                  <CampoMinutos
                    etiqueta={textos.perfil.estimacion}
                    valor={minutosEdit}
                    onCambio={(texto) => {
                      setMinutosEdit(texto);
                      setErrorEdit(null);
                    }}
                    rango={{ minimo: MINUTOS_MIN, maximo: MINUTOS_MAX }}
                    error={
                      errorEdit === "minutosInvalidos"
                        ? interpolar(textos.perfil.errorMinutos, {
                            minimo: MINUTOS_MIN,
                            maximo: MINUTOS_MAX,
                          })
                        : undefined
                    }
                  />

                  {confirmandoBorrar ? (
                    <View style={{ gap: espaciado.s }}>
                      <Texto>{interpolar(textos.perfil.confirmarBorrar, { nombre: fila.nombre })}</Texto>
                      <Texto variante="pequeno" color="textoSuave">
                        {textos.perfil.avisoBorrar}
                      </Texto>
                      <Boton
                        titulo={textos.general.borrar}
                        deshabilitado={guardando}
                        onPress={() => borrar(fila)}
                      />
                      <Boton
                        variante="secundario"
                        titulo={textos.general.cancelar}
                        onPress={() => setConfirmandoBorrar(false)}
                      />
                    </View>
                  ) : (
                    <View style={{ gap: espaciado.s }}>
                      <Boton
                        titulo={textos.general.guardar}
                        deshabilitado={guardando}
                        onPress={() => guardar(fila)}
                      />
                      <Boton
                        variante="secundario"
                        titulo={textos.general.cancelar}
                        onPress={cerrarEdicion}
                      />
                      {fila.predefinida ? null : (
                        <Boton
                          variante="secundario"
                          titulo={textos.general.borrar}
                          deshabilitado={guardando}
                          onPress={() => setConfirmandoBorrar(true)}
                        />
                      )}
                    </View>
                  )}
                </View>
              ) : (
                <View style={{ alignItems: "flex-start" }}>
                  <Boton
                    variante="secundario"
                    titulo={textos.perfil.editar}
                    onPress={() => abrirEdicion(fila)}
                  />
                </View>
              )}
            </View>
          );
        })}

        {aviso ? <Texto color="error">{aviso}</Texto> : null}
      </ScrollView>
    </Pantalla>
  );
}
