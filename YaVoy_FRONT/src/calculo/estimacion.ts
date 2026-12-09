export type Medicion = {
  minutos: number;
  medidaEn: string;
};

export type Diferencia = {
  tipo: "mayor" | "menor";
  estimada: number;
  pesimista: number;
};

export type EstimacionPesimista = {
  minutos: number;
  diferencia: Diferencia | null;
};

export const NUM_MEDICIONES = 5;
export const UMBRAL_DIFERENCIA_MINUTOS = 2;
export const UMBRAL_DIFERENCIA_PROPORCION = 0.15;

function comprobarMinutos(campo: string, valor: number): void {
  if (!Number.isInteger(valor) || valor <= 0) {
    throw new RangeError(
      `${campo} debe ser un entero mayor que 0 (recibido ${valor})`,
    );
  }
}

function instanteDe(medidaEn: string): number {
  const ms = Date.parse(medidaEn);
  if (Number.isNaN(ms)) {
    throw new RangeError(`medidaEn no es una fecha válida (recibido ${medidaEn})`);
  }
  return ms;
}

export function estimarPesimista(
  estimacionInicial: number,
  mediciones: readonly Medicion[],
): EstimacionPesimista {
  comprobarMinutos("estimacionInicial", estimacionInicial);

  const validadas = mediciones.map((medicion, indice) => {
    comprobarMinutos(`mediciones[${indice}].minutos`, medicion.minutos);
    return {
      minutos: medicion.minutos,
      instante: instanteDe(medicion.medidaEn),
      indice,
    };
  });

  if (validadas.length === 0) {
    return { minutos: estimacionInicial, diferencia: null };
  }

  const recientes = [...validadas]
    .sort((a, b) => b.instante - a.instante || b.indice - a.indice)
    .slice(0, NUM_MEDICIONES);

  const pesimista = Math.max(...recientes.map((m) => m.minutos));

  const d = Math.abs(pesimista - estimacionInicial);
  const hayDiferencia =
    d >= UMBRAL_DIFERENCIA_MINUTOS &&
    d / estimacionInicial >= UMBRAL_DIFERENCIA_PROPORCION;

  const diferencia: Diferencia | null = hayDiferencia
    ? {
        tipo: pesimista > estimacionInicial ? "mayor" : "menor",
        estimada: estimacionInicial,
        pesimista,
      }
    : null;

  return { minutos: pesimista, diferencia };
}
