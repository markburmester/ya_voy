import { useColorScheme } from "react-native";

import { elegirPaleta, type EsquemaColor, type Paleta } from "@/tema/paleta";
import { espaciado, radios, tipografia } from "@/tema/medidas";

export type Tema = {
  esquema: EsquemaColor;
  paleta: Paleta;
  espaciado: typeof espaciado;
  radios: typeof radios;
  tipografia: typeof tipografia;
};

export function useTema(): Tema {
  const sistema = useColorScheme();
  const esquema: EsquemaColor = sistema === "dark" ? "dark" : "light";
  return {
    esquema,
    paleta: elegirPaleta(esquema),
    espaciado,
    radios,
    tipografia,
  };
}
