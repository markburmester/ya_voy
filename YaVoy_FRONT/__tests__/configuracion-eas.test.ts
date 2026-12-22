import app from "../app.json";
import eas from "../eas.json";

type Plugin = string | [string, Record<string, unknown>?];

describe("configuración de EAS Build y EAS Update", () => {
  const expo = app.expo as {
    runtimeVersion?: unknown;
    updates?: { url?: string };
    extra?: { eas?: { projectId?: string } };
    plugins: Plugin[];
  };
  const preview = (eas.build as Record<string, Record<string, unknown>>).preview;

  it("usa la política de runtime fingerprint", () => {
    expect(expo.runtimeVersion).toEqual({ policy: "fingerprint" });
  });

  it("la URL de actualizaciones apunta al proyecto de EAS", () => {
    const projectId = expo.extra?.eas?.projectId;
    expect(projectId).toBeTruthy();
    expect(expo.updates?.url).toBe(`https://u.expo.dev/${projectId}`);
  });

  it("el perfil preview genera un APK release del canal preview", () => {
    expect(preview.distribution).toBe("internal");
    expect(preview.channel).toBe("preview");
    expect(preview.android).toEqual({ buildType: "apk" });
    expect(preview.developmentClient).not.toBe(true);
  });

  it("mantiene expo-dev-client para el development build local", () => {
    const nombres = expo.plugins.map((p) => (typeof p === "string" ? p : p[0]));
    expect(nombres).toContain("expo-dev-client");
  });
});
