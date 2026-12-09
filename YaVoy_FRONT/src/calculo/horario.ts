export type TareaConDuracion = {
  duracionMin: number;
};

export type EntradaHorario<T extends TareaConDuracion = TareaConDuracion> = {
  horaPlan: Date;
  margenMin: number;
  trayectoMin: number;
  colchonMin: number;
  tareas: readonly T[];
};

export type TareaProgramada<T extends TareaConDuracion = TareaConDuracion> = {
  tarea: T;
  inicio: Date;
  fin: Date;
};

export type Horario<T extends TareaConDuracion = TareaConDuracion> = {
  horaSalida: Date;
  horaEmpezar: Date;
  tareas: TareaProgramada<T>[];
};

const MS_POR_MINUTO = 60_000;

function comprobarMinutos(campo: string, valor: number): void {
  if (!Number.isInteger(valor) || valor < 0) {
    throw new RangeError(
      `${campo} debe ser un entero mayor o igual que 0 (recibido ${valor})`,
    );
  }
}

export function calcularHorario<T extends TareaConDuracion>(
  entrada: EntradaHorario<T>,
): Horario<T> {
  const { horaPlan, margenMin, trayectoMin, colchonMin, tareas } = entrada;

  if (Number.isNaN(horaPlan.getTime())) {
    throw new RangeError("horaPlan no es una fecha válida");
  }
  comprobarMinutos("margenMin", margenMin);
  comprobarMinutos("trayectoMin", trayectoMin);
  comprobarMinutos("colchonMin", colchonMin);
  tareas.forEach((tarea, i) =>
    comprobarMinutos(`tareas[${i}].duracionMin`, tarea.duracionMin),
  );

  const horaSalida = new Date(
    horaPlan.getTime() - (margenMin + trayectoMin + colchonMin) * MS_POR_MINUTO,
  );

  const duracionTotalMin = tareas.reduce((suma, t) => suma + t.duracionMin, 0);
  const horaEmpezar = new Date(
    horaSalida.getTime() - duracionTotalMin * MS_POR_MINUTO,
  );

  let cursor = horaEmpezar.getTime();
  const programadas: TareaProgramada<T>[] = tareas.map((tarea) => {
    const inicio = new Date(cursor);
    cursor += tarea.duracionMin * MS_POR_MINUTO;
    return { tarea, inicio, fin: new Date(cursor) };
  });

  return { horaSalida, horaEmpezar, tareas: programadas };
}
