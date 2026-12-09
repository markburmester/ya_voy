import app from "../app.json";

type Plugin = string | [string, Record<string, unknown>?];

function nombresDePlugins(plugins: Plugin[]): string[] {
  return plugins.map((p) => (typeof p === "string" ? p : p[0]));
}

describe("configuración Android del development build", () => {
  const android = app.expo.android as { package?: string; permissions?: string[] };

  it("el identificador de paquete es com.markburmester.yavoy", () => {
    expect(android.package).toBe("com.markburmester.yavoy");
  });

  it("declara POST_NOTIFICATIONS y SCHEDULE_EXACT_ALARM, y no USE_EXACT_ALARM", () => {
    expect(android.permissions).toContain("android.permission.POST_NOTIFICATIONS");
    expect(android.permissions).toContain("android.permission.SCHEDULE_EXACT_ALARM");
    expect(android.permissions).not.toContain("android.permission.USE_EXACT_ALARM");
  });

  it("incluye los plugins expo-dev-client y expo-notifications", () => {
    const nombres = nombresDePlugins(app.expo.plugins as Plugin[]);
    expect(nombres).toContain("expo-dev-client");
    expect(nombres).toContain("expo-notifications");
  });
});
