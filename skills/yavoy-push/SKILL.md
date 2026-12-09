---
name: yavoy-push
description: "Inspecciona los cambios locales pendientes (modificados y no rastreados), los divide en commits atómicos coherentes por resultado siguiendo las reglas de commit del repositorio, sincroniza con origin y hace git push. Use when: se invoca /yavoy-push o se pide dividir los cambios en commits y subirlos a origin."
argument-hint: "[mensaje o filtro opcional]"
user-invocable: true
disable-model-invocation: true
---

# Dividir cambios en commits atómicos y subir a `origin` (`/yavoy-push`)

**Modelo recomendado**: `gpt-6-luna` (OpenAI) | `claude-haiku-5.5` (Claude).

Inspecciona el árbol de trabajo, agrupa los cambios en commits atómicos por resultado conforme a [AGENTS.md](../../AGENTS.md) y [la constitución](../../specs/constitucion.md), y los sube a la rama actual en `origin`.

## Reglas de commit del repositorio

- **Una sola línea**, en **español**, en modo **imperativo**, **sin punto final**, **máximo 72 caracteres**.
- **Di el resultado**, no la lista de archivos.
- **Nunca incluyas secretos ni archivos de entorno** (`.env`, keystores, APK/AAB, artefactos temporales).
- **Agrupa por resultado**:
  - Cada funcionalidad, ajuste de UI, fix o cierre de spec va con sus tests y con la actualización de `specs/mapa.md`, `specs/modelo.md` o `specs/validacion.md` si forman parte del mismo resultado.
  - Los cambios en `tasks/`, `ideas/` o `skills/` de encargos distintos van en sus propios commits.
  - Si un archivo mezcla dos cambios independientes separables por hunk sin romper compilación ni tests, sepáralos; si dependen entre sí, mantenlos juntos.

## Procedimiento

### 1. Inspeccionar

1. `git --no-pager status -uall` y `git --no-pager diff`.
2. Verifica que no hay conflictos pendientes ni archivos sensibles.
3. Divide los cambios en bloques ordenados de menor a mayor dependencia.

### 2. Verificar

Si hay código o tests de `YaVoy_FRONT/`, ejecuta la comprobación mínima de [la guía de validación](../../specs/validacion.md) (`npm run typecheck; npm test`) antes de cerrar los commits.

### 3. Crear cada commit

Para cada bloque:

1. `git reset` si hay en stage archivos de otro bloque.
2. `git add <rutas>` solo de ese bloque.
3. `git --no-pager diff --cached --name-status` para confirmar que no se cuela nada ajeno.
4. `git commit` con el mensaje según las reglas.

### 4. Sincronizar y subir

1. Si no hay remoto `origin`, dilo y termina tras los commits locales.
2. `git fetch origin` y `git pull --rebase` en silencio. Si hay conflictos, **no los resuelvas a ciegas**: detente e informa.
3. `git push` a la rama actual.
4. `git --no-pager status --short` para confirmar que el árbol queda limpio.

### 5. Confirmar

Lista los commits creados (`<hash> <mensaje>`) y confirma el push a `origin/<rama>` (o que quedaron solo en local).
