import type { Diferencia } from "@/calculo/estimacion";

export function textoDiferencia(diferencia: Diferencia): string {
  const { estimada, pesimista, tipo } = diferencia;

  if (tipo === "mayor") {
    return `Dices ${estimada} min, pero sueles tardar ${pesimista}`;
  }

  return `Dices ${estimada} min, pero sueles tardar solo ${pesimista}. ¡Te infravaloras!`;
}
