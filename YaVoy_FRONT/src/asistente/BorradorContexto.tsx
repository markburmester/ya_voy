import { createContext, useContext, useMemo, useReducer, type JSX, type ReactNode } from 'react';

import {
  BORRADOR_VACIO,
  reducirBorrador,
  type AccionBorrador,
  type Borrador,
} from '@/asistente/borrador';

type ValorBorrador = { borrador: Borrador; despachar: (accion: AccionBorrador) => void };

const BorradorContexto = createContext<ValorBorrador | null>(null);

export function BorradorProveedor({ children }: { children: ReactNode }): JSX.Element {
  const [borrador, despachar] = useReducer(reducirBorrador, BORRADOR_VACIO);
  const valor = useMemo(() => ({ borrador, despachar }), [borrador]);
  return <BorradorContexto.Provider value={valor}>{children}</BorradorContexto.Provider>;
}

export function useBorrador(): ValorBorrador {
  const valor = useContext(BorradorContexto);
  if (valor === null) {
    throw new Error('useBorrador debe usarse dentro de BorradorProveedor (layout de plan/)');
  }
  return valor;
}
