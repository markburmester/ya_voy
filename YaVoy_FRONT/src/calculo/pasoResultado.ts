import { calcularHorario } from '@/calculo/horario';

export type TareaDelResultado = { tareaId: number; nombre: string; duracionMin: number };

export type EntradaResultado = {
  horaPlan: number;
  margenMin: number;
  trayectoMin: number;
  colchonMin: number;
  tareas: readonly TareaDelResultado[];
  ahora: number;
};

export type FilaResultado = {
  tareaId: number;
  nombre: string;
  duracionMin: number;
  inicio: string;
  fin: string;
};

export type VistaResultado = {
  horaPlan: string;
  horaEmpezar: string;
  horaSalida: string;
  filas: FilaResultado[];
  yaTarde: boolean;
};

export function formatearHora(instante: number | Date): string {
  const fecha = instante instanceof Date ? instante : new Date(instante);
  if (Number.isNaN(fecha.getTime())) {
    throw new RangeError('instante no es una fecha válida');
  }
  const horas = String(fecha.getHours()).padStart(2, '0');
  const minutos = String(fecha.getMinutes()).padStart(2, '0');
  return `${horas}:${minutos}`;
}

export function armarResultado(entrada: EntradaResultado): VistaResultado {
  const horario = calcularHorario({
    horaPlan: new Date(entrada.horaPlan),
    margenMin: entrada.margenMin,
    trayectoMin: entrada.trayectoMin,
    colchonMin: entrada.colchonMin,
    tareas: entrada.tareas,
  });

  return {
    horaPlan: formatearHora(entrada.horaPlan),
    horaEmpezar: formatearHora(horario.horaEmpezar),
    horaSalida: formatearHora(horario.horaSalida),
    filas: horario.tareas.map((programada) => ({
      tareaId: programada.tarea.tareaId,
      nombre: programada.tarea.nombre,
      duracionMin: programada.tarea.duracionMin,
      inicio: formatearHora(programada.inicio),
      fin: formatearHora(programada.fin),
    })),
    yaTarde: horario.horaEmpezar.getTime() < entrada.ahora,
  };
}
