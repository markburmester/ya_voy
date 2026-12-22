import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";

import { decidirInicio } from "@/calculo/inicio";
import { Boton } from "@/componentes/Boton";
import { Contenido } from "@/componentes/Contenido";
import { Logo } from "@/componentes/Logo";
import { Mensaje } from "@/componentes/Mensaje";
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

  if (carga.estado === "cargando") {
    return <Pantalla />;
  }

  if (carga.estado === "error") {
    return (
      <Pantalla>
        <Contenido centrado>
          <Mensaje texto={t.errorCargar} />
          <Boton titulo={t.reintentar} onPress={() => void cargar(() => true)} />
        </Contenido>
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      <Contenido centrado>
        <View style={{ alignItems: "center", gap: espaciado.l }}>
          <Logo />
          <View style={{ alignItems: "center", gap: espaciado.s }}>
            <Texto variante="etiqueta" color="primario">
              {textos.app.nombre}
            </Texto>
            <Texto variante="titulo" accessibilityRole="header" style={{ textAlign: "center", fontSize: 32, lineHeight: 38 }}>
              {t.titulo}
            </Texto>
          </View>
        </View>
        <View style={{ gap: espaciado.s, marginTop: espaciado.m }}>
          <Boton titulo={t.crearPlan} onPress={() => router.push("/plan/hora")} />
          <View style={{ flexDirection: "row", gap: espaciado.s }}>
            <View style={{ flex: 1 }}>
              <Boton
                variante="contorno"
                titulo={textos.perfil.abrir}
                onPress={() => router.push("/perfil")}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Boton
                variante="contorno"
                titulo={textos.ajustes.abrir}
                onPress={() => router.push("/ajustes")}
              />
            </View>
          </View>
        </View>
      </Contenido>
    </Pantalla>
  );
}
