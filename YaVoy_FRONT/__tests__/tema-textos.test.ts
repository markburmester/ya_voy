import { textos, interpolar, elegirVariante } from "@/tema/textos";

const CLAVE = /^[a-z][a-zA-Z0-9]*$/;
const MARCADOR = /\{([^{}]+)\}/g;

function marcadoresDe(plantilla: string): string[] {
  return [...plantilla.matchAll(MARCADOR)].map((m) => m[1]).sort();
}

describe("interpolar", () => {
  it("sustituye el marcador por su valor", () => {
    expect(interpolar("Faltan {minutos} min", { minutos: 12 })).toBe("Faltan 12 min");
  });

  it("sustituye todas las apariciones de un marcador repetido", () => {
    expect(interpolar("{n} y {n}", { n: 3 })).toBe("3 y 3");
  });

  it("devuelve igual una plantilla sin marcadores", () => {
    expect(interpolar("Hola", {})).toBe("Hola");
  });

  it("lanza Error si falta el valor de un marcador", () => {
    expect(() => (interpolar as (p: string, v: object) => string)("Faltan {minutos}", {})).toThrow(
      Error,
    );
  });

  it("ignora los valores sobrantes", () => {
    expect(interpolar("Hola {nombre}", { nombre: "Ana", extra: 1 } as { nombre: string })).toBe(
      "Hola Ana",
    );
  });

  it("el compilador rechaza un marcador sin valor", () => {
    const sinValor = () => {
      // @ts-expect-error falta el valor de {minutos}
      return interpolar("Faltan {minutos} min", {});
    };
    expect(typeof sinValor).toBe("function");
  });
});

describe("elegirVariante", () => {
  const variantes = ["a", "b", "c"] as const;

  it("elige según el generador inyectado", () => {
    expect(elegirVariante(variantes, () => 0)).toBe("a");
    expect(elegirVariante(variantes, () => 0.5)).toBe("b");
    expect(elegirVariante(variantes, () => 0.999)).toBe("c");
  });

  it("con una sola variante la devuelve sin llamar a azar", () => {
    const azar = jest.fn(() => 0.5);
    expect(elegirVariante(["unica"], azar)).toBe("unica");
    expect(azar).not.toHaveBeenCalled();
  });

  it("sin azar devuelve siempre un elemento de la lista", () => {
    for (let i = 0; i < 50; i++) {
      expect(variantes).toContain(elegirVariante(variantes));
    }
  });
});

function entradasDelCatalogo(): { ruta: string; valor: string | readonly string[] }[] {
  const salida: { ruta: string; valor: string | readonly string[] }[] = [];
  for (const [grupo, entradas] of Object.entries(textos)) {
    for (const [clave, valor] of Object.entries(entradas)) {
      salida.push({ ruta: `${grupo}.${clave}`, valor: valor as string | readonly string[] });
    }
  }
  return salida;
}

describe("catálogo textos", () => {
  it("todas las cadenas son no vacías", () => {
    for (const { valor } of entradasDelCatalogo()) {
      const variantes = typeof valor === "string" ? [valor] : valor;
      for (const variante of variantes) {
        expect(variante.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("las variantes de una entrada usan los mismos marcadores", () => {
    for (const { ruta, valor } of entradasDelCatalogo()) {
      if (typeof valor === "string") continue;
      const primeras = marcadoresDe(valor[0]);
      for (const variante of valor) {
        expect({ ruta, marcadores: marcadoresDe(variante) }).toEqual({ ruta, marcadores: primeras });
      }
    }
  });

  it("cada entrada de humor tiene al menos 2 variantes", () => {
    for (const valor of Object.values(textos.humor)) {
      expect(valor.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("app.nombre es 'Ya Voy' y existen las claves de general y humor", () => {
    expect(textos.app.nombre).toBe("Ya Voy");
    expect(Object.keys(textos.general).sort()).toEqual(
      ["aceptar", "atras", "borrar", "cancelar", "guardar", "paso", "siguiente"],
    );
    expect(Object.keys(textos.humor).sort()).toEqual(["empezarYa", "llegasTarde"]);
  });

  it("todas las claves cumplen /^[a-z][a-zA-Z0-9]*$/", () => {
    for (const [grupo, entradas] of Object.entries(textos)) {
      expect(grupo).toMatch(CLAVE);
      for (const clave of Object.keys(entradas)) {
        expect(clave).toMatch(CLAVE);
      }
    }
  });
});

describe("textos del resultado del plan", () => {
  it("cada variante de resultadoTarde tiene {hora} y no minutos de retraso", () => {
    for (const variante of textos.asistente.resultadoTarde) {
      expect(variante).toContain("{hora}");
      expect(variante).not.toContain("{minutos}");
      expect(variante).not.toContain("{n}");
    }
  });

  it("interpolar pone la hora en la variante", () => {
    for (const variante of textos.asistente.resultadoTarde) {
      expect(interpolar(variante, { hora: "18:40" })).toContain("18:40");
    }
  });

  it("existen las claves de la pantalla de resultado", () => {
    for (const clave of [
      "resultadoTitulo",
      "resultadoPlan",
      "resultadoEmpezar",
      "resultadoSalida",
      "resultadoMinutos",
      "resultadoConfirmar",
      "resultadoErrorCargar",
      "resultadoErrorConfirmar",
      "resultadoErrorYaActivo",
      "resultadoTarde",
    ]) {
      expect(textos.asistente).toHaveProperty(clave);
    }
  });
});

describe("textos de los avisos del plan", () => {
  const parejas: [string, string | null][] = [
    ["preaviso", "min"],
    ["inicio", null],
    ["tarea", "tarea"],
    ["salida", null],
    ["recordatorioInicio", "min"],
    ["recordatorioSalida", "min"],
    ["revision", null],
  ];

  it.each(parejas)("%s tiene título y cuerpo con sus marcadores", (nombre, marcador) => {
    const grupo = textos.avisos as Record<string, string>;
    const titulo = grupo[`${nombre}Titulo`];
    const cuerpo = grupo[`${nombre}Cuerpo`];
    expect(titulo.length).toBeGreaterThan(0);
    expect(cuerpo.length).toBeGreaterThan(0);
    expect(titulo).not.toMatch(/[{}]/);
    const encontrados = [...cuerpo.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1]);
    expect(encontrados).toEqual(marcador ? [marcador] : []);
  });

  it("existen las claves de permisos de la pantalla de resultado", () => {
    for (const clave of [
      "avisosExplicacionTitulo",
      "avisosExplicacion",
      "avisosContinuar",
      "avisosAhoraNo",
      "avisosSeguir",
      "avisosSinPermiso",
      "avisosSinAlarmaExacta",
      "avisosErrorProgramar",
    ]) {
      expect(textos.asistente).toHaveProperty(clave);
    }
  });
});

describe("textos de la revisión", () => {
  const grupo = textos.revision as Record<string, string>;
  const marcadores: Record<string, string[]> = {
    previstoAhora: ["previsto", "ahora"],
    minutos: ["min"],
    trayecto: ["destino"],
  };

  it.each([
    "titulo", "ayuda", "cargando", "errorCargar", "corregir", "dejarComoEstaba", "previstoAhora",
    "minutos", "puntualidadPregunta", "llegueATiempo", "llegueTarde", "cuantoTarde", "trayecto",
    "trayectoAyuda", "terminar", "atras", "errorGuardar",
  ])("%s existe y lleva sus marcadores", (clave) => {
    const texto = grupo[clave];
    expect(texto.trim().length).toBeGreaterThan(0);
    const encontrados = [...texto.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1]);
    expect(encontrados).toEqual(marcadores[clave] ?? []);
  });
});

describe("textos del plan activo", () => {
  it("existen las claves de la pantalla y del modo edición", () => {
    for (const clave of [
      "titulo", "sinPlan", "crearPlan", "errorCargar", "reintentar", "empiezasA",
      "faltaParaEmpezar", "salesA", "ahoraToca", "despues", "ultimaTarea", "paraSalir", "salYa",
      "paraElPlan", "planPasado", "revisar", "editar", "cancelar", "confirmarCancelar",
      "siCancelar", "noCancelar", "errorCancelar", "avisosNoQuitados", "volverAlInicio",
      "etiquetaHecha", "etiquetaActual", "etiquetaPendiente",
    ]) {
      expect(textos.planActivo).toHaveProperty(clave);
    }
    expect(textos.asistente).toHaveProperty("resultadoGuardarCambios");
    expect(textos.asistente).toHaveProperty("resultadoErrorEditar");
  });
});

describe("textos del inicio", () => {
  it("existen las claves del inicio sin plan y se retiró el botón provisional", () => {
    for (const clave of ["frases", "crearPlan", "errorCargar", "reintentar"]) {
      expect(textos.inicio).toHaveProperty(clave);
    }
    expect(textos.inicio.frases.length).toBeGreaterThan(1);
    for (const frase of textos.inicio.frases) {
      expect(frase.trim()).not.toBe("");
    }
    expect(textos.planActivo).not.toHaveProperty("abrir");
  });
});
