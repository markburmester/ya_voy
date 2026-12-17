import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { RANGOS, validarMinutos } from "@/calculo/ajustes";
import { ajustarMinutos, SALTOS } from "@/calculo/minutosOnboarding";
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

function Stepper({
  saltos,
  alPulsar,
}: {
  saltos: readonly number[];
  alPulsar: (salto: number) => void;
}) {
  const { espaciado } = useTema();
  return (
    <View style={{ flexDirection: "row", gap: espaciado.s, flexWrap: "wrap" }}>
      {saltos.map((salto) => (
        <Boton
          key={salto}
          variante="secundario"
          titulo={salto > 0 ? `+${salto}` : `−${Math.abs(salto)}`}
          onPress={() => alPulsar(salto)}
        />
      ))}
    </View>
  );
}

export default function Revision() {
  const { espaciado, paleta, radios } = useTema();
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
        <View style={{ padding: espaciado.l, gap: espaciado.l }}>
          <Texto color={carga.fase === "error" ? "error" : "textoSuave"}>
            {carga.fase === "error" ? textos.revision.errorCargar : textos.revision.cargando}
          </Texto>
          {carga.fase === "error" ? (
            <View style={{ alignItems: "flex-start" }}>
              <Boton variante="secundario" titulo={textos.revision.atras} onPress={volver} />
            </View>
          ) : null}
        </View>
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

  function opcion(titulo: string, marcada: boolean, alPulsar: () => void) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: marcada }}
        onPress={alPulsar}
        style={{
          flex: 1,
          minHeight: 48,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radios.m,
          borderWidth: 2,
          borderColor: marcada ? paleta.primario : paleta.borde,
          backgroundColor: marcada ? paleta.primario : paleta.superficie,
          paddingHorizontal: espaciado.s,
        }}
      >
        <Texto color={marcada ? "sobrePrimario" : "texto"} style={{ fontWeight: "600" }}>
          {titulo}
        </Texto>
      </Pressable>
    );
  }

  return (
    <Pantalla>
      <ScrollView contentContainerStyle={{ padding: espaciado.l, gap: espaciado.l }}>
        <View style={{ alignItems: "flex-start" }}>
          <Boton variante="secundario" titulo={textos.revision.atras} onPress={volver} />
        </View>
        <View style={{ gap: espaciado.xs }}>
          <Texto variante="titulo">{textos.revision.titulo}</Texto>
          {plan.nombre ? <Texto variante="subtitulo">{plan.nombre}</Texto> : null}
          <Texto color="textoSuave">{textos.revision.ayuda}</Texto>
        </View>

        {plan.tareas.map((tarea) => {
          const editado = editadas[tarea.tareaId];
          const editando = editado !== undefined;
          const cambiada = editando && editado !== tarea.duracionMin;
          return (
            <View
              key={tarea.tareaId}
              style={{
                backgroundColor: paleta.superficie,
                borderRadius: radios.m,
                padding: espaciado.m,
                gap: espaciado.s,
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: espaciado.s }}>
                <Texto variante="subtitulo" style={{ flex: 1 }}>
                  {tarea.nombre}
                </Texto>
                <Texto variante="subtitulo">
                  {interpolar(textos.revision.minutos, { min: tarea.duracionMin })}
                </Texto>
              </View>
              {editando ? (
                <View style={{ gap: espaciado.s }}>
                  <Texto color={cambiada ? "primario" : "textoSuave"}>
                    {cambiada
                      ? interpolar(textos.revision.previstoAhora, {
                          previsto: tarea.duracionMin,
                          ahora: editado,
                        })
                      : interpolar(textos.revision.minutos, { min: editado })}
                  </Texto>
                  <Stepper
                    saltos={SALTOS}
                    alPulsar={(salto) =>
                      setEditadas((previas) => ({
                        ...previas,
                        [tarea.tareaId]: ajustarMinutos(previas[tarea.tareaId], salto),
                      }))
                    }
                  />
                  <View style={{ alignItems: "flex-start" }}>
                    <Boton
                      variante="secundario"
                      titulo={textos.revision.dejarComoEstaba}
                      onPress={() =>
                        setEditadas((previas) => {
                          const { [tarea.tareaId]: _quitada, ...resto } = previas;
                          return resto;
                        })
                      }
                    />
                  </View>
                </View>
              ) : (
                <View style={{ alignItems: "flex-start" }}>
                  <Boton
                    variante="secundario"
                    titulo={textos.revision.corregir}
                    onPress={() =>
                      setEditadas((previas) => ({ ...previas, [tarea.tareaId]: tarea.duracionMin }))
                    }
                  />
                </View>
              )}
            </View>
          );
        })}

        <View style={{ gap: espaciado.s }}>
          <Texto variante="subtitulo">{textos.revision.puntualidadPregunta}</Texto>
          <View style={{ flexDirection: "row", gap: espaciado.s }}>
            {opcion(textos.revision.llegueATiempo, puntualidad.estado === "aTiempo", () =>
              setPuntualidad({ estado: "aTiempo" }),
            )}
            {opcion(textos.revision.llegueTarde, puntualidad.estado === "tarde", () =>
              setPuntualidad((previa) =>
                previa.estado === "tarde" ? previa : { estado: "tarde", minutos: MINUTOS_TARDE_INICIAL },
              ),
            )}
          </View>
          {puntualidad.estado === "tarde" ? (
            <View style={{ gap: espaciado.s }}>
              <Texto>{textos.revision.cuantoTarde}</Texto>
              <Texto variante="subtitulo">
                {interpolar(textos.revision.minutos, { min: puntualidad.minutos })}
              </Texto>
              <Stepper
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
        </View>

        <View style={{ gap: espaciado.xs }}>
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
        </View>

        {errorGuardar ? <Texto color="error">{textos.revision.errorGuardar}</Texto> : null}
        <Boton titulo={textos.revision.terminar} deshabilitado={!puedeTerminar} onPress={terminar} />
      </ScrollView>
    </Pantalla>
  );
}
