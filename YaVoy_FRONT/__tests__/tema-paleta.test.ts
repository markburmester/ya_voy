import { contraste } from "@/tema/contraste";
import { elegirPaleta, paletaClara, paletaOscura, type Paleta } from "@/tema/paleta";

const HEX = /^#[0-9A-Fa-f]{6}$/;

const PARES: [keyof Paleta, keyof Paleta][] = [
  ["texto", "fondo"],
  ["texto", "superficie"],
  ["textoSuave", "fondo"],
  ["sobrePrimario", "primario"],
  ["sobreSecundario", "secundario"],
  ["sobreAcento", "acento"],
  ["textoSuave", "superficie"],
  ["textoSuave", "superficieAlterna"],
  ["sobrePrimarioSuave", "primarioSuave"],
  ["sobreAcentoSuave", "acentoSuave"],
  ["enfasis", "superficie"],
  ["sobreSecundarioSuave", "secundarioSuave"],
  ["texto", "superficieAlterna"],
  ["error", "superficie"],
  ["error", "errorSuave"],
  ["exito", "superficie"],
];

describe("elegirPaleta", () => {
  it("devuelve la paleta oscura solo con 'dark'", () => {
    expect(elegirPaleta("dark")).toBe(paletaOscura);
  });

  it("devuelve la paleta clara con 'light', null o undefined", () => {
    expect(elegirPaleta("light")).toBe(paletaClara);
    expect(elegirPaleta(null)).toBe(paletaClara);
    expect(elegirPaleta(undefined)).toBe(paletaClara);
  });
});

describe("paletas", () => {
  it("todos los valores son #RRGGBB", () => {
    for (const paleta of [paletaClara, paletaOscura]) {
      for (const valor of Object.values(paleta)) {
        expect(valor).toMatch(HEX);
      }
    }
  });

  it("ambas paletas tienen exactamente las mismas claves", () => {
    expect(Object.keys(paletaOscura).sort()).toEqual(Object.keys(paletaClara).sort());
  });

  it.each([["clara", paletaClara], ["oscura", paletaOscura]])(
    "la paleta %s cumple contraste >= 4.5 en los pares de texto",
    (_nombre, paleta) => {
      for (const [texto, fondo] of PARES) {
        expect(contraste(paleta[texto], paleta[fondo])).toBeGreaterThanOrEqual(4.5);
      }
    },
  );
});

describe("acento sin rojo", () => {
  it.each([["clara", paletaClara], ["oscura", paletaOscura]])(
    "en la paleta %s, primario, secundario y acento no son rojizos",
    (_nombre, paleta) => {
      for (const clave of ["primario", "secundario", "acento"] as const) {
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(paleta[clave].slice(i, i + 2), 16));
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        // Los grises y el negro no tienen tono: no pueden parecer rojos.
        if (max === min) continue;
        let tono = 0;
        {
          if (max === r) tono = (60 * ((g - b) / (max - min)) + 360) % 360;
          else if (max === g) tono = 60 * ((b - r) / (max - min)) + 120;
          else tono = 60 * ((r - g) / (max - min)) + 240;
        }
        expect(tono >= 30 && tono <= 330).toBe(true);
      }
    },
  );
});

describe("contraste", () => {
  it("negro sobre blanco es 21", () => {
    expect(contraste("#000000", "#FFFFFF")).toBeCloseTo(21, 2);
  });

  it("blanco sobre blanco es 1", () => {
    expect(contraste("#FFFFFF", "#FFFFFF")).toBe(1);
  });

  it("es simétrica", () => {
    expect(contraste("#C23B22", "#FFFFFF")).toBe(contraste("#FFFFFF", "#C23B22"));
  });

  it("lanza Error si un argumento no es #RRGGBB", () => {
    expect(() => contraste("rojo", "#FFFFFF")).toThrow(Error);
    expect(() => contraste("#FFF", "#FFFFFF")).toThrow(Error);
    expect(() => contraste("#FFFFFF", "#GGGGGG")).toThrow(Error);
  });
});
