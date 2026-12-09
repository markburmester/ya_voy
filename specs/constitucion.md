# Constitución

Reglas de trabajo de Ya Voy. Si un chat y este archivo discrepan, manda este archivo. Si un cambio de comportamiento y este archivo discrepan, se actualizan juntos: el código no gana en silencio.

Ya Voy es una app Expo para Android que funciona entera en local: sin backend, sin cuentas y sin servicios externos. Los datos viven en el dispositivo (`expo-sqlite`) y los avisos son notificaciones locales programadas en el propio teléfono (`expo-notifications`). La app está en `YaVoy_FRONT/`.

## Ámbitos

| Ámbito | Qué cubre | Prefijo | Lista de tareas | Specs pendientes | Specs cerradas |
|---|---|---|---|---|---|
| `fe` | La app: pantallas, lógica, datos locales y notificaciones | `FE-` | `tasks/mark/tareas_fe.md` | `specs/frontend/cambios_pendientes_fe/` | `specs/frontend/cambios_cerrados_fe/` |
| `ent` | Entorno: proyecto Expo, dependencias, builds, herramientas | `ENT-` | `tasks/mark/tareas_ent.md` | `specs/cambios_pendientes_ent/` | `specs/cambios_cerrados_ent/` |
| `spec` | Documentación de `specs/`, `skills/` y reglas de trabajo | `SPEC-` | `tasks/mark/tareas_spec.md` | `specs/cambios_pendientes_spec/` | `specs/cambios_cerrados_spec/` |

## Qué es una spec

- `specs/mapa.md` y `specs/modelo.md` describen el producto que ya existe. Se corrigen cuando el código estable cambia. `tasks/mark/plan_v1.md` recoge las decisiones de producto de la primera versión que aún no están implementadas.
- Cada funcionalidad nueva lleva su spec en la carpeta de pendientes de su ámbito, antes de implementar, y el nombre del archivo debe incluir el identificador de su tarea (`FE-XXX-slug.md`, `ENT-XXX-slug.md` o `SPEC-XXX-slug.md`). Está completa cuando se puede implementar sin elegir un comportamiento. Ahí van el comportamiento, los criterios comprobables y lo que queda fuera.
- Las carpetas `cambios_pendientes_<ámbito>/` contienen specs escritas cuya implementación no está completa o cuyos criterios no se han verificado y aún se puede avanzar. Si una dependencia externa o una intervención pendiente impide continuar, la spec FE puede moverse a `specs/frontend/cambios_bloqueados_fe/`; esta carpeta no significa que la spec esté cerrada. Al desaparecer el bloqueo, se devuelve a `cambios_pendientes_fe/`. Las carpetas `cambios_cerrados_<ámbito>/` contienen solo specs implementadas con todos sus criterios verificados. Mover una spec a su `cambios_cerrados_<ámbito>/` es el cierre, no la escritura inicial. FE anida sus carpetas bajo `specs/frontend/`; ENT y SPEC quedan sueltas en la raíz de `specs/`.
- Cada encargo tiene una sola spec canónica, que también sirve como plan de ejecución. Diseño, planes separados y notas de ejecución son auxiliares: integra en la spec canónica las decisiones y acciones pendientes que aún sean necesarias y elimina esos auxiliares al terminar el trabajo ejecutable, aunque quede un criterio bloqueado. No generes un plan duplicado ni conserves planes como evidencia o copias paralelas de criterios.
- Antes de escribir una spec, ejecuta `git fetch` y `git pull` en silencio si el repositorio tiene remoto (solo si hay conflictos avisa al usuario y para) y comprueba que no exista ya una spec con el identificador de esa tarea ni en su carpeta de pendientes ni en la de cerradas; si ya existe, avisa al usuario indicando la ruta y para sin crear otra. Después, pregunta cada decisión que el código y `tasks/mark/plan_v1.md` no cierran. Una cada vez, con la herramienta de preguntas de opciones (`vscode_askQuestions` en VS Code, `AskUserQuestion` en Claude Code), ofreciendo como opciones clicables las alternativas identificadas y con la respuesta libre siempre habilitada; espera la respuesta antes de la siguiente pregunta. Luego se escribe la spec.
- Al terminar de redactar una spec y retirar su tarea de la lista correspondiente, comprueba `git diff --check` y haz commit de la spec y los cambios de tareas de ese encargo, sin incluir cambios ajenos. Si hay remoto, ejecuta `git pull --rebase` en silencio y `git push` a `origin`. Si hay conflictos, avisa al usuario y para sin resolverlos a ciegas; si falla la sincronización o la publicación, informa del bloqueo sin presentar la entrega como publicada. La spec permanece en pendientes: publicar su redacción no significa implementar ni cerrar el cambio.
- El comportamiento nombra el archivo de salida, la firma tal como está en el código y lo que no puede cambiar. Si varios sitios lo usan, los nombra y escribe la llamada.
- Justo después del título y la cabecera `Modelo:`, y antes de «Comportamiento», cada spec incluye «Explicación y base teórica»: bullets breves dirigidos a un junior de ingeniería informática que conoce lo básico. Resume qué se hará y para qué; indica si se crean o modifican tablas, columnas, notificaciones programadas o claves de ajustes, nombrando los afectados o aclarando que no hay cambios de ese tipo. Incluye la justificación técnica esencial, sin una explicación extensa de conceptos básicos.
- Cada spec declara bajo el título el modelo recomendado para su implementación con equivalentes de OpenAI y Claude. Recomienda `Modelo: gpt-6-luna | claude-haiku-5.5` cuando el comportamiento y las interfaces estén cerrados y la corrección pueda comprobarse con tests o compilación. Recomienda `Modelo: gpt-6.1-sol | claude-sonnet-5.5` cuando el núcleo requiera coordinar estados entre varios flujos (por ejemplo, reprogramar notificaciones al editar un plan), migraciones del esquema local o decisiones de alto impacto. El número de archivos por sí solo no justifica Sol. Si falta una decisión de comportamiento, pregunta al usuario en vez de compensarla con un modelo más potente.
- Cada criterio se comprueba con los tests y el compilador del proyecto o, si depende del dispositivo (notificaciones, permisos de Android, sonido, comportamiento en segundo plano), se marca con `(dispositivo)` y describe un recorrido corto que hace el usuario en su Android con el development build. Concentra la lógica en funciones puras para que la mayoría de criterios se puedan verificar con tests. Si pide TypeScript sin errores y el proyecto ya falla en otros archivos, el criterio se limita a los del cambio.
- Fuera nombra el corte de al lado, para que no se cuele en el cambio.
- Color, densidad, disposición y textos no necesitan spec. Las reglas del modelo y del cálculo sí.

## Cómo se implementa

- La spec del cambio manda sobre el chat. Si falta un comportamiento, se escribe en la spec y se para. No se inventa.
- Si la implementación queda parcial y puede avanzar, la spec permanece en su carpeta de pendientes. Si un bloqueo externo impide continuar una spec FE, muévela a `specs/frontend/cambios_bloqueados_fe/`; al resolverse, devuélvela a pendientes. Ninguno de estos estados equivale a cierre.
- Antes de ejecutar una spec (tanto al inicio del encargo como al empezar cada spec de una cadena secuencial), ejecuta `git fetch` y `git pull` en silencio si hay remoto; solo si hay conflictos avisa al usuario y para.
- Al recibir un encargo de implementación, mira únicamente el propio directorio de la spec indicada, ignorando los demás directorios de pendientes. Las specs en `specs/frontend/cambios_bloqueados_fe/` no se ejecutan mientras siga vigente su bloqueo. Si en el directorio indicado hay más de una spec, pregunta antes de empezar si se quiere ejecutar solo la indicada o todas las pendientes de ese directorio de manera secuencial limpiando historial y memoria entre una y otra.
- Durante la ejecución de una spec, continúa de forma autónoma desde la spec hasta implementar, probar, documentar evidencia, cerrar y hacer commit (y push si hay remoto). No te detengas tras proponer un plan ni pidas al usuario comprobaciones que puedas hacer tú con tests o compilador. Los criterios `(dispositivo)` se los pides al usuario al final, con el recorrido exacto, cuando todo lo demás esté hecho; no los marques como verificados sin su respuesta ni cierres la spec.
- Si el usuario eligió ejecutar todas las specs pendientes secuencialmente, el chat principal actúa únicamente como coordinador ligero y delega cada spec a un subagente nuevo (`general-purpose`) con contexto y memoria limpios, pasándole en `model` el modelo de la cabecera `Modelo:` salvo que el usuario haya pedido otro. La spec canónica es el plan: no añadas una fase de planificación separada. Si una spec queda bloqueada o sin cerrar, la cadena se detiene y se informa al usuario.
- Al implementar, lo que la lectura deja a la vista y no cierra la spec se anota en el archivo de tareas de su ámbito, en su sitio: ámbito, archivo y qué no cuadra, asignando el siguiente identificador libre y actualizando el contador. Los hallazgos no se implementan dentro del cambio que los detecta. Si `specs/mapa.md` o `specs/modelo.md` no coinciden con el código de ese cambio, se para y se dice.
- No se inventan tablas, campos ni estados. El modelo de datos está en `modelo.md` y en el código de esta copia del repo.
- Todo se queda en el dispositivo: no se añaden llamadas de red, analíticas, cuentas ni servicios externos sin una spec que lo decida expresamente.
- La lógica de cálculo (horario, estimaciones, retraso y recortes) vive en funciones puras sin dependencias de React ni de Expo, con tests unitarios. Las pantallas solo la llaman.
- Toda escritura de un plan (crear, editar, cancelar, cerrar) deja las notificaciones programadas coherentes con el plan: se cancelan las anteriores y se programan las nuevas en el mismo flujo.
- Un comentario solo cabe si el nombre no dice la restricción: un valor que parece inválido y se acepta, una regla distinta según plataforma, una invariante que el tipo no sujeta, o un arreglo provisional con la condición que lo retira. Lo demás se queda sin comentario.
- Hecho significa recorrer los criterios de la spec. Un pantallazo no cierra el cambio.
- Al cerrar, cada spec incluye una sección «Verificación» que enumera todos los criterios con la comprobación ejecutada, el resultado observado y lo pendiente o bloqueado. Si falta verificar un criterio, la spec permanece pendiente. No inventes evidencia retrospectiva.
- Inmediatamente después de cerrar una spec (moverla a su `cambios_cerrados_<ámbito>/` con su sección «Verificación» completa), haz commit de los archivos de ese cambio (código, tests, actualización de `mapa.md`/`modelo.md`/`validacion.md` si aplica y el movimiento de la spec) siguiendo el formato de mensaje del repositorio, sin incluir cambios ajenos; si hay remoto, ejecuta `git pull --rebase` en silencio (si hay conflictos, avisa y para) y súbelo a `origin`.

## Pruebas

Los procedimientos y comandos están en [la guía de validación](validacion.md). La lógica se prueba con Jest y el compilador de TypeScript. Lo que depende del dispositivo lo recorre el usuario en su Android con el development build y Metro levantado.

## Permisos

El permiso para usar una herramienta no autoriza builds remotos (EAS), publicaciones en tiendas ni acciones destructivas. Un build en EAS o una actualización OTA requieren autorización explícita del usuario para esa operación. Borrar los datos locales de la app en el dispositivo del usuario solo se hace si él lo pide.

## Skills

Una skill describe un flujo que ya salió bien más de una vez. Las skills compartidas viven en `skills/nombre/SKILL.md` y no se instalan ni se registran en ninguna herramienta (ni en `.claude/skills/` ni en `.github/`). La spec de un cambio no copia la skill: dice qué hay que construir y, si encaja, qué skill aplica. Las skills son autónomas: remiten a los documentos de este repo y no requieren plugins ni perfiles externos.
