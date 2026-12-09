import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

import { CANAL_AVISOS, crearCanalAvisos } from "@/avisos/canal";

jest.mock("expo-notifications", () => ({
  setNotificationChannelAsync: jest.fn(async () => null),
  AndroidImportance: { HIGH: 6 },
}));

const setCanal = Notifications.setNotificationChannelAsync as jest.Mock;

describe("crearCanalAvisos", () => {
  beforeEach(() => {
    setCanal.mockClear();
  });

  it("en Android crea el canal 'avisos' con importancia alta y sin sonido propio", async () => {
    jest.replaceProperty(Platform, "OS", "android");

    await crearCanalAvisos();

    expect(CANAL_AVISOS).toBe("avisos");
    expect(setCanal).toHaveBeenCalledTimes(1);
    const [id, configuracion] = setCanal.mock.calls[0];
    expect(id).toBe("avisos");
    expect(configuracion.importance).toBe(6);
    expect(configuracion).not.toHaveProperty("sound");
  });

  it("fuera de Android no llama a setNotificationChannelAsync", async () => {
    jest.replaceProperty(Platform, "OS", "web");

    await crearCanalAvisos();

    expect(setCanal).not.toHaveBeenCalled();
  });
});
