import { armarAvisos, type EntradaAvisos } from '@/avisos/programacion';

const hora = (h: number, m = 0, s = 0, ms = 0) => new Date(2026, 11, 14, h, m, s, ms).getTime();

function entrada(extra: Partial<EntradaAvisos> = {}): EntradaAvisos {
  return {
    planId: 7,
    horaPlan: hora(20),
    margenMin: 10,
    trayectoMin: 25,
    colchonMin: 5,
    preavisoMin: 10,
    tareas: [
      { nombre: 'Ducha', duracionMin: 30 },
      { nombre: 'Vestirse', duracionMin: 20 },
      { nombre: 'Bolso', duracionMin: 15 },
    ],
    ahora: hora(12),
    ...extra,
  };
}

describe('armarAvisos', () => {
  it('programa los avisos del plan en orden', () => {
    const avisos = armarAvisos(entrada());
    expect(avisos.map((a) => [a.tipo, a.instante])).toEqual([
      ['preaviso', hora(18, 5)],
      ['inicio', hora(18, 15)],
      ['recordatorioInicio', hora(18, 20)],
      ['tarea', hora(18, 45)],
      ['tarea', hora(19, 5)],
      ['salida', hora(19, 20)],
      ['recordatorioSalida', hora(19, 25)],
      ['revision', hora(21)],
    ]);
    expect(avisos[3].cuerpo).toContain('Vestirse');
    expect(avisos[4].cuerpo).toContain('Bolso');
    for (const aviso of avisos) {
      expect(aviso.titulo).not.toBe('');
      expect(aviso.cuerpo).not.toBe('');
      expect(aviso.datos).toEqual({ tipo: aviso.tipo, planId: 7 });
    }
  });

  it('sin preaviso no hay aviso de preaviso', () => {
    const tipos = armarAvisos(entrada({ preavisoMin: 0 })).map((a) => a.tipo);
    expect(tipos).not.toContain('preaviso');
    expect(tipos).toHaveLength(7);
  });

  it('con una tarea o ninguna no hay avisos de tarea', () => {
    const una = armarAvisos(entrada({ tareas: [{ nombre: 'Ducha', duracionMin: 30 }] }));
    expect(una.map((a) => a.tipo)).not.toContain('tarea');
    expect(una).toHaveLength(6);
    const ninguna = armarAvisos(entrada({ tareas: [] }));
    expect(ninguna.map((a) => a.tipo)).toEqual([
      'preaviso',
      'inicio',
      'salida',
      'recordatorioInicio',
      'recordatorioSalida',
      'revision',
    ]);
  });

  it('descarta los avisos pasados', () => {
    const tipos = armarAvisos(entrada({ ahora: hora(18, 40) })).map((a) => a.tipo);
    expect(tipos).not.toContain('preaviso');
    expect(tipos).not.toContain('inicio');
    expect(tipos).not.toContain('recordatorioInicio');
    expect(tipos).toContain('tarea');
    expect(armarAvisos(entrada({ ahora: hora(22) }))).toEqual([]);
  });

  it('el margen futuro es de 5 s exactos', () => {
    const inicio = hora(18, 15);
    const igual = armarAvisos(entrada({ ahora: inicio - 5_000 })).map((a) => a.tipo);
    expect(igual).not.toContain('inicio');
    const justo = armarAvisos(entrada({ ahora: inicio - 5_001 })).map((a) => a.tipo);
    expect(justo).toContain('inicio');
  });

  it('sustituye los marcadores', () => {
    const avisos = armarAvisos(entrada());
    const por = (tipo: string) => avisos.find((a) => a.tipo === tipo)!;
    expect(por('preaviso').cuerpo).toContain('10 min');
    expect(por('recordatorioInicio').cuerpo).toContain('5 min');
    expect(por('recordatorioSalida').cuerpo).toContain('5 min');
    for (const aviso of avisos) {
      expect(aviso.titulo).not.toMatch(/[{}]/);
      expect(aviso.cuerpo).not.toMatch(/[{}]/);
    }
  });

  it('es pura y valida la entrada', () => {
    const e = entrada();
    const copia = JSON.parse(JSON.stringify(e));
    expect(armarAvisos(e)).toEqual(armarAvisos(e));
    expect(e).toEqual(copia);
    expect(() => armarAvisos(entrada({ margenMin: -1 }))).toThrow(RangeError);
    expect(() => armarAvisos(entrada({ tareas: [{ nombre: 'x', duracionMin: 1.5 }] }))).toThrow(RangeError);
    expect(() => armarAvisos(entrada({ preavisoMin: -1 }))).toThrow(RangeError);
    expect(() => armarAvisos(entrada({ preavisoMin: 1.5 }))).toThrow(RangeError);
  });
});
