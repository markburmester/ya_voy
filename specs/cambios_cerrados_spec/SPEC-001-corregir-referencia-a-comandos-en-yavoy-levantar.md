# SPEC-001 — Corregir la referencia a `comandos.md` en la skill `yavoy-levantar`

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Hallazgo de ENT-002. `skills/yavoy-levantar/SKILL.md` dice que los comandos de referencia están en `comandos.md` «cuando exista (lo crea **ENT-001**)». El archivo existe desde ENT-001 en `YaVoy_FRONT/comandos.md`, y ENT-002 le añadió la sección del development build. La condición ya no es cierta y el nombre sin ruta no dice dónde está el archivo.
- Solo cambia el texto de la skill. **No se crean ni modifican tablas, columnas, notificaciones programadas ni claves de ajustes, ni código de la app.**

## Comportamiento

### Archivos

- `skills/yavoy-levantar/SKILL.md`, línea 9 (párrafo de introducción): se sustituye la frase de los comandos.

```md
<!-- antes -->
Los comandos de referencia están en `comandos.md` cuando exista (lo crea **ENT-001**); esta skill solo fija el orden y las comprobaciones.
<!-- después -->
Los comandos de referencia están en `YaVoy_FRONT/comandos.md`; esta skill solo fija el orden y las comprobaciones.
```

### Lo que no cambia

- El resto de `skills/yavoy-levantar/SKILL.md`, incluido el paso 3, que ya enlaza `YaVoy_FRONT/comandos.md`.
- `YaVoy_FRONT/comandos.md`.

## Criterios

1. **Referencia directa.** `skills/yavoy-levantar/SKILL.md` no contiene «cuando exista» ni «lo crea **ENT-001**», y la frase de los comandos nombra `YaVoy_FRONT/comandos.md`. (Lectura y `grep`.)
2. **La ruta existe.** `YaVoy_FRONT/comandos.md` está en el repositorio (`git ls-files`). (Comando.)
3. **Sin espacios sobrantes.** `git diff --check` no informa de nada. (Comando.)

## Fuera

- Revisar o reescribir el contenido de `YaVoy_FRONT/comandos.md`.
- Otras skills.

## Verificación

1. **Referencia directa.** `grep -c 'cuando exista\|lo crea \*\*ENT-001\*\*' skills/yavoy-levantar/SKILL.md` da 0, y la línea 9 dice «Los comandos de referencia están en `YaVoy_FRONT/comandos.md`; esta skill solo fija el orden y las comprobaciones.». Cumple.
2. **La ruta existe.** `git ls-files YaVoy_FRONT/comandos.md` devuelve `YaVoy_FRONT/comandos.md`. Cumple.
3. **Sin espacios sobrantes.** `git diff --check` termina con código 0 y sin avisos de espacios. Cumple.
