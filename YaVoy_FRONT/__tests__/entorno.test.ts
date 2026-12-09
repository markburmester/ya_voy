import app from "../app.json";

describe("entorno de pruebas", () => {
  it("compila TypeScript y lee la configuración de la app", () => {
    expect(app.expo.name).toBe("Ya Voy");
  });
});
