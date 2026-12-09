---
name: yavoy-merge
description: "Redacta el mensaje (título) y la descripción del merge con los cambios acumulados desde el último merge a main, listos para pegar en la pull request. Use when: se invoca /yavoy-merge o se pide el mensaje o la descripción de los cambios desde el último merge."
argument-hint: "[rama destino opcional, por defecto main]"
user-invocable: true
disable-model-invocation: true
---

# Mensaje y descripción del merge (`/yavoy-merge`)

**Modelo recomendado**: `gpt-6-luna` (OpenAI) | `claude-haiku-5.5` (Claude).

Resume los cambios de la rama actual que aún no están en la rama destino (por defecto `main`) y devuelve un título y una descripción. Solo lee el repositorio: no crea commits, ramas, merges ni pull requests, y no hace `push`.

## Procedimiento

### 1. Determinar el rango

1. Si hay remoto, `git fetch origin` en silencio y usa `origin/<destino>` como referencia; si no, usa `<destino>` local.
2. Rama destino: la recibida por parámetro o `main`.
3. Rango: `<ref_destino>..HEAD`. Muestra el último commit del destino con `git --no-pager log -1 --format="%h %s (%cs)" <ref_destino>`.
4. Si hay commits locales sin subir (`git --no-pager log --oneline @{u}..HEAD`), inclúyelos y avísalo al final.
5. Si el rango está vacío, dilo y termina.

### 2. Reunir los cambios

1. `git --no-pager log --no-merges --format="%h %s" <ref_destino>..HEAD`.
2. `git --no-pager diff --stat <ref_destino>...HEAD`.
3. Identifica las tareas tocadas (`FE-XXX`, `ENT-XXX`, `SPEC-XXX`) en los commits y en las specs añadidas o movidas.
4. Lee el diff de un archivo solo si el mensaje del commit no basta.

### 3. Redactar

**Mensaje**: una línea, español, imperativo, sin punto final, ≤ 72 caracteres, con el resultado principal.

**Descripción** en Markdown, en español (omite las secciones vacías):

- `## Resumen`: 1–3 frases con lo que cambia para quien usa la app.
- `## App`, `## Entorno`, `## Specs y tareas`: viñetas por resultado, citando el identificador de tarea.
- `## Datos locales y despliegue`: solo si hay migraciones del esquema local, dependencias nuevas, permisos de Android o configuración de build.
- `## Commits`: `<hash> <mensaje>`.

No inventes verificaciones que no aparezcan en los commits o specs.

### 4. Responder

1. Una línea con el rango, número de commits y último commit del destino.
2. El mensaje en un bloque de código de una línea.
3. La descripción en un bloque `markdown`.
4. Si procede, el aviso de commits sin subir.
