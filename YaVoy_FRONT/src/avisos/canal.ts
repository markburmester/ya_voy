import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";

// El sonido de un canal no se puede cambiar después de crearlo: el sonido propio (ENT-004) necesitará otro identificador.
export const CANAL_AVISOS = "avisos";

export async function crearCanalAvisos(): Promise<void> {
  if (Platform.OS !== "android") {
    return;
  }
  await Notifications.setNotificationChannelAsync(CANAL_AVISOS, {
    name: "Avisos de Ya Voy",
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
  });
}
