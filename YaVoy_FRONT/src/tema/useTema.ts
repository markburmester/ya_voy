import { elegirPaleta, type EsquemaColor, type Paleta } from "@/tema/paleta";
import { anchoMaximo, espaciado, radios, sombras, tipografia } from "@/tema/medidas";

export type Tema = {
  esquema: EsquemaColor;
  paleta: Paleta;
  espaciado: typeof espaciado;
  radios: typeof radios;
  tipografia: typeof tipografia;
  sombras: typeof sombras;
  anchoMaximo: number;
};

export function useTema(): Tema {
  // El fondo de marca (rayos amarillos) es el mismo con el sistema en claro u oscuro,
  // así que la app usa siempre la paleta clara.
  const esquema: EsquemaColor = "light";
  return {
    esquema,
    paleta: elegirPaleta(esquema),
    espaciado,
    radios,
    tipografia,
    sombras,
    anchoMaximo,
  };
}
