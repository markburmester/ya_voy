import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

import { CANAL_AVISOS, crearCanalAvisos } from "@/avisos/canal";
import { textos } from "@/tema/textos";

// Provisional: FE-010 retira este archivo junto con el botón de prueba.
export async function lanzarAvisoDePrueba(): Promise<"programado" | "sin-permiso"> {
  await crearCanalAvisos();

  const permiso = await Notifications.requestPermissionsAsync();
  if (!permiso.granted) {
    return "sin-permiso";
  }

  if (Platform.OS === "android") {
    const alarmas = await Notifications.getExactAlarmPermissionsAsync();
    if (!alarmas.granted) {
      await Notifications.requestExactAlarmPermissionsAsync();
    }
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: textos.avisos.tituloPrueba,
      body: textos.avisos.cuerpoPrueba,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 10,
      channelId: CANAL_AVISOS,
    },
  });
  return "programado";
}
