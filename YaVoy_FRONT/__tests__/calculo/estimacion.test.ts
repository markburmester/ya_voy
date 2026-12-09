import { estimarPesimista, type Medicion } from "@/calculo/estimacion";

const m = (minutos: number, medidaEn: string): Medicion => ({ minutos, medidaEn });

const HORA_BASE = Date.parse("2026-12-09T10:00:00Z");
const enHoras = (h: number) =>
  new Date(HORA_BASE + h * 3_600_000).toISOString();

describe("estimarPesimista", () => {
  it("sin mediciones devuelve la estimación inicial sin diferencia", () => {
    expect(estimarPesimista(10, [])).toEqual({ minutos: 10, diferencia: null });
  });

  it("con 1 a 5 mediciones devuelve el máximo de todas", () => {
    expect(estimarPesimista(10, [m(12, enHoras(0))]).minutos).toBe(12);
    expect(
      estimarPesimista(10, [
        m(12, enHoras(0)),
        m(15, enHoras(1)),
        m(9, enHoras(2)),
        m(11, enHoras(3)),
        m(14, enHoras(4)),
      ]).minutos,
    ).toBe(15);
  });

  it("solo cuentan las 5 mediciones más recientes", () => {
    const r = estimarPesimista(10, [
      m(60, enHoras(0)),
      m(20, enHoras(1)),
      m(5, enHoras(2)),
      m(7, enHoras(3)),
      m(8, enHoras(4)),
      m(9, enHoras(5)),
    ]);
    expect(r.minutos).toBe(20);
  });

  it("una medición antigua más alta que las demás queda fuera", () => {
    const r = estimarPesimista(10, [
      m(60, enHoras(0)),
      m(20, enHoras(10)),
      m(18, enHoras(11)),
      m(15, enHoras(12)),
      m(12, enHoras(13)),
      m(11, enHoras(14)),
    ]);
    expect(r.minutos).toBeLessThanOrEqual(20);
    expect(r.minutos).toBe(20);
  });

  it("el resultado no depende del orden del array y no lo modifica", () => {
    const original: Medicion[] = [
      m(12, enHoras(0)),
      m(30, enHoras(1)),
      m(7, enHoras(2)),
      m(25, enHoras(3)),
      m(9, enHoras(4)),
      m(40, enHoras(5)),
      m(11, enHoras(6)),
    ];
    const copia = original.map((x) => ({ ...x }));
    const barajado = [original[3], original[6], original[0], original[5], original[1], original[4], original[2]];

    const r1 = estimarPesimista(10, original);
    const r2 = estimarPesimista(10, barajado);

    expect(r2).toEqual(r1);
    expect(original).toEqual(copia);
  });

  it("con instantes iguales gana la medición que aparece más tarde en el array", () => {
    const mismo = enHoras(0);
    const r = estimarPesimista(10, [
      m(60, mismo),
      m(10, mismo),
      m(10, mismo),
      m(10, mismo),
      m(10, mismo),
      m(10, mismo),
    ]);
    expect(r.minutos).toBe(10);
  });

  it("ordena por instante y no por texto cuando los formatos difieren", () => {
    const r = estimarPesimista(10, [
      m(60, "2026-12-09T10:00:00+02:00"), // 08:00Z, la más antigua
      m(10, "2026-12-09T09:00:00Z"),
      m(10, "2026-12-09T11:00:00Z"),
      m(10, "2026-12-09T12:00:00Z"),
      m(10, "2026-12-09T13:00:00Z"),
      m(10, "2026-12-09T14:00:00Z"),
    ]);
    expect(r.minutos).toBe(10);
  });

  describe("umbral de diferencia", () => {
    const casos: Array<[number, number, "mayor" | "menor" | null]> = [
      [10, 18, "mayor"],
      [10, 11, null],
      [30, 33, null],
      [30, 35, "mayor"],
      [20, 12, "menor"],
      [20, 18, null],
      [10, 12, "mayor"],
      [20, 17, "menor"],
    ];

    it.each(casos)(
      "estimación %i y pesimista %i → %s",
      (estimacion, pesimista, tipo) => {
        const r = estimarPesimista(estimacion, [m(pesimista, enHoras(0))]);
        expect(r.minutos).toBe(pesimista);
        if (tipo === null) {
          expect(r.diferencia).toBeNull();
        } else {
          expect(r.diferencia).toEqual({
            tipo,
            estimada: estimacion,
            pesimista,
          });
        }
      },
    );
  });

  it("pesimista igual a la estimación no tiene diferencia", () => {
    expect(estimarPesimista(10, [m(10, enHoras(0))])).toEqual({
      minutos: 10,
      diferencia: null,
    });
  });

  it("cambiar la estimación inicial con las mismas mediciones solo cambia la diferencia", () => {
    const mediciones = [m(18, enHoras(0))];

    const conDiferencia = estimarPesimista(10, mediciones);
    expect(conDiferencia.minutos).toBe(18);
    expect(conDiferencia.diferencia?.tipo).toBe("mayor");

    const sinDiferencia = estimarPesimista(18, mediciones);
    expect(sinDiferencia).toEqual({ minutos: 18, diferencia: null });
  });

  describe("entradas inválidas", () => {
    const valida = [m(10, enHoras(0))];

    it.each([0, -3, 2.5, NaN])(
      "estimación inicial %p lanza RangeError",
      (estimacion) => {
        expect(() => estimarPesimista(estimacion, valida)).toThrow(RangeError);
      },
    );

    it.each([0, -1, 1.5])("minutos %p lanza RangeError", (minutos) => {
      expect(() =>
        estimarPesimista(10, [m(minutos, enHoras(0))]),
      ).toThrow(RangeError);
    });

    it("medidaEn ilegible lanza RangeError", () => {
      expect(() =>
        estimarPesimista(10, [m(10, "no es una fecha")]),
      ).toThrow(RangeError);
    });
  });
});
