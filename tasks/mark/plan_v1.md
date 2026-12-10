# Ya Voy v1: decisiones de producto

Objetivo: una app Android, personal y 100 % local, que te pregunta a qué hora has quedado, adónde vas y qué tienes que hacer antes; calcula a qué hora empezar a prepararte para llegar a tiempo, te avisa durante la preparación y aprende lo que tardas de verdad en cada cosa.

Este documento recoge las decisiones de la entrevista inicial (2026-12-09). Las specs de cada tarea las concretan; cuando una tarea se cierra, lo implementado pasa a `specs/mapa.md` y `specs/modelo.md`. Si una spec decide algo distinto, se actualiza aquí en el mismo cambio.

## Por qué llega tarde (problemas que la v1 ataca)

- Calcula mal lo que tarda → perfil de tiempos con estimación pesimista.
- Empieza tarde → preaviso y aviso de inicio.
- Se distrae en medio → aviso en cada cambio de tarea y cuenta atrás.
- No cuenta el trayecto → trayecto + colchón por destino y margen de seguridad.

## Usuaria y plataforma

- Un único perfil, sin cuentas. Nombre de la app: **Ya Voy**.
- Android, instalada como **development build** (`expo-dev-client`).
- Tono **cercano y con humor** («¡Venga, que a este paso llegas al postre!»). Solo español.
- Estilo visual **colorido y alegre**, respetando el modo oscuro del sistema.

## Plan

- **Solo hoy**: el plan es para el día en curso.
- **Un plan activo** a la vez. Nombre del plan **opcional** («Cena con Laura»).
- **Margen de seguridad**: 10 min por defecto, editable en ajustes (se llega 10 min antes de la hora).
- Durante la preparación se puede **editar** (recalcula y reprograma avisos) o **cancelar** el plan.

## Trayecto

- Minutos **a mano**, sin mapas ni red.
- **Destinos frecuentes** en una lista simple: nombre + minutos de trayecto + colchón (esperas, aparcar, ascensor), **5 min por defecto** y editable por destino.
- En el asistente se elige un destino guardado o se crea uno nuevo.

## Tareas previas

- Predefinidas de serie: ducharse/pelo, vestirse, maquillarse, comer/preparar bolso (se pueden desglosar en tareas concretas, p. ej. «Ducha con pelo», «Ducha rápida», «Comer algo», «Preparar bolso»).
- Puede **crear, renombrar y borrar** tareas propias.
- Las variantes son **tareas separadas**, cada una con su tiempo.
- **Orden por defecto, reordenable** en cada plan.
- Todo **en secuencia** (sin tareas en paralelo).
- Sin rutinas ni plantillas en la v1.

## Perfil de tiempos y aprendizaje

- **Onboarding inicial**: la primera vez que se abre la app, pregunta cuánto cree que tarda en cada tarea predefinida. Una tarea nueva pide su estimación al crearla.
- **Revisión tras el plan**: una notificación **1 h después de la hora del plan** abre la revisión «¿Te has equivocado en algo?», con un botón por tarea y su tiempo previsto para cambiarlo.
- Si no cambia una tarea, **no se registra nada** para ella. Solo las tareas corregidas generan una medición.
- En la misma revisión se pregunta **si llegó a tiempo y cuánto tarde**, y se permite **corregir el trayecto del destino**.
- **Estimación pesimista**: el tiempo que se usa para calcular es el **máximo de las últimas 5 mediciones**; sin mediciones, la estimación del onboarding.
- Si lo medido difiere de lo que ella dijo, se muestra **con humor** («dices 10 min, pero sueles tardar 18»).
- Pantalla de **perfil** para ver y editar los tiempos.

## Cálculo y resultado

- Hora de salida = hora del plan − margen − (trayecto + colchón del destino).
- Hora de empezar = hora de salida − suma de las tareas en su orden.
- Resultado: **horario completo**, con la hora de empezar destacada, la hora de cada tarea y la hora de salir de casa.
- **Si ya es tarde** (la hora de empezar ya pasó): el resultado muestra el horario y un texto simple con humor («ya vas tarde: deberías haber empezado a las 18:40»), sin minutos de retraso, y deja confirmar (decisión del 2026-12-10, FE-021, que se integra en FE-009). El aviso de minutos de retraso y la propuesta de quitar tareas quedan fuera de la v1 (FE-004 eliminada, decisión del 2026-12-09).

## Avisos (notificaciones locales)

Se programan en el propio teléfono con `expo-notifications`; no hay servidor ni push remoto.

- **Preaviso** antes de empezar: 10 min por defecto, editable.
- **Empieza a prepararte** a la hora de inicio.
- **Cambio de tarea**: «ya deberías estar vistiéndote».
- **Sal de casa ya** a la hora de salida.
- **Un recordatorio extra** a los pocos minutos si no reacciona al inicio y a la salida.
- **Revisión** 1 h después de la hora del plan.
- **Sonido propio** incluido en la app (canal de notificación de Android con ese sonido).
- **Cuenta atrás** en pantalla durante la preparación: tarea actual, tiempo para la siguiente y para salir.

## Pantallas y flujo

- Al abrir: **según estado**. Primera vez → onboarding; revisión pendiente → revisión; plan activo → horario y cuenta atrás; sin plan → «¿A qué hora has quedado?».
- Creación del plan como **asistente paso a paso**: hora y nombre → destino → tareas → resultado.
- **Historial**: se guardan los planes pasados (para aprender y para el futuro), sin pantalla de historial en la v1.
- **Ajustes**: margen de seguridad, preaviso y destinos frecuentes.

## Técnico

- Expo (SDK actual), TypeScript, Expo Router, `expo-sqlite`, `expo-notifications`, `expo-dev-client`, Jest.
- App en `YaVoy_FRONT/`. Lógica de cálculo en funciones puras con tests.
- Permisos de Android: notificaciones (Android 13+) y alarmas exactas (Android 12+), pedidos con una explicación previa.
- Riesgo conocido: algunos fabricantes (Xiaomi, Huawei, Samsung con ahorro agresivo) retrasan o matan las notificaciones programadas; se mitiga pidiendo excluir la app de la optimización de batería.

## Fuera de la v1

Ver [ideas_a_futuro.md](../../ideas/ideas_a_futuro.md): exportar/importar el perfil, rutinas, varios planes, planes de otros días, tareas en paralelo, mapas, pantalla de historial.

## Orden de construcción

1. **ENT-001** proyecto Expo → **ENT-002** development build y notificaciones.
2. Lógica pura: **FE-001** persistencia, **FE-002** horario, **FE-003** estimación pesimista (FE-004, retraso y recortes, eliminada de la v1).
3. Flujo principal: **FE-005** onboarding, **FE-006**–**FE-009** asistente y resultado.
4. Avisos y plan activo: **FE-010** notificaciones, **FE-011** plan activo, **FE-012** inicio según estado.
5. Aprendizaje: **FE-013** revisión, **FE-014** perfil.
6. **FE-015** ajustes y **FE-016** tema y tono.
