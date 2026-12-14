import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { EstadoPermisos, GestorPermisos, ProgramadorAvisos } from '@/avisos/avisosPlan';
import { CANAL_AVISOS, crearCanalAvisos } from '@/avisos/canal';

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
