import { textoDiferencia } from "@/tema/textosDiferencia";

describe("textoDiferencia", () => {
  it("el caso mayor contiene la estimación y la pesimista", () => {
    const texto = textoDiferencia({ tipo: "mayor", estimada: 10, pesimista: 18 });
    expect(texto).toContain("10");
    expect(texto).toContain("18");
  });

  it("el caso menor contiene la estimación y la pesimista", () => {
    const texto = textoDiferencia({ tipo: "menor", estimada: 20, pesimista: 12 });
    expect(texto).toContain("20");
    expect(texto).toContain("12");
  });

  it("mayor y menor producen textos distintos", () => {
    const mayor = textoDiferencia({ tipo: "mayor", estimada: 10, pesimista: 18 });
    const menor = textoDiferencia({ tipo: "menor", estimada: 20, pesimista: 12 });
    expect(mayor).not.toBe(menor);
  });

  it("es determinista", () => {
    const d = { tipo: "mayor" as const, estimada: 10, pesimista: 18 };
    expect(textoDiferencia(d)).toBe(textoDiferencia(d));
  });
});
