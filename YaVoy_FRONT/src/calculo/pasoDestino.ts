import type { Destino } from '@/datos/tipos';

export const DESTINO_EN_CASA = { nombre: 'En casa', trayectoMin: 0, colchonMin: 0 } as const;

export function esDestinoEnCasa(d: Pick<Destino, 'nombre' | 'trayectoMin' | 'colchonMin'>): boolean {
  return (
    d.nombre.trim().toLocaleLowerCase('es') === DESTINO_EN_CASA.nombre.toLocaleLowerCase('es') &&
    d.trayectoMin === DESTINO_EN_CASA.trayectoMin &&
    d.colchonMin === DESTINO_EN_CASA.colchonMin
  );
}

export function buscarDestinoEnCasa(destinos: Destino[]): Destino | null {
  return destinos.find(esDestinoEnCasa) ?? null;
}

export function quitarDestinoEnCasa(destinos: Destino[]): Destino[] {
  const casa = buscarDestinoEnCasa(destinos);
  return destinos.filter((d) => d !== casa);
}
