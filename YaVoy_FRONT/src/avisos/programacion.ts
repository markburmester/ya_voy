import { calcularHorario } from '@/calculo/horario';
import { interpolar, textos } from '@/tema/textos';

export type TipoAviso =
  | 'preaviso'
  | 'inicio'
  | 'tarea'
  | 'salida'
  | 'recordatorioInicio'
  | 'recordatorioSalida'
  | 'revision';

export type AvisoProgramable = {
  tipo: TipoAviso;
  instante: number;
  titulo: string;
  cuerpo: string;
  datos: { tipo: TipoAviso; planId: number };
};

export type EntradaAvisos = {
  planId: number;
  horaPlan: number;
  margenMin: number;
  trayectoMin: number;
  colchonMin: number;
  preavisoMin: number;
  tareas: readonly { nombre: string; duracionMin: number }[];
  ahora: number;
};

export const MINUTOS_RECORDATORIO = 5;
export const MINUTOS_REVISION = 60;
export const MARGEN_FUTURO_MS = 5_000;

const MS_POR_MINUTO = 60_000;

export function armarAvisos(entrada: EntradaAvisos): AvisoProgramable[] {
  const { planId, horaPlan, preavisoMin, tareas, ahora } = entrada;
  if (!Number.isInteger(preavisoMin) || preavisoMin < 0) {
    throw new RangeError(`preavisoMin debe ser un entero mayor o igual que 0 (recibido ${preavisoMin})`);
  }
  const horario = calcularHorario({
    horaPlan: new Date(horaPlan),
    margenMin: entrada.margenMin,
    trayectoMin: entrada.trayectoMin,
    colchonMin: entrada.colchonMin,
    tareas,
  });
  const empezar = horario.horaEmpezar.getTime();
  const salida = horario.horaSalida.getTime();
  const t = textos.avisos;

  const avisos: AvisoProgramable[] = [];
  const anadir = (tipo: TipoAviso, instante: number, titulo: string, cuerpo: string) => {
    avisos.push({ tipo, instante, titulo, cuerpo, datos: { tipo, planId } });
  };

  if (preavisoMin > 0) {
    anadir(
      'preaviso',
      empezar - preavisoMin * MS_POR_MINUTO,
      t.preavisoTitulo,
      interpolar(t.preavisoCuerpo, { min: preavisoMin }),
    );
  }
  anadir('inicio', empezar, t.inicioTitulo, t.inicioCuerpo);
  horario.tareas.forEach((programada, i) => {
    if (i >= 1) {
      anadir(
        'tarea',
        programada.inicio.getTime(),
        t.tareaTitulo,
        interpolar(t.tareaCuerpo, { tarea: programada.tarea.nombre }),
      );
    }
  });
  anadir('salida', salida, t.salidaTitulo, t.salidaCuerpo);
  anadir(
    'recordatorioInicio',
    empezar + MINUTOS_RECORDATORIO * MS_POR_MINUTO,
    t.recordatorioInicioTitulo,
    interpolar(t.recordatorioInicioCuerpo, { min: MINUTOS_RECORDATORIO }),
  );
  anadir(
    'recordatorioSalida',
    salida + MINUTOS_RECORDATORIO * MS_POR_MINUTO,
    t.recordatorioSalidaTitulo,
    interpolar(t.recordatorioSalidaCuerpo, { min: MINUTOS_RECORDATORIO }),
  );
  anadir('revision', horaPlan + MINUTOS_REVISION * MS_POR_MINUTO, t.revisionTitulo, t.revisionCuerpo);

  // El orden de inserción es el de la tabla; el sort es estable, así que a igualdad se conserva.
  return avisos
    .filter((aviso) => aviso.instante > ahora + MARGEN_FUTURO_MS)
    .sort((a, b) => a.instante - b.instante);
}
