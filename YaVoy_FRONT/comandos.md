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

La app se instala como development build: un APK propio con `expo-dev-client` que carga el JavaScript desde Metro. Se genera en local; no se usa EAS.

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
- No se usa EAS (`eas build`, `eas update`) ni se crea `eas.json` sin autorización expresa del usuario (constitución, «Permisos»).
- La skill que levanta Metro está en `skills/yavoy-levantar`.
