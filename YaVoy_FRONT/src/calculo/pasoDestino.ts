import type { Destino } from '@/datos/tipos';

export const DESTINO_EN_CASA = { nombre: 'En casa', trayectoMin: 0, colchonMin: 0 } as const;

export function buscarDestinoEnCasa(destinos: Destino[]): Destino | null {
  const nombre = DESTINO_EN_CASA.nombre.toLocaleLowerCase('es');
  return (
    destinos.find(
      (d) =>
        d.nombre.trim().toLocaleLowerCase('es') === nombre &&
        d.trayectoMin === DESTINO_EN_CASA.trayectoMin &&
        d.colchonMin === DESTINO_EN_CASA.colchonMin,
    ) ?? null
  );
}

export function quitarDestinoEnCasa(destinos: Destino[]): Destino[] {
  const casa = buscarDestinoEnCasa(destinos);
  return destinos.filter((d) => d !== casa);
}
