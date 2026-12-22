# Comandos de YaVoy_FRONT

Todos se ejecutan desde `YaVoy_FRONT/`.

| Comando | Para qué sirve |
|---|---|
| `npm install` | Instala las dependencias (tras clonar o al cambiar `package.json`). |
| `npx expo install <paquete>` | Añade una dependencia con la versión compatible con el SDK. Úsalo en lugar de `npm install <paquete>`. |
| `npx expo start` | Levanta Metro, el servidor de desarrollo. |
| `npx expo start --web` | Abre la app en el navegador. Solo sirve para revisar disposición y navegación: la base de datos y las notificaciones no funcionan igual en web. |
| `npm run typecheck` | Comprueba los tipos con TypeScript, sin generar archivos. |
| `npm test` | Ejecuta los tests de Jest (`jest-expo`). |
| `npm run lint` | Pasa ESLint con la configuración de Expo. |
| `npx expo-doctor` | Diagnostica dependencias y configuración incompatibles con el SDK. |

## Development build (Android)

La app se instala como development build: un APK propio con `expo-dev-client` que carga el JavaScript desde Metro. Se genera en local; no usa EAS.

Requisitos en el PC (Windows):

- JDK 17: `choco install -y microsoft-openjdk17`, o el de Android Studio, con `JAVA_HOME` apuntando a él.
- Android Studio con SDK Platform 37 y Build-Tools.
- `ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`, con `platform-tools` en el `PATH` (`adb --version` responde).
- El móvil con depuración USB activada, visible en `adb devices`.

| Comando | Para qué sirve |
|---|---|
| `npx expo run:android --device` | Genera `android/` si falta, compila el APK de depuración, lo instala en el móvil elegido y levanta Metro. |
| `npx expo prebuild --clean --platform android` | Regenera `android/` tras cambiar `app.json`, un plugin o una dependencia nativa. Después, vuelve a ejecutar `run:android`. |
| `npx expo start --dev-client` | Levanta Metro para el development build ya instalado (trabajo diario). |
| `adb reverse tcp:8081 tcp:8081` | Conecta por USB el móvil con Metro. Sin él, el móvil debe estar en la misma Wi‑Fi. |

- `android/` no se sube: lo ignoran `YaVoy_FRONT/.gitignore` y el `.gitignore` raíz.
- La skill que levanta Metro está en `skills/yavoy-levantar`.

## APK con actualizaciones OTA (EAS)

Además del development build, la app se distribuye como un APK release que se compila en la nube de EAS y recibe actualizaciones OTA (over the air) con EAS Update (ENT-005). El proyecto es `@elxuleta/ya-voy`; la configuración está en `eas.json` (perfil `preview`: APK, distribución interna, canal `preview`) y en `app.json` (`runtimeVersion` con política `fingerprint` y `updates.url`).

**Cada `eas build` y cada `eas update` requiere autorización expresa del usuario** (constitución, «Permisos»).

| Comando | Para qué sirve |
|---|---|
| `npx eas-cli login` | Inicia sesión en Expo. Lo hace el usuario en su terminal; `npx eas-cli whoami` dice con qué cuenta. |
| `npx eas-cli build --platform android --profile preview` | Compila el APK en la nube de EAS y da el enlace de descarga. La clave de firma la guarda EAS en la cuenta, así que cada APK nuevo se instala encima del anterior. EAS sube el árbol de trabajo, incluidos los cambios sin commit. |
| `npx eas-cli update --channel preview --message "<qué cambia>"` | Publica una actualización OTA (JavaScript y assets) para los APK del canal `preview` con el mismo runtime. |
| `npx eas-cli build:list --platform android` | Lista los builds y sus enlaces. |
| `npx eas-cli update:list` | Lista las actualizaciones publicadas. |

- Una OTA solo cambia JavaScript y assets. Si cambia algo nativo (un plugin, una dependencia nativa, permisos u otra configuración nativa de `app.json`), cambia el fingerprint: la OTA ya no llega a los APK instalados y hace falta un build nuevo.
- La app comprueba actualizaciones al arrancar y aplica la descargada en el siguiente arranque en frío: cerrarla del todo y abrirla otra vez (a veces dos).
- El development build (`expo-dev-client`, en depuración) no recibe OTA: sigue cargando el JavaScript desde Metro.
