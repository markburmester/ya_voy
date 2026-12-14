import { calcularHorario } from '@/calculo/horario';
import { formatearHora, type TareaDelResultado } from '@/calculo/pasoResultado';

export type FasePlan = 'antes' | 'preparando' | 'salida' | 'pasado';

export type EntradaPlanActivo = {
  horaPlan: number;
  margenMin: number;
  trayectoMin: number;
  colchonMin: number;
  tareas: readonly TareaDelResultado[];
  ahora: number;
};

export type FilaPlanActivo = {
  tareaId: number;
  nombre: string;
  duracionMin: number;
  inicio: string;
  fin: string;
  estado: 'hecha' | 'actual' | 'pendiente';
};

export type VistaPlanActivo = {
  fase: FasePlan;
  horaPlan: string;
  horaEmpezar: string;
  horaSalida: string;
  filas: FilaPlanActivo[];
  msParaEmpezar: number | null;
  msParaSalir: number | null;
  msParaElPlan: number | null;
  actual: { nombre: string; msRestantes: number } | null;
  siguiente: { nombre: string; msParaEmpezar: number } | null;
};

export function armarPlanActivo(entrada: EntradaPlanActivo): VistaPlanActivo {
  const { ahora } = entrada;
  const horario = calcularHorario({
    horaPlan: new Date(entrada.horaPlan),
    margenMin: entrada.margenMin,
    trayectoMin: entrada.trayectoMin,
    colchonMin: entrada.colchonMin,
    tareas: entrada.tareas,
  });
  const empezar = horario.horaEmpezar.getTime();
  const salida = horario.horaSalida.getTime();

  const fase: FasePlan =
    ahora < empezar ? 'antes' : ahora < salida ? 'preparando' : ahora < entrada.horaPlan ? 'salida' : 'pasado';

  const programadas = horario.tareas.map((programada) => ({
    tarea: programada.tarea,
    inicio: programada.inicio.getTime(),
    fin: programada.fin.getTime(),
  }));

  const indiceActual =
    fase === 'preparando' ? programadas.findIndex((p) => p.inicio <= ahora && ahora < p.fin) : -1;

  const filas: FilaPlanActivo[] = programadas.map((p, i) => {
    let estado: FilaPlanActivo['estado'];
    if (fase === 'antes') {
      estado = 'pendiente';
    } else if (fase === 'preparando') {
      estado = i === indiceActual ? 'actual' : p.fin <= ahora ? 'hecha' : 'pendiente';
    } else {
      estado = 'hecha';
    }
    return {
      tareaId: p.tarea.tareaId,
      nombre: p.tarea.nombre,
      duracionMin: p.tarea.duracionMin,
      inicio: formatearHora(p.inicio),
      fin: formatearHora(p.fin),
      estado,
    };
  });

  const actual =
    indiceActual >= 0
      ? { nombre: programadas[indiceActual].tarea.nombre, msRestantes: programadas[indiceActual].fin - ahora }
      : null;

  let siguiente: VistaPlanActivo['siguiente'] = null;
  if (indiceActual >= 0) {
    const proxima = programadas.slice(indiceActual + 1).find((p) => p.inicio > ahora);
    if (proxima) {
      siguiente = { nombre: proxima.tarea.nombre, msParaEmpezar: proxima.inicio - ahora };
    }
  }

  return {
    fase,
    horaPlan: formatearHora(entrada.horaPlan),
    horaEmpezar: formatearHora(horario.horaEmpezar),
    horaSalida: formatearHora(horario.horaSalida),
    filas,
    msParaEmpezar: fase === 'antes' ? empezar - ahora : null,
    msParaSalir: fase === 'antes' || fase === 'preparando' ? salida - ahora : null,
    msParaElPlan: fase === 'salida' ? entrada.horaPlan - ahora : null,
    actual,
    siguiente,
  };
}

export function formatearCuentaAtras(ms: number): string {
  if (!Number.isFinite(ms)) {
    throw new RangeError(`ms debe ser un número finito (recibido ${ms})`);
  }
  const total = Math.max(0, Math.ceil(ms / 1000));
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const segundos = total % 60;
  const dos = (n: number) => String(n).padStart(2, '0');
  return horas > 0 ? `${horas}:${dos(minutos)}:${dos(segundos)}` : `${dos(minutos)}:${dos(segundos)}`;
}
