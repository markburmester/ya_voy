export type EstadoPlan = 'activo' | 'cancelado' | 'terminado';

export type Tarea = {
  id: number;
  nombre: string;
  orden: number;
  estimacionMin: number;
  predefinida: boolean;
};

export type Medicion = { id: number; tareaId: number; minutos: number; medidaEn: number };

export type Destino = { id: number; nombre: string; trayectoMin: number; colchonMin: number };

export type TareaDePlan = { tareaId: number; nombre: string; duracionMin: number };

export type Plan = {
  id: number;
  nombre: string | null;
  horaPlan: number;
  destinoId: number;
  estado: EstadoPlan;
  minutosTarde: number | null;
  creadoEn: number;
  tareas: TareaDePlan[];
};

export type DatosPlan = {
  nombre: string | null;
  horaPlan: number;
  destinoId: number;
  tareas: { tareaId: number; duracionMin: number }[];
};

export type CierreRevision = {
  minutosTarde: number;
  mediciones: { tareaId: number; minutos: number }[];
  trayectoMin: number | null;
};

export type Ajustes = { margenMin: number; preavisoMin: number };

export class ErrorDatos extends Error {}
