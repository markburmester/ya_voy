import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { NUM_MEDICIONES } from "@/calculo/estimacion";
import { MINUTOS_MAX, MINUTOS_MIN } from "@/calculo/minutosOnboarding";
import { armarFilasPerfil, type FilaPerfil, validarEdicion } from "@/calculo/perfil";
import { Boton } from "@/componentes/Boton";
import { CampoTexto } from "@/componentes/CampoTexto";
import { Contenido } from "@/componentes/Contenido";
import { Encabezado } from "@/componentes/Encabezado";
import { Mensaje } from "@/componentes/Mensaje";
import { Tarjeta } from "@/componentes/Tarjeta";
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
  const { espaciado, paleta, radios } = useTema();
  const router = useRouter();
  const [filas, setFilas] = useState<FilaPerfil[] | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nombreEdit, setNombreEdit] = useState("");
  const [minutosEdit, setMinutosEdit] = useState("");
  const [errorEdit, setErrorEdit] = useState<ErrorEdicion | null>(null);
  const [confirmandoBorrar, setConfirmandoBorrar] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [alta, setAlta] = useState(false);
  const [nombreAlta, setNombreAlta] = useState("");
  const [minutosAlta, setMinutosAlta] = useState("");
  const [errorAlta, setErrorAlta] = useState<ErrorEdicion | null>(null);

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
    cerrarAlta();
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

  function abrirAlta() {
    cerrarEdicion();
    setAviso(null);
    setAlta(true);
  }

  function cerrarAlta() {
    setAlta(false);
    setNombreAlta("");
    setMinutosAlta("");
    setErrorAlta(null);
  }

  async function crear() {
    const resultado = validarEdicion(nombreAlta, minutosAlta);
    if (!resultado.ok) {
      setErrorAlta(resultado.error);
      return;
    }
    setErrorAlta(null);
    setAviso(null);
    setGuardando(true);
    try {
      const repo = crearRepositorio(await abrirBase());
      await repo.tareas.crear({
        nombre: resultado.valor.nombre,
        estimacionMin: resultado.valor.estimacionMin,
      });
      cerrarAlta();
      await recargar();
    } catch (error) {
      // El formulario sigue abierto con lo escrito para poder reintentar.
      console.error(error);
      setAviso(textos.perfil.errorGuardar);
    }
    setGuardando(false);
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
      <Contenido>
        <Encabezado alVolver={volver} textoVolver={textos.perfil.volver} titulo={textos.perfil.titulo} />

        {filas && filas.length === 0 ? <Mensaje tono="info" texto={textos.perfil.vacio} /> : null}

        <View style={{ gap: espaciado.s }}>
          {(filas ?? []).map((fila) => {
            const editando = editandoId === fila.id;
            return (
              <Tarjeta key={fila.id} tono={editando ? "marcada" : "normal"} style={{ gap: espaciado.m }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: espaciado.s }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Texto variante="subtitulo">{fila.nombre}</Texto>
                    {fila.diferencia ? (
                      <Texto variante="pequeno" color="textoSuave">
                        {textoDiferencia(fila.diferencia)}
                      </Texto>
                    ) : fila.predefinida ? (
                      <Texto variante="pequeno" color="textoSuave">
                        {textos.perfil.predefinida}
                      </Texto>
                    ) : null}
                  </View>
                  <Texto variante="subtitulo" color="enfasis" style={{ fontVariant: ["tabular-nums"] }}>
                    {interpolar(textos.perfil.minutos, { n: fila.pesimistaMin })}
                  </Texto>
                  {editando ? null : (
                    <Boton
                      compacto
                      variante="secundario"
                      titulo={textos.perfil.editar}
                      onPress={() => abrirEdicion(fila)}
                    />
                  )}
                </View>

                {editando ? (
                  <View style={{ gap: espaciado.l }}>
                    <CampoTexto
                      etiqueta={textos.perfil.nombre}
                      valor={nombreEdit}
                      onCambio={(texto) => {
                        setNombreEdit(texto);
                        setErrorEdit(null);
                      }}
                      error={errorEdit === "nombreVacio" ? textos.perfil.errorNombre : undefined}
                    />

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
                      <View style={{ gap: espaciado.m, backgroundColor: paleta.errorSuave, borderRadius: radios.esquina, padding: espaciado.m }}>
                        <View style={{ gap: espaciado.xs }}>
                          <Texto style={{ fontWeight: "700" }}>
                            {interpolar(textos.perfil.confirmarBorrar, { nombre: fila.nombre })}
                          </Texto>
                          <Texto variante="pequeno" color="textoSuave">
                            {textos.perfil.avisoBorrar}
                          </Texto>
                        </View>
                        <View style={{ flexDirection: "row", gap: espaciado.s }}>
                          <View style={{ flex: 1 }}>
                            <Boton
                              variante="contorno"
                              titulo={textos.general.cancelar}
                              onPress={() => setConfirmandoBorrar(false)}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Boton
                              variante="peligro"
                              titulo={textos.general.borrar}
                              deshabilitado={guardando}
                              onPress={() => borrar(fila)}
                            />
                          </View>
                        </View>
                      </View>
                    ) : (
                      <View style={{ gap: espaciado.s }}>
                        <View style={{ flexDirection: "row", gap: espaciado.s }}>
                          <View style={{ flex: 1 }}>
                            <Boton variante="contorno" titulo={textos.general.cancelar} onPress={cerrarEdicion} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Boton
                              titulo={textos.general.guardar}
                              deshabilitado={guardando}
                              onPress={() => guardar(fila)}
                            />
                          </View>
                        </View>
                        {fila.predefinida ? null : (
                          <Boton
                            compacto
                            variante="peligro"
                            titulo={textos.general.borrar}
                            deshabilitado={guardando}
                            onPress={() => setConfirmandoBorrar(true)}
                          />
                        )}
                      </View>
                    )}
                  </View>
                ) : null}
              </Tarjeta>
            );
          })}
        </View>

        {filas === null ? null : alta ? (
          <Tarjeta tono="marcada" style={{ gap: espaciado.l }}>
            <Texto variante="subtitulo">{textos.asistente.tareasNuevaTitulo}</Texto>
            <CampoTexto
              etiqueta={textos.perfil.nombre}
              valor={nombreAlta}
              onCambio={(texto) => {
                setNombreAlta(texto);
                setErrorAlta(null);
              }}
              error={errorAlta === "nombreVacio" ? textos.perfil.errorNombre : undefined}
            />
            <CampoMinutos
              etiqueta={textos.perfil.estimacion}
              valor={minutosAlta}
              onCambio={(texto) => {
                setMinutosAlta(texto);
                setErrorAlta(null);
              }}
              rango={{ minimo: MINUTOS_MIN, maximo: MINUTOS_MAX }}
              error={
                errorAlta === "minutosInvalidos"
                  ? interpolar(textos.perfil.errorMinutos, { minimo: MINUTOS_MIN, maximo: MINUTOS_MAX })
                  : undefined
              }
            />
            <View style={{ flexDirection: "row", gap: espaciado.s }}>
              <View style={{ flex: 1 }}>
                <Boton variante="contorno" titulo={textos.general.cancelar} onPress={cerrarAlta} />
              </View>
              <View style={{ flex: 1 }}>
                <Boton titulo={textos.general.guardar} deshabilitado={guardando} onPress={crear} />
              </View>
            </View>
          </Tarjeta>
        ) : (
          <Boton variante="texto" titulo={`+ ${textos.asistente.tareasCrear}`} onPress={abrirAlta} />
        )}

        {aviso ? <Mensaje texto={aviso} /> : null}
      </Contenido>
    </Pantalla>
  );
}
