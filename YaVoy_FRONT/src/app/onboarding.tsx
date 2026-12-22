import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { ajustarMinutos, SALTOS } from "@/calculo/minutosOnboarding";
import { Boton } from "@/componentes/Boton";
import { Contenido } from "@/componentes/Contenido";
import { Encabezado } from "@/componentes/Encabezado";
import { Mensaje } from "@/componentes/Mensaje";
import { Saltos } from "@/componentes/Saltos";
import { Tarjeta } from "@/componentes/Tarjeta";
import { Pantalla } from "@/componentes/Pantalla";
import { Texto } from "@/componentes/Texto";
import { abrirBase } from "@/datos/abrirBase";
import { crearRepositorio, type Repositorio } from "@/datos/repositorio";
import type { Tarea } from "@/datos/tipos";
import { interpolar, textos } from "@/tema/textos";
import { useTema } from "@/tema/useTema";

type Fila = { tarea: Tarea; minutos: number };

export default function Onboarding() {
  const { espaciado } = useTema();
  const router = useRouter();
  const [filas, setFilas] = useState<Fila[] | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    let vigente = true;
    async function cargar() {
      const repo: Repositorio = crearRepositorio(await abrirBase());
      if (await repo.onboarding.hecho()) {
        router.replace("/");
        return;
      }
      const predefinidas = (await repo.tareas.listar()).filter((t) => t.predefinida);
      if (vigente) {
        setFilas(predefinidas.map((tarea) => ({ tarea, minutos: tarea.estimacionMin })));
      }
    }
    cargar().catch(console.error);
    return () => {
      vigente = false;
    };
  }, [router]);

  function cambiar(tareaId: number, salto: number) {
    setFilas((actuales) =>
      actuales
        ? actuales.map((f) =>
            f.tarea.id === tareaId ? { ...f, minutos: ajustarMinutos(f.minutos, salto) } : f,
          )
        : actuales,
    );
  }

  async function listo() {
    if (!filas) {
      return;
    }
    setGuardando(true);
    setFallo(false);
    try {
      const repo = crearRepositorio(await abrirBase());
      await repo.onboarding.completar(
        filas.map((f) => ({ tareaId: f.tarea.id, estimacionMin: f.minutos })),
      );
      router.replace("/");
    } catch (error) {
      console.error(error);
      setFallo(true);
      setGuardando(false);
    }
  }

  return (
    <Pantalla>
      {filas ? (
        <Contenido>
          <Encabezado
            antetitulo={textos.app.nombre}
            titulo={textos.onboarding.titulo}
            subtitulo={textos.onboarding.intro}
          />
          <View style={{ gap: espaciado.s }}>
            {filas.map(({ tarea, minutos }) => (
              <Tarjeta key={tarea.id} style={{ gap: espaciado.m }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: espaciado.s }}>
                  <Texto variante="subtitulo" style={{ flex: 1 }}>
                    {tarea.nombre}
                  </Texto>
                  <Texto variante="subtitulo" color="primario" style={{ fontVariant: ["tabular-nums"] }}>
                    {interpolar(textos.onboarding.minutos, { n: minutos })}
                  </Texto>
                </View>
                <Saltos
                  saltos={SALTOS}
                  bloqueado={(salto) => ajustarMinutos(minutos, salto) === minutos}
                  alPulsar={(salto) => cambiar(tarea.id, salto)}
                />
              </Tarjeta>
            ))}
          </View>
          {fallo ? <Mensaje texto={textos.onboarding.error} /> : null}
          <Boton titulo={textos.onboarding.listo} deshabilitado={guardando} onPress={listo} />
        </Contenido>
      ) : null}
    </Pantalla>
  );
}
