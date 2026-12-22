import { Stack, useRouter } from "expo-router";
import * as Notifications from "expo-notifications";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { fuenteRespuestasExpo } from "@/avisos/expo";
import { seguirRespuestasDeAviso } from "@/avisos/respuestaAviso";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function Layout() {
  const router = useRouter();

  useEffect(
    // replace y no push: el inicio también abre /revision al arrancar y no deben apilarse dos.
    () => seguirRespuestasDeAviso(fuenteRespuestasExpo, (ruta) => router.replace(ruta as never)),
    [router],
  );

  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
