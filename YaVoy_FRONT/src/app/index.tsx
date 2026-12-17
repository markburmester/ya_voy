import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";

import { decidirInicio } from "@/calculo/inicio";
import { Boton } from "@/componentes/Boton";
import { Pantalla } from "@/componentes/Pantalla";
import { Texto } from "@/componentes/Texto";
import { abrirBase } from "@/datos/abrirBase";
import { crearRepositorio } from "@/datos/repositorio";
import { textos } from "@/tema/textos";
import { useTema } from "@/tema/useTema";

type Carga = { estado: "cargando" } | { estado: "error" } | { estado: "sinPlan" };

export default function Inicio() {
  const { espaciado } = useTema();
  const router = useRouter();
  const t = textos.inicio;
  const [carga, setCarga] = useState<Carga>({ estado: "cargando" });

  const cargar = useCallback(
    async (esVigente: () => boolean) => {
      setCarga({ estado: "cargando" });
      try {
        const repo = crearRepositorio(await abrirBase());
        const onboardingHecho = await repo.onboarding.hecho();
        const planActivo = await repo.planes.obtenerActivo();
        if (!esVigente()) {
          return;
        }
        switch (decidirInicio({ onboardingHecho, planActivo, ahora: Date.now() })) {
          case "onboarding":
            router.replace("/onboarding");
            return;
          case "revision":
            router.replace("/revision");
            return;
          case "planActivo":
            router.replace("/plan-activo");
            return;
          case "sinPlan":
            setCarga({ estado: "sinPlan" });
            return;
        }
      } catch (error) {
        console.error(error);
        if (esVigente()) {
          setCarga({ estado: "error" });
        }
      }
    },
    [router],
  );

  useFocusEffect(
    useCallback(() => {
      let vigente = true;
      void cargar(() => vigente);
      return () => {
        vigente = false;
      };
    }, [cargar]),
  );

  const contenedor = { padding: espaciado.l, gap: espaciado.l };

  if (carga.estado === "cargando") {
    return (
      <Pantalla>
        <View style={contenedor}>
          <Texto color="textoSuave">…</Texto>
        </View>
      </Pantalla>
    );
  }

  if (carga.estado === "error") {
    return (
      <Pantalla>
        <View style={contenedor}>
          <Texto color="error">{t.errorCargar}</Texto>
          <Boton titulo={t.reintentar} onPress={() => void cargar(() => true)} />
        </View>
      </Pantalla>
    );
  }

  return (
    <Pantalla style={{ alignItems: "center", justifyContent: "center", padding: espaciado.l }}>
      <Texto variante="titulo">{textos.app.nombre}</Texto>
      <View style={{ marginTop: espaciado.m }}>
        <Texto variante="titulo">{t.titulo}</Texto>
      </View>
      <View style={{ marginTop: espaciado.l }}>
        <Boton titulo={t.crearPlan} onPress={() => router.push("/plan/hora")} />
      </View>
      <View style={{ marginTop: espaciado.m }}>
        <Boton
          variante="secundario"
          titulo={textos.perfil.abrir}
          onPress={() => router.push("/perfil")}
        />
      </View>
      <View style={{ marginTop: espaciado.m }}>
        <Boton
          variante="secundario"
          titulo={textos.ajustes.abrir}
          onPress={() => router.push("/ajustes")}
        />
      </View>
    </Pantalla>
  );
}
