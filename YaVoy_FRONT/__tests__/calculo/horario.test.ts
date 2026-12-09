import { calcularHorario } from "@/calculo/horario";

const hora = (d: number, h: number, min: number) =>
  new Date(2026, 11, d, h, min);

describe("calcularHorario", () => {
  it("calcula salida, inicio y tramos del caso base", () => {
    const r = calcularHorario({
      horaPlan: hora(9, 20, 0),
      margenMin: 10,
      trayectoMin: 25,
      colchonMin: 5,
      tareas: [
        { duracionMin: 30 },
        { duracionMin: 20 },
        { duracionMin: 15 },
      ],
    });

    expect(r.horaSalida).toEqual(hora(9, 19, 20));
    expect(r.horaEmpezar).toEqual(hora(9, 18, 15));
    expect(r.tareas.map((t) => [t.inicio, t.fin])).toEqual([
      [hora(9, 18, 15), hora(9, 18, 45)],
      [hora(9, 18, 45), hora(9, 19, 5)],
      [hora(9, 19, 5), hora(9, 19, 20)],
    ]);
  });

  it("el fin de la última tarea es la salida y cada inicio es el fin anterior", () => {
    const r = calcularHorario({
      horaPlan: hora(9, 20, 0),
      margenMin: 10,
      trayectoMin: 25,
      colchonMin: 5,
      tareas: [{ duracionMin: 30 }, { duracionMin: 20 }, { duracionMin: 15 }],
    });

    expect(r.tareas[r.tareas.length - 1].fin).toEqual(r.horaSalida);
    for (let i = 1; i < r.tareas.length; i++) {
      expect(r.tareas[i].inicio).toEqual(r.tareas[i - 1].fin);
    }
  });

  it("respeta el orden recibido sin cambiar horaEmpezar ni horaSalida", () => {
    const base = {
      horaPlan: hora(9, 20, 0),
      margenMin: 10,
      trayectoMin: 25,
      colchonMin: 5,
    };
    const original = calcularHorario({
      ...base,
      tareas: [{ duracionMin: 30 }, { duracionMin: 20 }, { duracionMin: 15 }],
    });
    const otroOrden = calcularHorario({
      ...base,
      tareas: [{ duracionMin: 15 }, { duracionMin: 20 }, { duracionMin: 30 }],
    });

    expect(otroOrden.horaEmpezar).toEqual(original.horaEmpezar);
    expect(otroOrden.horaSalida).toEqual(original.horaSalida);
    expect(otroOrden.tareas[0].inicio).toEqual(hora(9, 18, 15));
    expect(otroOrden.tareas[0].fin).toEqual(hora(9, 18, 30));
    expect(otroOrden.tareas[2].fin).toEqual(hora(9, 19, 20));
  });

  it("sin tareas devuelve lista vacía y horaEmpezar igual a horaSalida", () => {
    const r = calcularHorario({
      horaPlan: hora(9, 20, 0),
      margenMin: 10,
      trayectoMin: 25,
      colchonMin: 5,
      tareas: [],
    });

    expect(r.tareas).toEqual([]);
    expect(r.horaEmpezar).toEqual(r.horaSalida);
    expect(r.horaSalida).toEqual(hora(9, 19, 20));
  });

  it("una tarea de 0 minutos tiene inicio y fin iguales", () => {
    const r = calcularHorario({
      horaPlan: hora(9, 20, 0),
      margenMin: 0,
      trayectoMin: 0,
      colchonMin: 0,
      tareas: [{ duracionMin: 0 }, { duracionMin: 10 }],
    });

    expect(r.tareas[0].inicio).toEqual(r.tareas[0].fin);
    expect(r.tareas[0].inicio).toEqual(hora(9, 19, 50));
    expect(r.tareas[1].fin).toEqual(hora(9, 20, 0));
  });

  it("con margen, trayecto y colchón a 0 la salida es la hora del plan", () => {
    const r = calcularHorario({
      horaPlan: hora(9, 20, 0),
      margenMin: 0,
      trayectoMin: 0,
      colchonMin: 0,
      tareas: [],
    });

    expect(r.horaSalida).toEqual(hora(9, 20, 0));
    expect(r.horaSalida.getTime()).toBe(hora(9, 20, 0).getTime());
  });

  it("cruza medianoche hacia atrás con las fechas correctas", () => {
    const r = calcularHorario({
      horaPlan: hora(9, 0, 20),
      margenMin: 10,
      trayectoMin: 20,
      colchonMin: 5,
      tareas: [{ duracionMin: 25 }],
    });

    expect(r.horaSalida).toEqual(hora(8, 23, 45));
    expect(r.horaSalida.getDate()).toBe(8);
    expect(r.horaEmpezar).toEqual(hora(8, 23, 20));
    expect(r.horaEmpezar.getDate()).toBe(8);
  });

  it("reparte tareas a ambos lados de la medianoche", () => {
    const r = calcularHorario({
      horaPlan: hora(9, 0, 20),
      margenMin: 0,
      trayectoMin: 0,
      colchonMin: 0,
      tareas: [{ duracionMin: 15 }, { duracionMin: 10 }],
    });

    expect(r.tareas[0].inicio).toEqual(hora(8, 23, 55));
    expect(r.tareas[0].inicio.getDate()).toBe(8);
    expect(r.tareas[0].fin).toEqual(hora(9, 0, 10));
    expect(r.tareas[0].fin.getDate()).toBe(9);
    expect(r.tareas[1].inicio).toEqual(hora(9, 0, 10));
    expect(r.tareas[1].fin).toEqual(hora(9, 0, 20));
  });

  it("conserva los segundos y milisegundos de horaPlan", () => {
    const plan = new Date(2026, 11, 9, 20, 0, 42, 123);
    const r = calcularHorario({
      horaPlan: plan,
      margenMin: 10,
      trayectoMin: 25,
      colchonMin: 5,
      tareas: [{ duracionMin: 30 }],
    });

    expect(r.horaSalida.getSeconds()).toBe(42);
    expect(r.horaSalida.getMilliseconds()).toBe(123);
    expect(r.horaEmpezar.getSeconds()).toBe(42);
    expect(r.horaEmpezar.getMilliseconds()).toBe(123);
    expect(r.tareas[0].fin.getMilliseconds()).toBe(123);
  });

  it("no muta la entrada y devuelve objetos Date nuevos", () => {
    const plan = hora(9, 20, 0);
    const tareas = [{ duracionMin: 30 }, { duracionMin: 20 }];
    const instantePlan = plan.getTime();
    const copiaTareas = JSON.parse(JSON.stringify(tareas));

    const r = calcularHorario({
      horaPlan: plan,
      margenMin: 0,
      trayectoMin: 0,
      colchonMin: 0,
      tareas,
    });

    expect(plan.getTime()).toBe(instantePlan);
    expect(tareas).toEqual(copiaTareas);
    expect(r.horaSalida).not.toBe(plan);
    expect(r.horaEmpezar).not.toBe(plan);
    expect(r.tareas.every((t) => t.inicio !== plan && t.fin !== plan)).toBe(
      true,
    );
  });

  it("devuelve la misma referencia de tarea con sus campos extra", () => {
    type TareaCompleta = { nombre: string; id: number; duracionMin: number };
    const tareas: TareaCompleta[] = [
      { nombre: "Ducharse", id: 1, duracionMin: 15 },
      { nombre: "Vestirse", id: 2, duracionMin: 5 },
    ];

    const r = calcularHorario({
      horaPlan: hora(9, 20, 0),
      margenMin: 0,
      trayectoMin: 0,
      colchonMin: 0,
      tareas,
    });

    expect(r.tareas[0].tarea).toBe(tareas[0]);
    expect(r.tareas[1].tarea).toBe(tareas[1]);
    const nombre: string = r.tareas[0].tarea.nombre;
    expect(nombre).toBe("Ducharse");
    expect(r.tareas[1].tarea.id).toBe(2);
  });

  it.each([
    ["margenMin negativo", { margenMin: -1 }],
    ["trayectoMin negativo", { trayectoMin: -5 }],
    ["colchonMin negativo", { colchonMin: -1 }],
    ["margenMin no entero", { margenMin: 1.5 }],
    ["trayectoMin NaN", { trayectoMin: NaN }],
    ["colchonMin Infinity", { colchonMin: Infinity }],
  ])("lanza RangeError con %s", (_, cambio) => {
    expect(() =>
      calcularHorario({
        horaPlan: hora(9, 20, 0),
        margenMin: 0,
        trayectoMin: 0,
        colchonMin: 0,
        tareas: [],
        ...cambio,
      }),
    ).toThrow(RangeError);
  });

  it("lanza RangeError con una duración inválida y nombra el campo", () => {
    expect(() =>
      calcularHorario({
        horaPlan: hora(9, 20, 0),
        margenMin: 0,
        trayectoMin: 0,
        colchonMin: 0,
        tareas: [{ duracionMin: 10 }, { duracionMin: -3 }],
      }),
    ).toThrow(/tareas\[1\]\.duracionMin/);
    expect(() =>
      calcularHorario({
        horaPlan: hora(9, 20, 0),
        margenMin: 0,
        trayectoMin: 0,
        colchonMin: 0,
        tareas: [{ duracionMin: NaN }],
      }),
    ).toThrow(RangeError);
    expect(() =>
      calcularHorario({
        horaPlan: hora(9, 20, 0),
        margenMin: 0,
        trayectoMin: 0,
        colchonMin: 0,
        tareas: [{ duracionMin: Infinity }],
      }),
    ).toThrow(RangeError);
  });

  it("lanza RangeError si horaPlan no es válida", () => {
    expect(() =>
      calcularHorario({
        horaPlan: new Date(NaN),
        margenMin: 0,
        trayectoMin: 0,
        colchonMin: 0,
        tareas: [],
      }),
    ).toThrow(RangeError);
  });
});
