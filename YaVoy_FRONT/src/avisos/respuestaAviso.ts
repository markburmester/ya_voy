export type RespuestaAviso = { id: string; datos: unknown };

export interface FuenteRespuestas {
  escuchar(alRecibir: (respuesta: RespuestaAviso) => void): () => void;
  ultima(): Promise<RespuestaAviso | null>;
}

export function rutaDeAviso(datos: unknown): string | null {
  if (typeof datos === 'object' && datos !== null && (datos as { tipo?: unknown }).tipo === 'revision') {
    return '/revision';
  }
  return null;
}

export function seguirRespuestasDeAviso(
  fuente: FuenteRespuestas,
  navegar: (ruta: string) => void,
): () => void {
  let vigente = true;
  const atendidas = new Set<string>();

  function atender(respuesta: RespuestaAviso | null): void {
    if (!vigente || respuesta === null || atendidas.has(respuesta.id)) {
      return;
    }
    const ruta = rutaDeAviso(respuesta.datos);
    if (ruta === null) {
      return;
    }
    atendidas.add(respuesta.id);
    navegar(ruta);
  }

  let baja: () => void = () => {};
  try {
    baja = fuente.escuchar(atender);
  } catch (error) {
    console.error(error);
  }

  try {
    fuente.ultima().then(atender, (error: unknown) => console.error(error));
  } catch (error) {
    console.error(error);
  }

  return () => {
    vigente = false;
    try {
      baja();
    } catch (error) {
      console.error(error);
    }
  };
}
