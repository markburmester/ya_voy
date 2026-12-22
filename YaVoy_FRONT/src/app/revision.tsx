import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { RANGOS, validarMinutos } from "@/calculo/ajustes";
import { ajustarMinutos, SALTOS } from "@/calculo/minutosOnboarding";
import { buscarDestinoEnCasa } from "@/calculo/pasoDestino";
import {
  ajustarMinutosTarde,
  armarCierreRevision,
  MINUTOS_TARDE_INICIAL,
  revisionDisponible,
  type Puntualidad,
} from "@/calculo/revision";
import { terminarRevisionDelPlan } from "@/avisos/revisionPlan";
import { programadorExpo } from "@/avisos/expo";
import { Boton } from "@/componentes/Boton";
import { Contenido } from "@/componentes/Contenido";
import { Encabezado } from "@/componentes/Encabezado";
import { Mensaje } from "@/componentes/Mensaje";
import { Opcion } from "@/componentes/Opcion";
import { Saltos } from "@/componentes/Saltos";
import { Tarjeta } from "@/componentes/Tarjeta";
import { CampoMinutos, textoErrorMinutos } from "@/componentes/CampoMinutos";
import { Pantalla } from "@/componentes/Pantalla";
import { Texto } from "@/componentes/Texto";
import { abrirBase } from "@/datos/abrirBase";
import { crearRepositorio, type Repositorio } from "@/datos/repositorio";
import type { CierreRevision, Destino, Plan } from "@/datos/tipos";
import { interpolar, textos } from "@/tema/textos";
import { useTema } from "@/tema/useTema";

type Carga =
  | { fase: "cargando" }
  | { fase: "error" }
  | { fase: "lista"; repo: Repositorio; plan: Plan; destino: Destino };

function cerrar(repo: Repositorio, planId: number, cierre: CierreRevision) {
  return terminarRevisionDelPlan({
    repo,
    programador: programadorExpo,
    planId,
    cierre,
    ahora: Date.now(),
  });
}

export default function Revision() {
  const { espaciado } = useTema();
  const router = useRouter();
  const [carga, setCarga] = useState<Carga>({ fase: "cargando" });
  const [editadas, setEditadas] = useState<Record<number, number>>({});
  const [puntualidad, setPuntualidad] = useState<Puntualidad>({ estado: "sinResponder" });
  const [trayecto, setTrayecto] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState(false);

  useEffect(() => {
    let vigente = true;
    (async () => {
      try {
        const repo = crearRepositorio(await abrirBase());
        const plan = await repo.planes.obtenerActivo();
        if (plan === null || !revisionDisponible(plan.horaPlan, Date.now())) {
          if (vigente) {
            router.replace("/");
          }
          return;
        }
        const destino = await repo.destinos.obtener(plan.destinoId);
        if (destino === null) {
          throw new Error(`El destino ${plan.destinoId} del plan no existe`);
        }
        if (vigente) {
          setTrayecto(String(destino.trayectoMin));
          setCarga({ fase: "lista", repo, plan, destino });
        }
      } catch (error) {
        console.error(error);
        if (vigente) {
          setCarga({ fase: "error" });
        }
      }
    })();
    return () => {
      vigente = false;
    };
  }, [router]);

  function volver() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/plan-activo");
    }
  }

  if (carga.fase !== "lista") {
    return (
      <Pantalla>
        {carga.fase === "error" ? (
          <Contenido>
            <Encabezado alVolver={volver} textoVolver={textos.revision.atras} />
            <Mensaje texto={textos.revision.errorCargar} />
          </Contenido>
        ) : null}
      </Pantalla>
    );
  }

  const { repo, plan, destino } = carga;
  const validacionTrayecto = validarMinutos(trayecto, RANGOS.trayectoMin);
  const puedeTerminar =
    puntualidad.estado !== "sinResponder" && validacionTrayecto.ok && !ocupado;

  async function terminar() {
    if (!validacionTrayecto.ok) {
      return;
    }
    setErrorGuardar(false);
    setOcupado(true);
    try {
      const cierre = armarCierreRevision({
        previstas: plan.tareas,
        editadas,
        puntualidad,
        trayectoActualMin: destino.trayectoMin,
        trayectoNuevoMin: validacionTrayecto.valor,
      });
      const resultado = await cerrar(repo, plan.id, cierre);
      if (resultado === "ok") {
        router.replace("/");
        return;
      }
      setErrorGuardar(true);
    } catch (error) {
      console.error(error);
      setErrorGuardar(true);
    }
    setOcupado(false);
  }

  return (
    <Pantalla>
      <Contenido>
        <Encabezado
          alVolver={volver}
          textoVolver={textos.revision.atras}
          antetitulo={plan.nombre ?? "\u00A0"}
          titulo={textos.revision.titulo}
          subtitulo={textos.revision.ayuda}
        />

        <View style={{ gap: espaciado.s }}>
          {plan.tareas.map((tarea) => {
            const editado = editadas[tarea.tareaId];
            const editando = editado !== undefined;
            const cambiada = editando && editado !== tarea.duracionMin;
            return (
              <Tarjeta key={tarea.tareaId} tono={editando ? "marcada" : "normal"} style={{ gap: espaciado.m }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: espaciado.s }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Texto variante="subtitulo">{tarea.nombre}</Texto>
                    {editando ? (
                      <Texto variante="pequeno" color={cambiada ? "enfasis" : "textoSuave"} style={{ fontWeight: "600" }}>
                        {cambiada
                          ? interpolar(textos.revision.previstoAhora, {
                              previsto: tarea.duracionMin,
                              ahora: editado,
                            })
                          : interpolar(textos.revision.minutos, { min: editado })}
                      </Texto>
                    ) : null}
                  </View>
                  {editando ? null : (
                    <Texto variante="subtitulo" color="enfasis" style={{ fontVariant: ["tabular-nums"] }}>
                      {interpolar(textos.revision.minutos, { min: tarea.duracionMin })}
                    </Texto>
                  )}
                </View>
                {editando ? (
                  <View style={{ gap: espaciado.s }}>
                    <Saltos
                      saltos={SALTOS}
                      alPulsar={(salto) =>
                        setEditadas((previas) => ({
                          ...previas,
                          [tarea.tareaId]: ajustarMinutos(previas[tarea.tareaId], salto),
                        }))
                      }
                    />
                    <Boton
                      compacto
                      variante="texto"
                      titulo={textos.revision.dejarComoEstaba}
                      onPress={() =>
                        setEditadas((previas) => {
                          const { [tarea.tareaId]: _quitada, ...resto } = previas;
                          return resto;
                        })
                      }
                    />
                  </View>
                ) : (
                  <View style={{ alignItems: "flex-start" }}>
                    <Boton
                      compacto
                      variante="secundario"
                      titulo={textos.revision.corregir}
                      onPress={() =>
                        setEditadas((previas) => ({ ...previas, [tarea.tareaId]: tarea.duracionMin }))
                      }
                    />
                  </View>
                )}
              </Tarjeta>
            );
          })}
        </View>

        <Tarjeta style={{ gap: espaciado.m, padding: espaciado.l }}>
          <Texto variante="subtitulo">{textos.revision.puntualidadPregunta}</Texto>
          <View style={{ flexDirection: "row", gap: espaciado.s }}>
            <Opcion
              compacta
              rol="button"
              titulo={textos.revision.llegueATiempo}
              marcada={puntualidad.estado === "aTiempo"}
              onPress={() => setPuntualidad({ estado: "aTiempo" })}
            />
            <Opcion
              compacta
              rol="button"
              titulo={textos.revision.llegueTarde}
              marcada={puntualidad.estado === "tarde"}
              onPress={() =>
                setPuntualidad((previa) =>
                  previa.estado === "tarde" ? previa : { estado: "tarde", minutos: MINUTOS_TARDE_INICIAL },
                )
              }
            />
          </View>
          {puntualidad.estado === "tarde" ? (
            <View style={{ gap: espaciado.s }}>
              <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }}>
                <Texto color="textoSuave">{textos.revision.cuantoTarde}</Texto>
                <Texto variante="subtitulo" color="enfasis" style={{ fontVariant: ["tabular-nums"] }}>
                  {interpolar(textos.revision.minutos, { min: puntualidad.minutos })}
                </Texto>
              </View>
              <Saltos
                saltos={SALTOS}
                alPulsar={(salto) =>
                  setPuntualidad({
                    estado: "tarde",
                    minutos: ajustarMinutosTarde(puntualidad.minutos, salto),
                  })
                }
              />
            </View>
          ) : null}
        </Tarjeta>

        {buscarDestinoEnCasa([destino]) === null ? (
          <Tarjeta style={{ gap: espaciado.xs, padding: espaciado.l }}>
            <CampoMinutos
              etiqueta={interpolar(textos.revision.trayecto, { destino: destino.nombre })}
              valor={trayecto}
              onCambio={setTrayecto}
              rango={RANGOS.trayectoMin}
              error={
                validacionTrayecto.ok
                  ? undefined
                  : textoErrorMinutos(validacionTrayecto.error, RANGOS.trayectoMin)
              }
            />
            <Texto variante="pequeno" color="textoSuave">
              {textos.revision.trayectoAyuda}
            </Texto>
          </Tarjeta>
        ) : null}

        {errorGuardar ? <Mensaje texto={textos.revision.errorGuardar} /> : null}
        <Boton titulo={textos.revision.terminar} deshabilitado={!puedeTerminar} onPress={terminar} />
      </Contenido>
    </Pantalla>
  );
}
