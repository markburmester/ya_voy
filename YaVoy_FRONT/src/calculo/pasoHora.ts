export const PASO_MINUTOS = 5;
export const LONGITUD_MAX_NOMBRE = 40;

export type HoraDelDia = { horas: number; minutos: number };

export type EntradaPasoHora = { horas: number; minutos: number; nombre: string };

export type ResultadoPasoHora =
  | { ok: true; horaPlan: number; nombre: string | null }
  | { ok: false; errorHora?: 'pasada'; errorNombre?: 'largo' };

const MINUTOS_POR_DIA = 24 * 60;

export function horaInicial(ahora: number): HoraDelDia | null {
  const fecha = new Date(ahora);
  const minutoDelDia = fecha.getHours() * 60 + fecha.getMinutes();
  const siguiente = (Math.floor(minutoDelDia / PASO_MINUTOS) + 1) * PASO_MINUTOS;
  if (siguiente >= MINUTOS_POR_DIA) {
    return null;
  }
  return { horas: Math.floor(siguiente / 60), minutos: siguiente % 60 };
}

export function validarPasoHora(entrada: EntradaPasoHora, ahora: number): ResultadoPasoHora {
  const { horas, minutos } = entrada;
  if (!Number.isInteger(horas) || horas < 0 || horas > 23) {
    throw new RangeError(`Horas fuera de rango: ${horas}`);
  }
  if (!Number.isInteger(minutos) || minutos < 0 || minutos > 59) {
    throw new RangeError(`Minutos fuera de rango: ${minutos}`);
  }

  const hoy = new Date(ahora);
  const horaPlan = new Date(
    hoy.getFullYear(),
    hoy.getMonth(),
    hoy.getDate(),
    horas,
    minutos,
    0,
    0,
  ).getTime();
  const nombre = entrada.nombre.trim();

  const errorHora = horaPlan > ahora ? undefined : ('pasada' as const);
  const errorNombre = nombre.length > LONGITUD_MAX_NOMBRE ? ('largo' as const) : undefined;

  if (errorHora || errorNombre) {
    return {
      ok: false,
      ...(errorHora ? { errorHora } : {}),
      ...(errorNombre ? { errorNombre } : {}),
    };
  }
  return { ok: true, horaPlan, nombre: nombre === '' ? null : nombre };
}

// Cada columna gira por separado: las horas dan la vuelta 23↔0 y los minutos 55↔0 sin tocar la hora.
export function ajustarHoraDelDia(
  hora: HoraDelDia,
  columna: 'horas' | 'minutos',
  sentido: 1 | -1,
): HoraDelDia {
  if (columna === 'horas') {
    return { ...hora, horas: (hora.horas + sentido + 24) % 24 };
  }
  return { ...hora, minutos: (hora.minutos + sentido * PASO_MINUTOS + 60) % 60 };
}
