import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { fuenteRespuestasExpo, permisosExpo, programadorExpo } from '@/avisos/expo';
import type { AvisoProgramable } from '@/avisos/programacion';

jest.mock('expo-notifications', () => ({
  setNotificationChannelAsync: jest.fn(async () => null),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExactAlarmPermissionsAsync: jest.fn(),
  requestExactAlarmPermissionsAsync: jest.fn(async () => ({ granted: false })),
  addNotificationResponseReceivedListener: jest.fn(),
  getLastNotificationResponse: jest.fn(),
  AndroidImportance: { HIGH: 6 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

const N = Notifications as unknown as Record<string, jest.Mock>;

const aviso: AvisoProgramable = {
  tipo: 'inicio',
  instante: 1_800_000_000_000,
  titulo: 'T',
  cuerpo: 'C',
  datos: { tipo: 'inicio', planId: 3 },
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.replaceProperty(Platform, 'OS', 'android');
});

describe('programadorExpo', () => {
  it('programa con canal, datos y disparo por fecha', async () => {
    await programadorExpo.programar(aviso);
    expect(N.setNotificationChannelAsync).toHaveBeenCalled();
    expect(N.scheduleNotificationAsync).toHaveBeenCalledWith({
      content: { title: 'T', body: 'C', sound: true, data: aviso.datos },
      trigger: { type: 'date', date: new Date(aviso.instante), channelId: 'avisos' },
    });
    expect(N.setNotificationChannelAsync.mock.invocationCallOrder[0]).toBeLessThan(
      N.scheduleNotificationAsync.mock.invocationCallOrder[0],
    );
  });

  it('cancelarTodos cancela todo lo programado', async () => {
    await programadorExpo.cancelarTodos();
    expect(N.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
  });

  it('cancelarTodos no hace nada en web, donde la API no existe', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    await programadorExpo.cancelarTodos();
    expect(N.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
  });
});

describe('permisosExpo', () => {
  it('consultar en Android combina notificaciones y alarmas exactas', async () => {
    N.getPermissionsAsync.mockResolvedValue({ granted: true });
    N.getExactAlarmPermissionsAsync.mockResolvedValue({ granted: false });
    expect(await permisosExpo.consultar()).toEqual({ notificaciones: true, alarmasExactas: false });
  });

  it('consultar fuera de Android da por buenas las alarmas exactas', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    N.getPermissionsAsync.mockResolvedValue({ granted: false });
    expect(await permisosExpo.consultar()).toEqual({ notificaciones: false, alarmasExactas: true });
    expect(N.getExactAlarmPermissionsAsync).not.toHaveBeenCalled();
  });

  it('pedir crea el canal antes y pide las alarmas solo si faltan', async () => {
    N.requestPermissionsAsync.mockResolvedValue({ granted: true });
    N.getPermissionsAsync.mockResolvedValue({ granted: true });
    N.getExactAlarmPermissionsAsync.mockResolvedValue({ granted: false });
    await permisosExpo.pedir();
    expect(N.setNotificationChannelAsync.mock.invocationCallOrder[0]).toBeLessThan(
      N.requestPermissionsAsync.mock.invocationCallOrder[0],
    );
    expect(N.requestExactAlarmPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('pedir no pide las alarmas si ya están, si se denegaron las notificaciones o fuera de Android', async () => {
    N.requestPermissionsAsync.mockResolvedValue({ granted: true });
    N.getPermissionsAsync.mockResolvedValue({ granted: true });
    N.getExactAlarmPermissionsAsync.mockResolvedValue({ granted: true });
    await permisosExpo.pedir();
    expect(N.requestExactAlarmPermissionsAsync).not.toHaveBeenCalled();

    N.requestPermissionsAsync.mockResolvedValue({ granted: false });
    N.getExactAlarmPermissionsAsync.mockResolvedValue({ granted: false });
    await permisosExpo.pedir();
    expect(N.requestExactAlarmPermissionsAsync).not.toHaveBeenCalled();

    jest.replaceProperty(Platform, 'OS', 'web');
    N.requestPermissionsAsync.mockResolvedValue({ granted: true });
    await permisosExpo.pedir();
    expect(N.requestExactAlarmPermissionsAsync).not.toHaveBeenCalled();
  });
});

describe('fuenteRespuestasExpo', () => {
  const respuesta = {
    notification: { request: { identifier: 'abc', content: { data: { tipo: 'revision', planId: 3 } } } },
  };

  it('escuchar traduce la respuesta y devuelve la baja del listener', () => {
    const remove = jest.fn();
    N.addNotificationResponseReceivedListener.mockImplementation((cb: (r: unknown) => void) => {
      cb(respuesta);
      return { remove };
    });
    const alRecibir = jest.fn();
    const baja = fuenteRespuestasExpo.escuchar(alRecibir);
    expect(alRecibir).toHaveBeenCalledWith({ id: 'abc', datos: { tipo: 'revision', planId: 3 } });
    baja();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('ultima da null en web sin llamar a la API', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    expect(await fuenteRespuestasExpo.ultima()).toBeNull();
    expect(N.getLastNotificationResponse).not.toHaveBeenCalled();
  });

  it('ultima traduce la última respuesta o da null', async () => {
    N.getLastNotificationResponse.mockResolvedValueOnce(respuesta);
    expect(await fuenteRespuestasExpo.ultima()).toEqual({
      id: 'abc',
      datos: { tipo: 'revision', planId: 3 },
    });
    N.getLastNotificationResponse.mockResolvedValueOnce(null);
    expect(await fuenteRespuestasExpo.ultima()).toBeNull();
  });
});
