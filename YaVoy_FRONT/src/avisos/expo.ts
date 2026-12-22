import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { EstadoPermisos, GestorPermisos, ProgramadorAvisos } from '@/avisos/avisosPlan';
import { CANAL_AVISOS, crearCanalAvisos } from '@/avisos/canal';
import type { FuenteRespuestas, RespuestaAviso } from '@/avisos/respuestaAviso';

export const programadorExpo: ProgramadorAvisos = {
  async programar(aviso) {
    await crearCanalAvisos();
    await Notifications.scheduleNotificationAsync({
      content: { title: aviso.titulo, body: aviso.cuerpo, sound: true, data: aviso.datos },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(aviso.instante),
        channelId: CANAL_AVISOS,
      },
    });
  },
  async cancelarTodos() {
    // En web no hay notificaciones programadas y la API lanza UnavailabilityError.
    if (Platform.OS === 'web') {
      return;
    }
    await Notifications.cancelAllScheduledNotificationsAsync();
  },
};

async function consultarPermisos(): Promise<EstadoPermisos> {
  const notificaciones = (await Notifications.getPermissionsAsync()).granted;
  // Las alarmas exactas solo existen en Android; en el resto no aplican y no deben bloquear.
  const alarmasExactas =
    Platform.OS === 'android' ? (await Notifications.getExactAlarmPermissionsAsync()).granted : true;
  return { notificaciones, alarmasExactas };
}

export const permisosExpo: GestorPermisos = {
  consultar: consultarPermisos,
  async pedir() {
    // El diálogo de Android 13+ solo aparece si ya existe un canal (ENT-002).
    await crearCanalAvisos();
    const concedido = (await Notifications.requestPermissionsAsync()).granted;
    if (Platform.OS === 'android' && concedido) {
      const alarmas = await Notifications.getExactAlarmPermissionsAsync();
      if (!alarmas.granted) {
        await Notifications.requestExactAlarmPermissionsAsync();
      }
    }
    return consultarPermisos();
  },
};

function aRespuesta(respuesta: Notifications.NotificationResponse): RespuestaAviso {
  const { identifier, content } = respuesta.notification.request;
  return { id: identifier, datos: content.data };
}

export const fuenteRespuestasExpo: FuenteRespuestas = {
  escuchar(alRecibir) {
    const suscripcion = Notifications.addNotificationResponseReceivedListener((respuesta) =>
      alRecibir(aRespuesta(respuesta)),
    );
    return () => suscripcion.remove();
  },
  async ultima() {
    // En web no hay respuestas a avisos y la API lanza UnavailabilityError.
    if (Platform.OS === 'web') {
      return null;
    }
    const respuesta = await Notifications.getLastNotificationResponse();
    return respuesta ? aRespuesta(respuesta) : null;
  },
};
