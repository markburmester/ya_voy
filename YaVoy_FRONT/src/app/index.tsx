import { useRouter } from "expo-router";
import { View } from "react-native";

import { Boton } from "@/componentes/Boton";
import { Pantalla } from "@/componentes/Pantalla";
import { Texto } from "@/componentes/Texto";
import { useTema } from "@/tema/useTema";
import { textos } from "@/tema/textos";

export default function Inicio() {
  const { espaciado } = useTema();
  const router = useRouter();

  return (
    <Pantalla style={{ alignItems: "center", justifyContent: "center", padding: espaciado.l }}>
      <Texto variante="titulo">{textos.app.nombre}</Texto>
      <View style={{ marginTop: espaciado.l }}>
        <Boton titulo={textos.asistente.horaCrear} onPress={() => router.push("/plan/hora")} />
      </View>
      <View style={{ marginTop: espaciado.m }}>
        <Boton
          variante="secundario"
          titulo={textos.ajustes.abrir}
          onPress={() => router.push("/ajustes")}
        />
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
          titulo={textos.planActivo.abrir}
          onPress={() => router.push("/plan-activo")}
        />
      </View>
    </Pantalla>
  );
}
