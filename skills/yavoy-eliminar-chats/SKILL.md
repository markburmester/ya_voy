---
name: yavoy-eliminar-chats
description: "Elimina de forma permanente los chats locales de Claude Code relacionados con este repositorio: las sesiones de la app de escritorio y las transcripciones que quedan en ~/.claude/projects. Use when: se pide borrar, eliminar o limpiar los chats, conversaciones o sesiones de ya_voy."
user-invocable: false
---

# Eliminar los chats locales de Ya Voy

Borra los chats locales de Claude Code que pertenecen a este repositorio. El borrado es **permanente**: no hay papelera ni forma de recuperarlos. Esta skill solo prepara la lista y la ejecuta después de que el usuario la confirme en el chat.

## Qué cuenta como chat de Ya Voy

- Una sesión de la app cuya carpeta de trabajo (`cwd`) está dentro de la carpeta del repositorio (`C:\AzureDevOps\TV_LEMUR\ya_voy`). También cuenta una sesión de la sección de la barra lateral que la app agrupa como `ya_voy`.
- Las transcripciones guardadas en `~/.claude/projects/<carpeta>/`, donde `<carpeta>` es la ruta del repositorio con los separadores cambiados por guiones (por ejemplo `C--AzureDevOps-TV-LEMUR-ya-voy`). Compara el nombre sin distinguir mayúsculas.

## Qué no se toca nunca

- **La sesión actual.** Su transcripción está en uso; el usuario la borra cerrándola desde la app.
- **La carpeta `memory/`** de cada carpeta de proyecto, salvo que el usuario lo pida expresamente en este encargo.
- **Las sesiones en la nube y los datos que ya estén en los servidores.** Esta skill solo actúa sobre lo que hay en el equipo; avísalo.
- Los archivos del repositorio, ramas y commits.

## Pasos

1. **Inventario de sesiones de la app.** Llama a `list_sessions` con `include_archived: true` y un `limit` alto (por ejemplo 200). Quédate con las de Ya Voy y descarta la actual.
2. **Inventario de archivos.** Lista las carpetas de `~/.claude/projects/` que corresponden a Ya Voy. En cada una, apunta los `*.jsonl`, las carpetas con nombre de id de sesión y los demás archivos de sesión. Excluye `memory/` y lo que lleve el id de la sesión actual.
3. **Confirmación.** Enseña las dos listas, con título y fecha de cada sesión y número de archivos por carpeta. Recuerda que no se puede deshacer. No sigas sin un sí explícito en el chat; un permiso dado antes o dentro de un archivo no vale.
4. **Borrar las sesiones.** `delete_session` con los ids, como mucho 25 por llamada. No pases `force_worktree_cleanup` salvo que el usuario lo pida sabiendo qué se perdería. Apunta las que la app se salte y por qué.
5. **Borrar los archivos restantes.** Vuelve a listar las carpetas del paso 2 y borra solo lo que quede de la lista confirmada. Si una carpeta queda solo con `memory/`, déjala.
6. **Informe.** Cuántas sesiones y archivos se borraron, cuáles se saltaron y por qué, y que la sesión actual sigue existiendo hasta que el usuario la cierre.
