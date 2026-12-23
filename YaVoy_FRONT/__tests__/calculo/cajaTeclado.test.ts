import { espacioBajoCaja } from "@/calculo/cajaTeclado";

describe("espacioBajoCaja", () => {
  it("sin teclado deja el margen de la barra del sistema", () => {
    expect(espacioBajoCaja(800, null, 24)).toBe(24);
  });

  it("con teclado sobre una capa que no encoge deja el alto que tapa", () => {
    expect(espacioBajoCaja(800, 500, 24)).toBe(300);
  });

  it("si la capa ya ha encogido hasta el teclado no deja hueco", () => {
    expect(espacioBajoCaja(500, 500, 24)).toBe(0);
  });

  it("nunca es negativo", () => {
    expect(espacioBajoCaja(480, 500, 24)).toBe(0);
  });
});
