# ENT-003 — Quitar dependencias de la plantilla que no se usan

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- La plantilla `default` de `create-expo-app` trae paquetes para su pantalla de demostración (iconos, imágenes, enlaces externos, efectos de cristal). ENT-001 borró esa demostración con `reset-project`, pero dejó las dependencias en `package.json`. Esta tarea quita las que la app no usa.
- Un paquete se quita si cumple las tres: nadie lo importa en `src/` ni en `__tests__/`, no aparece en `plugins` de `app.json` y no es dependencia obligatoria de otro paquete que sí se usa. Las dependencias de `expo-router` y de `expo` se leyeron en sus `package.json` de SDK 58 (`node_modules/<paquete>/package.json`, `dependencies` y `peerDependencies`), no de memoria.
- `@expo/ui` y `expo-symbols` son peer dependencies **opcionales** de `expo-router`: solo se necesitan si la app usa sus componentes. `expo-glass-effect` es dependencia directa de `expo-router`: npm lo instala solo, no hace falta declararlo. `expo-font` es dependencia directa de `expo` y de `expo-symbols`.
- `react-native-reanimated`, `react-native-worklets` y `react-native-gesture-handler` también son peers opcionales de `expo-router`, pero `react-native-drawer-layout` (dependencia de `expo-router`) los arrastra, así que npm los instala igualmente. Se conservan declarados para que su versión quede fijada con la de SDK 58 (decisión del usuario).
- Se comprobó en una copia del proyecto quitando esos paquetes (y también los tres de arriba): `npm run typecheck`, `npm test`, `npm run lint`, `npx expo-doctor` (20/20) y `npx expo export --platform web --platform android` terminan bien.
- Ninguna dependencia que añade **ENT-002** (`expo-dev-client`, `expo-notifications`, `expo-sqlite`) necesita los paquetes que se quitan: sus peers son solo `expo`, `react` y `react-native`.
- No se crean ni modifican tablas, columnas, notificaciones programadas ni claves de ajustes. No cambia código de `src/`: solo `package.json` y `package-lock.json`.

## Comportamiento

### Paquetes que se quitan de `dependencies`

| Paquete | Motivo |
|---|---|
| `@expo/ui` | Sin imports; peer opcional de `expo-router`. |
| `expo-symbols` | Sin imports; peer opcional de `expo-router`. |
| `expo-glass-effect` | Sin imports; `expo-router` lo trae como dependencia propia. |
| `expo-image` | Sin imports; la app no muestra imágenes remotas ni propias todavía. |
| `expo-web-browser` | Sin imports; la app no abre enlaces externos (todo es local). |
| `expo-device` | Sin imports; ninguna spec pendiente lo usa. |
| `expo-font` | Sin imports ni plugin; `expo` lo trae como dependencia propia. |

Comando, desde `YaVoy_FRONT/`:

```powershell
npm uninstall @expo/ui expo-symbols expo-glass-effect expo-image expo-web-browser expo-device expo-font
```

Actualiza `package.json` y `package-lock.json`, que se suben ambos.

### Paquetes que se conservan

| Paquete | Motivo |
|---|---|
| `expo`, `react`, `react-dom`, `react-native`, `react-native-web` | Base de la app y de la pantalla en web (`react-dom` y `react-native-web` son necesarios para `expo start --web`). |
| `expo-router` | Navegación. |
| `expo-constants`, `expo-linking`, `react-native-safe-area-context`, `react-native-screens` | Peers obligatorios de `expo-router`. |
| `expo-status-bar` | Dependencia de `expo-router` y la que su guía de instalación lista; la usará el tema (FE-016). |
| `expo-splash-screen` | Plugin en `app.json`. |
| `expo-system-ui` | Hace efectivo `userInterfaceStyle: "automatic"` en Android (modo oscuro del sistema, `plan_v1.md`). |
| `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler` | `expo-router` los arrastra de todos modos; se conservan con la versión fijada por SDK 58. |
| Todas las `devDependencies` | Son de `typecheck`, `test` y `lint`. |

No se tocan las versiones. No se tocan los scripts, la clave `jest` ni `app.json`.

### Lo que no cambia

- `experiments.reactCompiler` y `experiments.typedRoutes` de `app.json`. Se comprobó que con ellos el export web y Android funciona.
- `src/`, `__tests__/`, `tsconfig.json` y `eslint.config.js`.

### Documentación

- `specs/mapa.md`: no lista las dependencias retiradas, así que no necesita cambios. Si al implementar menciona alguna de ellas, se corrige.
- `YaVoy_FRONT/comandos.md`, `specs/modelo.md`, `specs/constitucion.md`, `specs/validacion.md` y `tasks/mark/plan_v1.md` no cambian.

### Orden respecto a ENT-002

Es independiente: puede hacerse antes o después. Si ENT-002 ya está implementada, se conservan `expo-dev-client`, `expo-notifications` y `expo-sqlite`; el `npm uninstall` de arriba no los toca.

## Criterios

1. `package.json` ya no contiene `@expo/ui`, `expo-symbols`, `expo-glass-effect`, `expo-image`, `expo-web-browser`, `expo-device` ni `expo-font`, y conserva todo lo listado en «Paquetes que se conservan». Se comprueba con `npm ls --depth=0` desde `YaVoy_FRONT/`.
2. `npm run typecheck`, `npm test` y `npm run lint` terminan con código 0.
3. `npx expo-doctor` no informa de problemas (20/20), o solo de avisos ya presentes antes del cambio y anotados en «Verificación».
4. Pantalla en web: con `npx expo start --web`, la ruta `/` muestra «Ya Voy» sin errores en la consola del navegador ni en la salida de Metro.
5. `git status` solo muestra cambios en `package.json` y `package-lock.json` de `YaVoy_FRONT/`.

## Fuera

- Quitar `react-native-reanimated`, `react-native-worklets` y `react-native-gesture-handler`, o `expo-status-bar`: se conservan.
- Decidir si se mantiene `experiments.reactCompiler`.
- Cambiar versiones de paquetes o actualizar el SDK.
- Las dependencias que añade ENT-002 y el sonido propio de ENT-004.
- Volver a añadir un paquete retirado cuando una spec FE lo necesite (por ejemplo `expo-image` o fuentes propias): lo instalará esa spec con `npx expo install`.
- Borrar assets de la plantilla (`assets/expo.icon`, imágenes) o cambiar iconos, que son de FE-016.
