import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";

import { ajustarMinutos, SALTOS } from "@/calculo/minutosOnboarding";
import { Boton } from "@/componentes/Boton";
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
      <ScrollView contentContainerStyle={{ padding: espaciado.l, gap: espaciado.m }}>
        {filas ? (
          <>
            <Texto variante="titulo">{textos.onboarding.titulo}</Texto>
            <Texto>{textos.onboarding.intro}</Texto>
            {filas.map(({ tarea, minutos }) => (
              <View key={tarea.id} style={{ gap: espaciado.s }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Texto variante="subtitulo">{tarea.nombre}</Texto>
                  <Texto variante="subtitulo">{interpolar(textos.onboarding.minutos, { n: minutos })}</Texto>
                </View>
                <View style={{ flexDirection: "row", gap: espaciado.s }}>
                  {SALTOS.map((salto) => (
                    <View key={salto} style={{ flex: 1 }}>
                      <Boton
                        variante="secundario"
                        titulo={salto > 0 ? `+${salto}` : `−${-salto}`}
                        deshabilitado={ajustarMinutos(minutos, salto) === minutos}
                        onPress={() => cambiar(tarea.id, salto)}
                      />
                    </View>
                  ))}
                </View>
              </View>
            ))}
            {fallo ? <Texto color="error">{textos.onboarding.error}</Texto> : null}
            <Boton titulo={textos.onboarding.listo} deshabilitado={guardando} onPress={listo} />
          </>
        ) : null}
      </ScrollView>
    </Pantalla>
  );
}
