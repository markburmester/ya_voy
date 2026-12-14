export const textos = {
  app: { nombre: "Ya Voy" },
  general: {
    aceptar: "Aceptar",
    cancelar: "Cancelar",
    guardar: "Guardar",
    borrar: "Borrar",
    atras: "Atrás",
    siguiente: "Siguiente",
  },
  avisos: {
    probar: "Probar aviso",
    programado: "Aviso en 10 s: sal de la app y espera",
    sinPermiso: "Sin permiso de notificaciones",
    tituloPrueba: "Ya Voy",
    cuerpoPrueba: "¡Prueba de aviso! Si suena, vamos bien.",
  },
  ajustes: {
    abrir: "Ajustes",
    titulo: "Ajustes",
    margen: "Margen de seguridad",
    margenAyuda: "Minutos de colchón que sumamos antes de tu hora de salida. Con 0 no se suma nada.",
    preaviso: "Preaviso",
    preavisoAyuda: "Cuánto antes te avisamos para empezar a prepararte. Con 0 no hay preaviso.",
    guardado: "Guardado",
    errorGuardar: "No he podido guardar los ajustes. Inténtalo otra vez.",
    errorCargar: "No he podido cargar los ajustes. Vuelve a abrir la pantalla.",
    menos: "−",
    mas: "+",
    restar: "Restar un minuto",
    sumar: "Sumar un minuto",
    destinos: "Destinos frecuentes",
    anadir: "Añadir destino",
    vacio: "Aún no tienes destinos. ¡Añade el primero y deja de improvisar rutas!",
    resumen: "{trayecto} min de trayecto + {colchon} de colchón",
    borrar: "Borrar",
    confirmarBorrar: "¿Borrar {nombre}?",
    errorBorrar: "No he podido borrar el destino. Inténtalo otra vez.",
    destinoNuevo: "Nuevo destino",
    destinoEditar: "Editar destino",
    destinoNombre: "Nombre",
    destinoTrayecto: "Trayecto",
    destinoTrayectoAyuda: "Minutos desde que sales hasta que llegas.",
    destinoColchon: "Colchón",
    destinoColchonAyuda: "Margen extra que sumamos al trayecto. Lo normal es dejarlo como viene.",
    destinoNoExiste: "Este destino ya no existe",
    destinoErrorCargar: "No he podido cargar el destino. Vuelve a intentarlo.",
    destinoErrorGuardar: "No he podido guardar el destino. Inténtalo otra vez.",
    errorVacio: "Falta este dato",
    errorNoEntero: "Escribe solo cifras, en minutos enteros",
    errorFueraDeRango: "Debe estar entre {minimo} y {maximo}",
    errorNombreVacio: "Escribe un nombre",
  },
  perfil: {
    abrir: "Mis tiempos",
    titulo: "Mis tiempos",
    vacio: "Aún no tienes tareas. Crea una desde el asistente y aparecerá aquí.",
    minutos: "{n} min",
    editar: "Editar",
    nombre: "Nombre",
    estimacion: "Estimación inicial",
    errorNombre: "Escribe un nombre",
    errorMinutos: "Escribe minutos enteros, de {minimo} a {maximo}",
    errorGuardar: "No he podido guardar los cambios. Inténtalo otra vez.",
    confirmarBorrar: "¿Borrar {nombre}?",
    avisoBorrar:
      "Dejará de salir en tu perfil y en el asistente. Su historial y sus mediciones se conservan, y un plan activo que la use no cambia.",
    predefinida: "De serie",
    volver: "Volver",
  },
  onboarding: {
    titulo: "Antes de empezar",
    intro: "¿Cuánto crees que tardas en cada cosa? Sin trampas: luego la app aprende de lo que midas de verdad.",
    minutos: "{n} min",
    listo: "Listo",
    error: "No he podido guardar tus tiempos. Inténtalo otra vez.",
  },
  asistente: {
    horaCrear: "Crear plan",
    horaTitulo: "Nuevo plan",
    horaPregunta: "¿A qué hora has quedado hoy?",
    horaHoras: "Horas",
    horaMinutos: "Minutos",
    horaMas: "+",
    horaMenos: "−",
    horaMasHoras: "Más horas",
    horaMenosHoras: "Menos horas",
    horaMasMinutos: "Más minutos",
    horaMenosMinutos: "Menos minutos",
    horaErrorPasada: "Esa hora ya ha pasado. Ni con un DeLorean.",
    horaNombre: "Nombre del plan (opcional)",
    horaNombreEjemplo: "Cena con Laura",
    horaErrorNombreLargo: "Máximo {maximo} caracteres (llevas {n})",
    horaSinHoras: "Hoy ya no quedan horas: los planes son solo para hoy. Mañana será otro día.",
    destinoTitulo: "Destino",
    destinoPregunta: "¿A dónde vas?",
    destinoResumen: "{trayecto} min de trayecto + {colchon} de colchón",
    destinoVacio: "Aún no tienes destinos. Crea el primero: se guarda y queda elegido.",
    destinoAnadir: "Añadir destino",
    destinoGuardarYElegir: "Guardar y elegir",
    destinoSinTrayecto: "Sin trayecto",
    destinoSinTrayectoAyuda: "Quedo en casa",
    destinoErrorCargar: "No he podido cargar tus destinos. Vuelve a intentarlo.",
    destinoErrorGuardar: "No he podido guardar el destino. Inténtalo otra vez.",
    tareasTitulo: "Tareas",
    tareasPregunta: "¿Qué tienes que hacer antes de salir?",
    tareasErrorCargar: "No he podido cargar tus tareas. Vuelve a intentarlo.",
    tareasErrorGuardar: "No he podido guardar la tarea. Inténtalo otra vez.",
    tareasSinTareas: "Aún no tienes tareas. Crea la primera.",
    tareasTuPlan: "Tu plan",
    tareasVacioPlan: "Aún no has elegido ninguna. Marca al menos una tarea.",
    tareasAnadir: "Añadir",
    tareasMinutos: "{n} min",
    tareasTotal: "Total: {n} min",
    tareasSubir: "Subir",
    tareasBajar: "Bajar",
    tareasQuitar: "Quitar",
    tareasSubirA: "Subir {nombre}",
    tareasBajarA: "Bajar {nombre}",
    tareasQuitarA: "Quitar {nombre}",
    tareasAnadirA: "Añadir {nombre}",
    tareasCrear: "Crear tarea",
    tareasNuevaTitulo: "Nueva tarea",
    tareasNombre: "Nombre",
    tareasEstimacion: "Estimación inicial",
    tareasCrearYAnadir: "Crear y añadir",
    tareasErrorNombre: "Escribe un nombre",
    tareasErrorMinutos: "Escribe minutos enteros, de {minimo} a {maximo}",
    resultadoTitulo: "Tu plan",
    resultadoPlan: "{destino} a las {hora}",
    resultadoEmpezar: "Empieza a prepararte a las",
    resultadoSalida: "Sal de casa a las",
    resultadoMinutos: "{n} min",
    resultadoConfirmar: "Confirmar",
    resultadoErrorCargar: "No he podido preparar tu horario. Vuelve a intentarlo.",
    resultadoErrorConfirmar: "No he podido guardar el plan. Inténtalo otra vez.",
    resultadoErrorYaActivo: "Ya tienes un plan activo.",
    resultadoTarde: [
      "Ya vas tarde: deberías haber empezado a las {hora}",
      "Tendrías que haber empezado a las {hora}. El reloj no se ha enterado de que no llegas",
      "Empezar a las {hora} era el plan. Ahora toca ir a toda máquina",
    ],
  },
  humor: {
    empezarYa: [
      "¡Venga, que el reloj no espera!",
      "Hoy toca ponerse las pilas",
      "Cuanto antes empieces, antes llegas",
    ],
    llegasTarde: [
      "¡Venga, que a este paso llegas al postre! Te quedan {minutos} min",
      "Ojo, que te quedan {minutos} min y el sofá no cuenta como transporte",
    ],
  },
} as const;

type Marcadores<S extends string> = S extends `${string}{${infer M}}${infer R}`
  ? M | Marcadores<R>
  : never;

export function interpolar<const P extends string>(
  plantilla: P,
  valores: { [M in Marcadores<P>]: string | number },
): string {
  const mapa: Record<string, string | number> = valores;
  return plantilla.replace(/\{([^{}]+)\}/g, (_, nombre: string) => {
    if (!Object.prototype.hasOwnProperty.call(mapa, nombre)) {
      throw new Error(`Falta el valor del marcador {${nombre}}`);
    }
    return String(mapa[nombre]);
  });
}

export function elegirVariante<T>(
  variantes: readonly [T, ...T[]],
  azar: () => number = Math.random,
): T {
  if (variantes.length === 1) {
    return variantes[0];
  }
  return variantes[Math.floor(azar() * variantes.length)];
}
