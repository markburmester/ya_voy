import { ArchivoBlack_400Regular, useFonts } from "@expo-google-fonts/archivo-black";
import { Stack, useRouter } from "expo-router";
import * as Notifications from "expo-notifications";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { fuenteRespuestasExpo } from "@/avisos/expo";
import { seguirRespuestasDeAviso } from "@/avisos/respuestaAviso";
import { CajaTecladoProveedor } from "@/componentes/CajaTeclado";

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
  // Hasta que carga la fuente de la marca no se pinta nada (sigue la pantalla de inicio).
  // Si falla la carga, se sigue con la fuente del sistema.
  const [fuenteCargada, errorFuente] = useFonts({ ArchivoBlack_400Regular });

  useEffect(
    // replace y no push: el inicio también abre /revision al arrancar y no deben apilarse dos.
    () => seguirRespuestasDeAviso(fuenteRespuestasExpo, (ruta) => router.replace(ruta as never)),
    [router],
  );

  if (!fuenteCargada && !errorFuente) return null;

  return (
    <>
      <StatusBar style="auto" />
      <CajaTecladoProveedor>
        <Stack screenOptions={{ headerShown: false }} />
      </CajaTecladoProveedor>
    </>
  );
}
