# ENT-005 — Exportar un APK actualizable por OTA con EAS Update

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Hasta ahora la app solo se instala como development build: un APK de depuración que carga el JavaScript desde Metro, en el PC. Este cambio añade un **APK autónomo** (build release, con el JavaScript embebido) que se puede instalar en cualquier Android y que recibe **actualizaciones OTA** (over the air) con **EAS Update**, sin reinstalar.
- Una OTA solo sustituye el JavaScript y los assets. El código nativo (plugins, dependencias nativas, permisos, `app.json` nativo) va dentro del APK; si cambia, hace falta otro build.
- Para que una OTA no llegue a un APK incompatible, cada build lleva un **`runtimeVersion`** y solo acepta actualizaciones con el mismo valor. Se usa la política `fingerprint`: el valor es un hash del código nativo del proyecto, así que cambia solo cuando cambia lo nativo.
- Cada build pertenece a un **canal**. `eas update --channel preview` publica para los APK compilados con el perfil `preview`. Se usa un único perfil y un único canal: `preview`.
- El APK se compila **en la nube de EAS** (`eas build`), no en el PC, porque el PC no tiene Android SDK. EAS genera y guarda la clave de firma de Android en la cuenta de Expo del usuario (`elxuleta`) y deja el APK en un enlace de descarga.
- `expo-dev-client` se mantiene: el perfil `preview` no usa `developmentClient`, compila en release y en release el launcher de desarrollo no se activa. El development build local (ENT-002) no cambia.
- **Excepción expresa a «todo se queda en el dispositivo»** (constitución, «Cómo se implementa»): esta spec decide que el APK `preview` consulte al arrancar el servidor de EAS Update (`https://u.expo.dev/<projectId>`) para descargar la última actualización de su canal y runtime. Es la única llamada de red; no envía datos del usuario ni de la base de datos. El development build no la hace: con `expo-dev-client` en depuración, `expo-updates` no comprueba actualizaciones.
- No se crean ni modifican tablas, columnas, notificaciones programadas ni claves de ajustes.

## Comportamiento

### Proyecto en EAS

Desde `YaVoy_FRONT/`, con la sesión de Expo iniciada por el usuario (`npx eas-cli login`) y **tras su autorización expresa**:

```powershell
npx eas-cli init
```

- Crea el proyecto `ya-voy` en la cuenta del usuario y escribe en `app.json` `expo.owner` y `expo.extra.eas.projectId`. Se conservan tal cual los escriba.
- Si el proyecto ya existe en la cuenta, se enlaza a ese.

### Dependencias

```powershell
npx expo install expo-updates
```

- Queda en `dependencies` con la versión que elija `npx expo install` para SDK 58. Si añade `"expo-updates"` a `plugins`, se conserva.
- Se sube `package-lock.json`.

### `app.json`

Además de lo que escriba `eas init`, se añaden en `expo`:

```json
"runtimeVersion": { "policy": "fingerprint" },
"updates": { "url": "https://u.expo.dev/<projectId>" }
```

- `<projectId>` es el mismo valor que `expo.extra.eas.projectId`.
- No se cambian `checkAutomatically` ni `fallbackToCacheTimeout`: con los valores por defecto (`ON_LOAD` y `0`), la app arranca con el bundle que tiene y la actualización descargada se aplica en el siguiente arranque.
- `version` sigue en `1.0.0`. El resto de claves no cambia.

### `YaVoy_FRONT/eas.json` (nuevo)

```json
{
  "cli": {
    "version": ">= 28.5.0",
    "appVersionSource": "local"
  },
  "build": {
    "preview": {
      "distribution": "internal",
      "channel": "preview",
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

- Solo el perfil `preview`. No hay `development` ni `production`.
- `appVersionSource: "local"`: `versionCode` y `version` salen de `app.json`; no se incrementan solos. Instalar un APK nuevo con el mismo `versionCode` encima del anterior funciona.
- Sin `submit`: no se publica en Play.

### Generar el APK (EAS, nube)

Tras la autorización expresa del usuario para esa operación:

```powershell
npx eas-cli build --platform android --profile preview
```

- La primera vez, EAS pide generar una clave de firma de Android y se acepta: queda en la cuenta de Expo y se reutiliza en los siguientes builds, de modo que cada APK nuevo se instala encima del anterior.
- EAS empaqueta el árbol de trabajo de `YaVoy_FRONT/` (incluidos los cambios sin commit, salvo lo ignorado). Antes de lanzarlo se pregunta al usuario qué hacer con los cambios sin commit ajenos a esta spec.
- El resultado es un enlace al build en `expo.dev` con el APK descargable.

### Publicar una actualización OTA

Tras la autorización expresa del usuario para esa operación:

```powershell
npx eas-cli update --channel preview --message "<qué cambia>"
```

- Exporta el bundle de JavaScript y los assets y los publica en el canal `preview` con el runtime (fingerprint) calculado en el PC. Solo lo reciben los APK con el mismo runtime.
- Si el fingerprint local no coincide con el del APK instalado (porque cambió algo nativo), la actualización no llega a ese APK y hace falta un build nuevo.
- La app aplica la actualización en el siguiente arranque en frío (cerrarla del todo y volver a abrirla), a veces dos.

### Tests

`__tests__/configuracion-eas.test.ts` (nuevo) lee `../app.json` y `../eas.json` y comprueba:

- `expo.runtimeVersion` es `{ policy: "fingerprint" }`;
- `expo.updates.url` es `https://u.expo.dev/` seguido de `expo.extra.eas.projectId`, y ese id no está vacío;
- `build.preview` tiene `distribution: "internal"`, `channel: "preview"` y `android.buildType: "apk"`, y no tiene `developmentClient: true`;
- `expo-dev-client` sigue en los plugins.

### Documentación

- `YaVoy_FRONT/comandos.md`:
  - nueva sección «APK con actualizaciones OTA (EAS)» con: iniciar sesión (`npx eas-cli login`, lo hace el usuario), `npx eas-cli build --platform android --profile preview` (genera el APK en la nube y da el enlace), `npx eas-cli update --channel preview --message "<qué cambia>"` (publica una OTA), cuándo hace falta un build nuevo (cambio nativo; fingerprint distinto) y que la OTA se aplica en el siguiente arranque en frío;
  - la nota «No se usa EAS… ni se crea `eas.json`» se sustituye por: cada `eas build` o `eas update` requiere autorización expresa del usuario (constitución, «Permisos»);
  - en «Development build (Android)», «no se usa EAS» pasa a «no usa EAS».
- `specs/mapa.md`: en la configuración, `eas.json` (perfil `preview`, APK, canal `preview`), `expo-updates`, `runtimeVersion` con `fingerprint`, `updates.url`, `owner` y `extra.eas.projectId`; que el APK `preview` consulta EAS Update al arrancar (ENT-005).
- `specs/modelo.md`, `specs/constitucion.md`, `specs/validacion.md` y `tasks/mark/plan_v1.md` no cambian.

### Lo que no cambia

- El código de `src/`: no se usa la API de `expo-updates` (ni comprobación manual ni aviso de actualización en pantalla).
- El development build local, sus comandos y `expo-dev-client`.
- `name`, `slug`, `scheme`, `version`, iconos, splash, permisos y el resto de plugins de `app.json`.

## Criterios

1. `package.json` tiene `expo-updates` en `dependencies` y `npx expo-doctor` no informa de problemas, o solo de avisos anotados con su motivo en «Verificación».
2. `app.json` y `eas.json` quedan como se describe. Lo comprueba `__tests__/configuracion-eas.test.ts`.
3. `npm run typecheck`, `npm test` (con el test nuevo en verde) y `npm run lint` terminan con código 0.
4. `npx expo config --type public` muestra `runtimeVersion` con `policy: "fingerprint"` y `updates.url` con el `projectId`. `npx expo prebuild --clean --platform android --no-install` termina sin errores y `android/app/src/main/AndroidManifest.xml` declara `expo.modules.updates.EXPO_UPDATE_URL` con esa URL; después se borra `android/`.
5. `YaVoy_FRONT/comandos.md` y `specs/mapa.md` quedan actualizados como se describe.
6. Con la autorización del usuario, `npx eas-cli build --platform android --profile preview` termina en estado `finished` y da un enlace al APK; la página del build muestra el canal `preview` y un runtime version de fingerprint.
7. (dispositivo) Recorrido de instalación y OTA, que hace el usuario cuando quiera; no se pide antes de cerrar (constitución: no se comprueba nada en el móvil):
   1. Descargar el APK del enlace e instalarlo. La app abre directamente en la pantalla de inicio, sin la pantalla de `expo-dev-client` y sin Metro.
   2. Con un cambio visible de JavaScript publicado con `eas update --channel preview` (con autorización), cerrar la app del todo y abrirla dos veces: aparece el cambio.

## Fuera

- Publicar en Google Play, el formato AAB, `eas submit` y un perfil `production`.
- Builds de iOS.
- Un perfil `development` en EAS (el development build sigue siendo local, ENT-002).
- Usar la API de `expo-updates` en la app (comprobar o aplicar actualizaciones a mano, avisar en pantalla).
- Incrementar `versionCode` automáticamente.
- Automatizar builds o actualizaciones (CI, EAS Workflows).
- El sonido propio de los avisos (**ENT-004**).
