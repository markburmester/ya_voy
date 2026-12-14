import type { BaseDatos, Parametro } from '@/datos/baseDatos';
import {
  ErrorDatos,
  type Ajustes,
  type CierreRevision,
  type DatosPlan,
  type Destino,
  type EstadoPlan,
  type Medicion,
  type Plan,
  type Tarea,
  type TareaDePlan,
} from '@/datos/tipos';

export type Repositorio = {
  tareas: {
    listar(): Promise<Tarea[]>;
    obtener(id: number): Promise<Tarea | null>;
    crear(datos: { nombre: string; estimacionMin: number }): Promise<Tarea>;
    renombrar(id: number, nombre: string): Promise<void>;
    fijarEstimacion(id: number, estimacionMin: number): Promise<void>;
    archivar(id: number): Promise<void>;
  };
  mediciones: {
    registrar(tareaId: number, minutos: number, medidaEn: number): Promise<Medicion>;
    ultimas(tareaId: number, limite: number): Promise<Medicion[]>;
  };
  destinos: {
    listar(): Promise<Destino[]>;
    obtener(id: number): Promise<Destino | null>;
    crear(datos: { nombre: string; trayectoMin: number; colchonMin?: number }): Promise<Destino>;
    actualizar(
      id: number,
      cambios: { nombre?: string; trayectoMin?: number; colchonMin?: number },
    ): Promise<void>;
    archivar(id: number): Promise<void>;
  };
  planes: {
    crear(datos: DatosPlan, creadoEn: number): Promise<Plan>;
    obtenerActivo(): Promise<Plan | null>;
    reemplazarActivo(id: number, datos: DatosPlan): Promise<Plan>;
    cancelar(id: number): Promise<void>;
    terminar(id: number, minutosTarde: number | null): Promise<void>;
    cerrarRevision(id: number, cierre: CierreRevision, medidaEn: number): Promise<void>;
    listarHistorial(): Promise<Plan[]>;
  };
  ajustes: {
    leer(): Promise<Ajustes>;
    guardar(cambios: Partial<Ajustes>): Promise<Ajustes>;
  };
  onboarding: {
    hecho(): Promise<boolean>;
    completar(estimaciones: { tareaId: number; estimacionMin: number }[]): Promise<void>;
  };
};

type FilaTarea = {
  id: number;
  nombre: string;
  orden: number;
  estimacion_min: number;
  predefinida: number;
  archivada: number;
};
type FilaMedicion = { id: number; tarea_id: number; minutos: number; medida_en: number };
type FilaDestino = {
  id: number;
  nombre: string;
  trayecto_min: number;
  colchon_min: number;
  archivado: number;
};
type FilaPlan = {
  id: number;
  nombre: string | null;
  hora_plan: number;
  destino_id: number;
  estado: EstadoPlan;
  minutos_tarde: number | null;
  creado_en: number;
};
type FilaAjustes = { margen_min: number; preaviso_min: number };

const COLUMNAS_TAREA = 'id, nombre, orden, estimacion_min, predefinida, archivada';
const COLUMNAS_DESTINO = 'id, nombre, trayecto_min, colchon_min, archivado';
const COLUMNAS_PLAN = 'id, nombre, hora_plan, destino_id, estado, minutos_tarde, creado_en';

function aTarea(fila: FilaTarea): Tarea {
  return {
    id: fila.id,
    nombre: fila.nombre,
    orden: fila.orden,
    estimacionMin: fila.estimacion_min,
    predefinida: fila.predefinida === 1,
  };
}

function aMedicion(fila: FilaMedicion): Medicion {
  return { id: fila.id, tareaId: fila.tarea_id, minutos: fila.minutos, medidaEn: fila.medida_en };
}

function aDestino(fila: FilaDestino): Destino {
  return {
    id: fila.id,
    nombre: fila.nombre,
    trayectoMin: fila.trayecto_min,
    colchonMin: fila.colchon_min,
  };
}

function validarNombre(valor: unknown, campo: string): string {
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new ErrorDatos(`${campo} no puede estar vacío`);
  }
  return valor.trim();
}

function validarEntero(valor: unknown, minimo: number, campo: string): number {
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < minimo) {
    throw new ErrorDatos(`${campo} debe ser un entero mayor o igual que ${minimo}`);
  }
  return valor;
}

export function crearRepositorio(db: BaseDatos): Repositorio {
  async function filaTarea(id: number): Promise<FilaTarea> {
    const fila = await db.getFirstAsync<FilaTarea>(
      `SELECT ${COLUMNAS_TAREA} FROM tareas WHERE id = ?`,
      [id],
    );
    if (!fila) {
      throw new ErrorDatos(`La tarea ${id} no existe`);
    }
    return fila;
  }

  async function filaTareaActiva(id: number): Promise<FilaTarea> {
    const fila = await filaTarea(id);
    if (fila.archivada === 1) {
      throw new ErrorDatos(`La tarea ${id} está archivada`);
    }
    return fila;
  }

  async function filaDestino(id: number): Promise<FilaDestino> {
    const fila = await db.getFirstAsync<FilaDestino>(
      `SELECT ${COLUMNAS_DESTINO} FROM destinos WHERE id = ?`,
      [id],
    );
    if (!fila) {
      throw new ErrorDatos(`El destino ${id} no existe`);
    }
    return fila;
  }

  async function filaPlan(id: number): Promise<FilaPlan> {
    const fila = await db.getFirstAsync<FilaPlan>(
      `SELECT ${COLUMNAS_PLAN} FROM planes WHERE id = ?`,
      [id],
    );
    if (!fila) {
      throw new ErrorDatos(`El plan ${id} no existe`);
    }
    return fila;
  }

  async function filaPlanActivo(id: number): Promise<FilaPlan> {
    const fila = await filaPlan(id);
    if (fila.estado !== 'activo') {
      throw new ErrorDatos(`El plan ${id} no está activo`);
    }
    return fila;
  }

  async function tareasDelPlan(planId: number): Promise<TareaDePlan[]> {
    const filas = await db.getAllAsync<{ tarea_id: number; nombre: string; duracion_min: number }>(
      `SELECT pt.tarea_id, t.nombre, pt.duracion_min
       FROM plan_tareas pt JOIN tareas t ON t.id = pt.tarea_id
       WHERE pt.plan_id = ? ORDER BY pt.posicion`,
      [planId],
    );
    return filas.map((f) => ({ tareaId: f.tarea_id, nombre: f.nombre, duracionMin: f.duracion_min }));
  }

  async function aPlan(fila: FilaPlan): Promise<Plan> {
    return {
      id: fila.id,
      nombre: fila.nombre,
      horaPlan: fila.hora_plan,
      destinoId: fila.destino_id,
      estado: fila.estado,
      minutosTarde: fila.minutos_tarde,
      creadoEn: fila.creado_en,
      tareas: await tareasDelPlan(fila.id),
    };
  }

  async function validarDatosPlan(datos: DatosPlan): Promise<string | null> {
    const nombre = datos.nombre === null ? null : validarNombre(datos.nombre, 'El nombre del plan');
    validarEntero(datos.horaPlan, Number.MIN_SAFE_INTEGER, 'horaPlan');
    const destino = await filaDestino(datos.destinoId);
    if (destino.archivado === 1) {
      throw new ErrorDatos(`El destino ${datos.destinoId} está archivado`);
    }
    if (datos.tareas.length === 0) {
      throw new ErrorDatos('El plan necesita al menos una tarea');
    }
    const vistas = new Set<number>();
    for (const item of datos.tareas) {
      validarEntero(item.duracionMin, 1, 'duracionMin');
      if (vistas.has(item.tareaId)) {
        throw new ErrorDatos(`La tarea ${item.tareaId} está repetida en el plan`);
      }
      vistas.add(item.tareaId);
      const tarea = await filaTarea(item.tareaId);
      if (tarea.archivada === 1) {
        throw new ErrorDatos(`La tarea ${item.tareaId} está archivada`);
      }
    }
    return nombre;
  }

  async function insertarTareasDelPlan(planId: number, tareas: DatosPlan['tareas']): Promise<void> {
    for (const [posicion, item] of tareas.entries()) {
      await db.runAsync(
        'INSERT INTO plan_tareas (plan_id, posicion, tarea_id, duracion_min) VALUES (?, ?, ?, ?)',
        [planId, posicion, item.tareaId, item.duracionMin],
      );
    }
  }

  const tareas: Repositorio['tareas'] = {
    async listar() {
      const filas = await db.getAllAsync<FilaTarea>(
        `SELECT ${COLUMNAS_TAREA} FROM tareas WHERE archivada = 0 ORDER BY orden`,
      );
      return filas.map(aTarea);
    },

    async obtener(id) {
      const fila = await db.getFirstAsync<FilaTarea>(
        `SELECT ${COLUMNAS_TAREA} FROM tareas WHERE id = ?`,
        [id],
      );
      return fila ? aTarea(fila) : null;
    },

    async crear(datos) {
      const nombre = validarNombre(datos.nombre, 'El nombre de la tarea');
      const estimacionMin = validarEntero(datos.estimacionMin, 1, 'estimacionMin');
      let creada: Tarea | undefined;
      await db.withTransactionAsync(async () => {
        const maximo = await db.getFirstAsync<{ maximo: number | null }>(
          'SELECT MAX(orden) AS maximo FROM tareas',
        );
        const orden = (maximo?.maximo ?? 0) + 1;
        const { lastInsertRowId } = await db.runAsync(
          'INSERT INTO tareas (nombre, orden, estimacion_min, predefinida) VALUES (?, ?, ?, 0)',
          [nombre, orden, estimacionMin],
        );
        creada = aTarea(await filaTarea(lastInsertRowId));
      });
      return creada as Tarea;
    },

    async renombrar(id, nombre) {
      const limpio = validarNombre(nombre, 'El nombre de la tarea');
      await filaTareaActiva(id);
      await db.runAsync('UPDATE tareas SET nombre = ? WHERE id = ?', [limpio, id]);
    },

    async fijarEstimacion(id, estimacionMin) {
      validarEntero(estimacionMin, 1, 'estimacionMin');
      await filaTareaActiva(id);
      await db.runAsync('UPDATE tareas SET estimacion_min = ? WHERE id = ?', [estimacionMin, id]);
    },

    async archivar(id) {
      const fila = await filaTarea(id);
      if (fila.predefinida === 1) {
        throw new ErrorDatos('Una tarea predefinida no se puede archivar');
      }
      await db.runAsync('UPDATE tareas SET archivada = 1 WHERE id = ?', [id]);
    },
  };

  const mediciones: Repositorio['mediciones'] = {
    async registrar(tareaId, minutos, medidaEn) {
      validarEntero(minutos, 1, 'minutos');
      validarEntero(medidaEn, Number.MIN_SAFE_INTEGER, 'medidaEn');
      await filaTarea(tareaId);
      const { lastInsertRowId } = await db.runAsync(
        'INSERT INTO mediciones (tarea_id, minutos, medida_en) VALUES (?, ?, ?)',
        [tareaId, minutos, medidaEn],
      );
      return { id: lastInsertRowId, tareaId, minutos, medidaEn };
    },

    async ultimas(tareaId, limite) {
      validarEntero(limite, 1, 'limite');
      await filaTarea(tareaId);
      const filas = await db.getAllAsync<FilaMedicion>(
        `SELECT id, tarea_id, minutos, medida_en FROM mediciones
         WHERE tarea_id = ? ORDER BY medida_en DESC, id DESC LIMIT ?`,
        [tareaId, limite],
      );
      return filas.map(aMedicion);
    },
  };

  const destinos: Repositorio['destinos'] = {
    async listar() {
      const filas = await db.getAllAsync<FilaDestino>(
        `SELECT ${COLUMNAS_DESTINO} FROM destinos WHERE archivado = 0 ORDER BY id`,
      );
      // COLLATE NOCASE solo pliega mayúsculas ASCII: el orden lo hace localeCompare.
      return filas
        .map(aDestino)
        .sort(
          (a, b) =>
            a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }) || a.id - b.id,
        );
    },

    async obtener(id) {
      const fila = await db.getFirstAsync<FilaDestino>(
        `SELECT ${COLUMNAS_DESTINO} FROM destinos WHERE id = ?`,
        [id],
      );
      return fila ? aDestino(fila) : null;
    },

    async crear(datos) {
      const nombre = validarNombre(datos.nombre, 'El nombre del destino');
      const trayectoMin = validarEntero(datos.trayectoMin, 0, 'trayectoMin');
      const colchonMin = validarEntero(datos.colchonMin ?? 5, 0, 'colchonMin');
      const { lastInsertRowId } = await db.runAsync(
        'INSERT INTO destinos (nombre, trayecto_min, colchon_min) VALUES (?, ?, ?)',
        [nombre, trayectoMin, colchonMin],
      );
      return { id: lastInsertRowId, nombre, trayectoMin, colchonMin };
    },

    async actualizar(id, cambios) {
      const columnas: string[] = [];
      const valores: Parametro[] = [];
      if (cambios.nombre !== undefined) {
        columnas.push('nombre = ?');
        valores.push(validarNombre(cambios.nombre, 'El nombre del destino'));
      }
      if (cambios.trayectoMin !== undefined) {
        columnas.push('trayecto_min = ?');
        valores.push(validarEntero(cambios.trayectoMin, 0, 'trayectoMin'));
      }
      if (cambios.colchonMin !== undefined) {
        columnas.push('colchon_min = ?');
        valores.push(validarEntero(cambios.colchonMin, 0, 'colchonMin'));
      }
      const fila = await filaDestino(id);
      if (fila.archivado === 1) {
        throw new ErrorDatos(`El destino ${id} está archivado`);
      }
      if (columnas.length === 0) {
        return;
      }
      await db.runAsync(`UPDATE destinos SET ${columnas.join(', ')} WHERE id = ?`, [...valores, id]);
    },

    async archivar(id) {
      await filaDestino(id);
      await db.runAsync('UPDATE destinos SET archivado = 1 WHERE id = ?', [id]);
    },
  };

  const planes: Repositorio['planes'] = {
    async crear(datos, creadoEn) {
      validarEntero(creadoEn, Number.MIN_SAFE_INTEGER, 'creadoEn');
      let creado: Plan | undefined;
      await db.withTransactionAsync(async () => {
        const activo = await db.getFirstAsync<{ id: number }>(
          "SELECT id FROM planes WHERE estado = 'activo'",
        );
        if (activo) {
          throw new ErrorDatos('Ya hay un plan activo');
        }
        const nombre = await validarDatosPlan(datos);
        const { lastInsertRowId } = await db.runAsync(
          `INSERT INTO planes (nombre, hora_plan, destino_id, estado, creado_en)
           VALUES (?, ?, ?, 'activo', ?)`,
          [nombre, datos.horaPlan, datos.destinoId, creadoEn],
        );
        await insertarTareasDelPlan(lastInsertRowId, datos.tareas);
        creado = await aPlan(await filaPlan(lastInsertRowId));
      });
      return creado as Plan;
    },

    async obtenerActivo() {
      const fila = await db.getFirstAsync<FilaPlan>(
        `SELECT ${COLUMNAS_PLAN} FROM planes WHERE estado = 'activo'`,
      );
      return fila ? aPlan(fila) : null;
    },

    async reemplazarActivo(id, datos) {
      let actualizado: Plan | undefined;
      await db.withTransactionAsync(async () => {
        await filaPlanActivo(id);
        const nombre = await validarDatosPlan(datos);
        await db.runAsync('UPDATE planes SET nombre = ?, hora_plan = ?, destino_id = ? WHERE id = ?', [
          nombre,
          datos.horaPlan,
          datos.destinoId,
          id,
        ]);
        await db.runAsync('DELETE FROM plan_tareas WHERE plan_id = ?', [id]);
        await insertarTareasDelPlan(id, datos.tareas);
        actualizado = await aPlan(await filaPlan(id));
      });
      return actualizado as Plan;
    },

    async cancelar(id) {
      await filaPlanActivo(id);
      await db.runAsync("UPDATE planes SET estado = 'cancelado' WHERE id = ?", [id]);
    },

    async terminar(id, minutosTarde) {
      if (minutosTarde !== null) {
        validarEntero(minutosTarde, 0, 'minutosTarde');
      }
      await filaPlanActivo(id);
      await db.runAsync("UPDATE planes SET estado = 'terminado', minutos_tarde = ? WHERE id = ?", [
        minutosTarde,
        id,
      ]);
    },

    async cerrarRevision(id, cierre, medidaEn) {
      await db.withTransactionAsync(async () => {
        const plan = await filaPlanActivo(id);
        const minutosTarde = validarEntero(cierre.minutosTarde, 0, 'minutosTarde');
        const trayectoMin =
          cierre.trayectoMin === null ? null : validarEntero(cierre.trayectoMin, 0, 'trayectoMin');
        const delPlan = new Set((await tareasDelPlan(id)).map((t) => t.tareaId));
        const vistas = new Set<number>();
        for (const item of cierre.mediciones) {
          validarEntero(item.minutos, 1, 'minutos');
          if (!delPlan.has(item.tareaId)) {
            throw new ErrorDatos(`La tarea ${item.tareaId} no está en el plan ${id}`);
          }
          if (vistas.has(item.tareaId)) {
            throw new ErrorDatos(`La tarea ${item.tareaId} está repetida en la revisión`);
          }
          vistas.add(item.tareaId);
        }
        for (const item of cierre.mediciones) {
          await mediciones.registrar(item.tareaId, item.minutos, medidaEn);
        }
        if (trayectoMin !== null) {
          const destino = await filaDestino(plan.destino_id);
          if (destino.archivado === 0) {
            await db.runAsync('UPDATE destinos SET trayecto_min = ? WHERE id = ?', [
              trayectoMin,
              destino.id,
            ]);
          }
        }
        await db.runAsync("UPDATE planes SET estado = 'terminado', minutos_tarde = ? WHERE id = ?", [
          minutosTarde,
          id,
        ]);
      });
    },

    async listarHistorial() {
      const filas = await db.getAllAsync<FilaPlan>(
        `SELECT ${COLUMNAS_PLAN} FROM planes WHERE estado IN ('cancelado', 'terminado')
         ORDER BY hora_plan DESC, id DESC`,
      );
      const historial: Plan[] = [];
      for (const fila of filas) {
        historial.push(await aPlan(fila));
      }
      return historial;
    },
  };

  const ajustes: Repositorio['ajustes'] = {
    async leer() {
      const fila = await db.getFirstAsync<FilaAjustes>(
        'SELECT margen_min, preaviso_min FROM ajustes WHERE id = 1',
      );
      if (!fila) {
        throw new ErrorDatos('Faltan los ajustes');
      }
      return { margenMin: fila.margen_min, preavisoMin: fila.preaviso_min };
    },

    async guardar(cambios) {
      const columnas: string[] = [];
      const valores: Parametro[] = [];
      if (cambios.margenMin !== undefined) {
        columnas.push('margen_min = ?');
        valores.push(validarEntero(cambios.margenMin, 0, 'margenMin'));
      }
      if (cambios.preavisoMin !== undefined) {
        columnas.push('preaviso_min = ?');
        valores.push(validarEntero(cambios.preavisoMin, 0, 'preavisoMin'));
      }
      if (columnas.length > 0) {
        await db.runAsync(`UPDATE ajustes SET ${columnas.join(', ')} WHERE id = 1`, valores);
      }
      return ajustes.leer();
    },
  };

  const onboarding: Repositorio['onboarding'] = {
    async hecho() {
      const fila = await db.getFirstAsync<{ onboarding_hecho: number }>(
        'SELECT onboarding_hecho FROM ajustes WHERE id = 1',
      );
      if (!fila) {
        throw new ErrorDatos('Faltan los ajustes');
      }
      return fila.onboarding_hecho === 1;
    },

    async completar(estimaciones) {
      await db.withTransactionAsync(async () => {
        if (await onboarding.hecho()) {
          throw new ErrorDatos('El onboarding ya está hecho');
        }
        const vistas = new Set<number>();
        for (const item of estimaciones) {
          validarEntero(item.estimacionMin, 1, 'estimacionMin');
          if (vistas.has(item.tareaId)) {
            throw new ErrorDatos(`La tarea ${item.tareaId} está repetida`);
          }
          vistas.add(item.tareaId);
          const tarea = await filaTarea(item.tareaId);
          if (tarea.predefinida !== 1) {
            throw new ErrorDatos(`La tarea ${item.tareaId} no es predefinida`);
          }
        }
        for (const item of estimaciones) {
          await db.runAsync('UPDATE tareas SET estimacion_min = ? WHERE id = ?', [
            item.estimacionMin,
            item.tareaId,
          ]);
        }
        await db.runAsync('UPDATE ajustes SET onboarding_hecho = 1 WHERE id = 1');
      });
    },
  };

  return { tareas, mediciones, destinos, planes, ajustes, onboarding };
}
