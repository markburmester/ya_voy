# ENT-001 — Crear el proyecto Expo en YaVoy_FRONT

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Se crea la app vacía en `YaVoy_FRONT/` con la plantilla oficial `default` de `create-expo-app`, que trae TypeScript y Expo Router ya configurados. Así no se cablea a mano el enrutado por archivos (`app/`) ni el `tsconfig`.
- Después se ejecuta el `reset-project` de la plantilla y se borra el ejemplo: queda una sola pantalla de marcador y ningún componente de demostración que luego haya que mantener.
- Se añaden los scripts `typecheck` (`tsc --noEmit`), `test` (Jest con el preset `jest-expo`) y `lint` (`expo lint`). Son las comprobaciones que piden todas las specs siguientes (ver `specs/validacion.md`).
- Los nombres de carpetas, archivos, rutas y código van **en español**, igual que las specs.
- Se deja preparada la estructura de `src/` para lo que viene: lógica pura (`calculo`), base de datos local (`datos`), notificaciones (`avisos`), componentes y tema. Así cada spec FE sabe dónde escribir.
- No se crean tablas, columnas, notificaciones programadas ni claves de ajustes. Tampoco se instalan `expo-sqlite`, `expo-notifications` ni `expo-dev-client`: son de **ENT-002**.

## Comportamiento

### Creación

1. Desde la raíz del repo: `npx create-expo-app@latest YaVoy_FRONT --template default` (SDK estable más reciente en el momento de implementar). Si el comando crea un `.git` dentro de `YaVoy_FRONT/`, se borra: el repositorio es el de la raíz.
2. Dentro de `YaVoy_FRONT/`, `npm run reset-project` y se contesta que **no** mueva el ejemplo a `app-example/` (se borra). Si la versión de la plantilla no pregunta y crea `app-example/`, se borra a mano.
3. Se eliminan `scripts/reset-project.js` y el script `reset-project` de `package.json`.

### Configuración

- `app.json` → `expo`:
  - `name`: `"Ya Voy"`, `slug`: `"ya-voy"`, `scheme`: `"yavoy"`;
  - `orientation`: `"portrait"`, `userInterfaceStyle`: `"automatic"` (respeta el modo oscuro del sistema);
  - el resto, como lo deja la plantilla. No se añaden `android.package` ni plugins: son de ENT-002.
- `package.json` → `scripts` (se conservan los de la plantilla y se añaden o ajustan estos):
  - `"typecheck": "tsc --noEmit"`
  - `"test": "jest"`
  - `"lint": "expo lint"` (si la plantilla ya lo trae, se deja)
- Dependencias de desarrollo, instaladas con `npx expo install jest-expo jest @types/jest -- --save-dev` para que las versiones casen con el SDK.
- Configuración de Jest en `package.json`:

  ```json
  "jest": {
    "preset": "jest-expo",
    "moduleNameMapper": { "^@/(.*)$": "<rootDir>/$1" }
  }
  ```

  El `moduleNameMapper` replica en Jest el alias `@/*` del `tsconfig.json` de la plantilla.
- ESLint: la configuración que genera `expo lint` la primera vez (`eslint.config.js` con `eslint-config-expo`). Sin Prettier.
- Se sube `package-lock.json`. Se mantiene el `.gitignore` que crea la plantilla en `YaVoy_FRONT/`.

### Estructura resultante

```text
YaVoy_FRONT/
  app/
    _layout.tsx      Stack de Expo Router, sin pestañas
    index.tsx        marcador: un texto «Ya Voy» centrado
  src/
    calculo/         funciones puras (horario, estimación, retraso)  → FE-002…FE-004
    datos/           expo-sqlite y repositorios                       → FE-001
    avisos/          notificaciones locales                           → FE-010
    componentes/     componentes de interfaz reutilizables
    tema/            colores, tipografía y textos con tono            → FE-016
  assets/            lo que deja la plantilla (iconos, splash, fuentes)
  __tests__/
    entorno.test.ts  prueba de humo de Jest
  comandos.md
  app.json, package.json, package-lock.json, tsconfig.json, eslint.config.js
```

- Las carpetas vacías de `src/` llevan un `.gitkeep`.
- `__tests__/entorno.test.ts` importa `@/app.json` y comprueba que `expo.name` es `"Ya Voy"`. Demuestra que Jest compila TypeScript, resuelve el alias `@/` y lee JSON. La spec que añada el primer test real puede borrarla.

### `YaVoy_FRONT/comandos.md`

Comandos que se ejecutan desde `YaVoy_FRONT/`, cada uno con una línea que explica para qué sirve:

- `npm install`
- `npx expo start` y `npx expo start --web` (este último solo para revisar disposición)
- `npm run typecheck`, `npm test`, `npm run lint`
- `npx expo-doctor`
- Una nota: el development build de Android y el arranque con `--dev-client` llegan con ENT-002 (skill `yavoy-levantar`).

### Documentación

- `specs/mapa.md`: se sustituye la sección «YaVoy_FRONT» (ahora «Pendiente de ENT-001») por la estructura real, con una línea por carpeta, el SDK y las versiones instaladas de Expo, React Native y Expo Router.
- `specs/validacion.md`: en «App (`YaVoy_FRONT`)» se quita «los scripts los crea ENT-001» y se añade `npm run lint` a los comandos. Se indica que Jest usa `jest-expo` y que el alias `@/` funciona en los tests.
- `specs/modelo.md` y `specs/constitucion.md` no cambian.

### Lo que no cambia

- `tasks/mark/plan_v1.md`, las skills y el resto de `specs/`, salvo lo indicado.
- El `.gitignore` de la raíz.

## Criterios

1. Existen `YaVoy_FRONT/` y la estructura de arriba. No hay `.git` anidado, `app-example/`, `scripts/reset-project.js` ni script `reset-project`. Comprobación: listar el árbol y `package.json`.
2. `app.json` tiene `name` `"Ya Voy"`, `slug` `"ya-voy"`, `scheme` `"yavoy"`, `orientation` `"portrait"` y `userInterfaceStyle` `"automatic"`, y no tiene `android.package`.
3. `npm run typecheck` termina con código 0.
4. `npm test` termina con código 0 y ejecuta `__tests__/entorno.test.ts` en verde.
5. `npm run lint` termina con código 0.
6. `npx expo-doctor` no informa de problemas, o solo de avisos que se dejan anotados en «Verificación» con su motivo.
7. `npx expo start --web` sirve la app y el navegador muestra «Ya Voy» en la pantalla de inicio, sin errores en la consola.
8. `YaVoy_FRONT/comandos.md`, `specs/mapa.md` y `specs/validacion.md` quedan actualizados como se describe.
9. `git status` desde la raíz no muestra `node_modules/`, `.expo/` ni otros artefactos generados como pendientes de añadir.

## Fuera

- `expo-dev-client`, `expo-notifications`, `expo-sqlite`, permisos, `android.package`, sonido, canal de notificación, `npx expo run:android` y EAS → **ENT-002**.
- Cualquier pantalla real, lógica de cálculo o tabla → specs FE.
- Colores, tipografía y tema → **FE-016**.
- Prettier, hooks de git, CI y `@testing-library/react-native` (se añade cuando una spec FE pruebe componentes).
