export const textos = {
  app: { nombre: "Ya Voy" },
  general: {
    aceptar: "Aceptar",
    cancelar: "Cancelar",
    guardar: "Guardar",
    borrar: "Borrar",
    atras: "Atrás",
    siguiente: "Siguiente",
  },
  avisos: {
    probar: "Probar aviso",
    programado: "Aviso en 10 s: sal de la app y espera",
    sinPermiso: "Sin permiso de notificaciones",
    tituloPrueba: "Ya Voy",
    cuerpoPrueba: "¡Prueba de aviso! Si suena, vamos bien.",
  },
  onboarding: {
    titulo: "Antes de empezar",
    intro: "¿Cuánto crees que tardas en cada cosa? Sin trampas: luego la app aprende de lo que midas de verdad.",
    minutos: "{n} min",
    listo: "Listo",
    error: "No he podido guardar tus tiempos. Inténtalo otra vez.",
  },
  humor: {
    empezarYa: [
      "¡Venga, que el reloj no espera!",
      "Hoy toca ponerse las pilas",
      "Cuanto antes empieces, antes llegas",
    ],
    llegasTarde: [
      "¡Venga, que a este paso llegas al postre! Te quedan {minutos} min",
      "Ojo, que te quedan {minutos} min y el sofá no cuenta como transporte",
    ],
  },
} as const;

type Marcadores<S extends string> = S extends `${string}{${infer M}}${infer R}`
  ? M | Marcadores<R>
  : never;

export function interpolar<const P extends string>(
  plantilla: P,
  valores: { [M in Marcadores<P>]: string | number },
): string {
  const mapa: Record<string, string | number> = valores;
  return plantilla.replace(/\{([^{}]+)\}/g, (_, nombre: string) => {
    if (!Object.prototype.hasOwnProperty.call(mapa, nombre)) {
      throw new Error(`Falta el valor del marcador {${nombre}}`);
    }
    return String(mapa[nombre]);
  });
}

export function elegirVariante<T>(
  variantes: readonly [T, ...T[]],
  azar: () => number = Math.random,
): T {
  if (variantes.length === 1) {
    return variantes[0];
  }
  return variantes[Math.floor(azar() * variantes.length)];
}
