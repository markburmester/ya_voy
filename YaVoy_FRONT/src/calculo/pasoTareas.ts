import type { FilaPerfil } from '@/calculo/perfil';
import type { DatosPlan } from '@/datos/tipos';

export type Sentido = 'arriba' | 'abajo';

export function marcarTarea(
  elegidas: readonly number[],
  id: number,
  ordenPorDefecto: readonly number[],
): number[] {
  const posicionNueva = ordenPorDefecto.indexOf(id);
  if (elegidas.includes(id) || posicionNueva === -1) {
    return [...elegidas];
  }
  const antes = elegidas.findIndex((elegida) => ordenPorDefecto.indexOf(elegida) > posicionNueva);
  const resultado = [...elegidas];
  if (antes === -1) {
    resultado.push(id);
  } else {
    resultado.splice(antes, 0, id);
  }
  return resultado;
}

export function quitarTarea(elegidas: readonly number[], id: number): number[] {
  return elegidas.filter((elegida) => elegida !== id);
}

export function moverTarea(elegidas: readonly number[], id: number, sentido: Sentido): number[] {
  const indice = elegidas.indexOf(id);
  const vecino = sentido === 'arriba' ? indice - 1 : indice + 1;
  const resultado = [...elegidas];
  if (indice === -1 || vecino < 0 || vecino >= resultado.length) {
    return resultado;
  }
  [resultado[indice], resultado[vecino]] = [resultado[vecino], resultado[indice]];
  return resultado;
}

export function restaurarElegidas(
  guardadas: DatosPlan['tareas'],
  ordenPorDefecto: readonly number[],
): number[] {
  const ids: number[] = [];
  for (const { tareaId } of guardadas) {
    if (ordenPorDefecto.includes(tareaId) && !ids.includes(tareaId)) {
      ids.push(tareaId);
    }
  }
  return ids;
}

export function sumarMinutos(elegidas: readonly number[], filas: readonly FilaPerfil[]): number {
  return elegidas.reduce((total, id) => {
    const fila = filas.find((candidata) => candidata.id === id);
    return total + (fila?.pesimistaMin ?? 0);
  }, 0);
}

export function aTareasDelBorrador(
  elegidas: readonly number[],
  filas: readonly FilaPerfil[],
): DatosPlan['tareas'] {
  return elegidas.flatMap((id) => {
    const fila = filas.find((candidata) => candidata.id === id);
    return fila ? [{ tareaId: id, duracionMin: fila.pesimistaMin }] : [];
  });
}
