export type Rango = { minimo: number; maximo: number };

export const RANGOS = {
  margenMin: { minimo: 0, maximo: 60 },
  preavisoMin: { minimo: 0, maximo: 120 },
  trayectoMin: { minimo: 0, maximo: 240 },
  colchonMin: { minimo: 0, maximo: 60 },
} as const satisfies Record<string, Rango>;

export const COLCHON_POR_DEFECTO_MIN = 5;

const ENTERO = /^-?\d+$/;

export type ErrorMinutos = "vacio" | "noEntero" | "fueraDeRango";
export type ResultadoMinutos =
  | { ok: true; valor: number }
  | { ok: false; error: ErrorMinutos };

export function validarMinutos(texto: string, rango: Rango): ResultadoMinutos {
  const limpio = texto.trim();
  if (limpio === "") {
    return { ok: false, error: "vacio" };
  }
  if (!ENTERO.test(limpio)) {
    return { ok: false, error: "noEntero" };
  }
  const valor = Number(limpio);
  if (valor < rango.minimo || valor > rango.maximo) {
    return { ok: false, error: "fueraDeRango" };
  }
  return { ok: true, valor };
}

export function ajustarMinutos(texto: string, delta: 1 | -1, rango: Rango): string {
  const limpio = texto.trim();
  if (!ENTERO.test(limpio)) {
    return String(rango.minimo);
  }
  const nuevo = Math.min(rango.maximo, Math.max(rango.minimo, Number(limpio) + delta));
  return String(nuevo);
}

export type ResultadoAjustes =
  | { ok: true; ajustes: { margenMin: number; preavisoMin: number } }
  | { ok: false; errores: { margenMin?: ErrorMinutos; preavisoMin?: ErrorMinutos } };

export function validarAjustes(entrada: { margen: string; preaviso: string }): ResultadoAjustes {
  const margen = validarMinutos(entrada.margen, RANGOS.margenMin);
  const preaviso = validarMinutos(entrada.preaviso, RANGOS.preavisoMin);
  if (margen.ok && preaviso.ok) {
    return { ok: true, ajustes: { margenMin: margen.valor, preavisoMin: preaviso.valor } };
  }
  const errores: { margenMin?: ErrorMinutos; preavisoMin?: ErrorMinutos } = {};
  if (!margen.ok) {
    errores.margenMin = margen.error;
  }
  if (!preaviso.ok) {
    errores.preavisoMin = preaviso.error;
  }
  return { ok: false, errores };
}

export type ErrorNombre = "vacio";
export type ResultadoDestino =
  | { ok: true; destino: { nombre: string; trayectoMin: number; colchonMin: number } }
  | {
      ok: false;
      errores: { nombre?: ErrorNombre; trayectoMin?: ErrorMinutos; colchonMin?: ErrorMinutos };
    };

export function validarDestino(entrada: {
  nombre: string;
  trayecto: string;
  colchon: string;
}): ResultadoDestino {
  const nombre = entrada.nombre.trim();
  const trayecto = validarMinutos(entrada.trayecto, RANGOS.trayectoMin);
  const colchon = validarMinutos(entrada.colchon, RANGOS.colchonMin);
  if (nombre !== "" && trayecto.ok && colchon.ok) {
    return {
      ok: true,
      destino: { nombre, trayectoMin: trayecto.valor, colchonMin: colchon.valor },
    };
  }
  const errores: { nombre?: ErrorNombre; trayectoMin?: ErrorMinutos; colchonMin?: ErrorMinutos } =
    {};
  if (nombre === "") {
    errores.nombre = "vacio";
  }
  if (!trayecto.ok) {
    errores.trayectoMin = trayecto.error;
  }
  if (!colchon.ok) {
    errores.colchonMin = colchon.error;
  }
  return { ok: false, errores };
}
