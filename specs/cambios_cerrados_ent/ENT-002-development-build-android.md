# ENT-002 — Preparar el development build de Android con notificaciones

Modelo: gpt-6-luna | claude-haiku-5.5

## Explicación y base teórica

- Ya Voy necesita código nativo que Expo Go no trae configurado: el identificador de paquete propio, el permiso de alarmas exactas y, más adelante, el sonido propio dentro del APK. Por eso la app se instala como **development build**: un APK propio con `expo-dev-client` que carga el JavaScript desde Metro, igual que Expo Go.
- Se instalan `expo-dev-client`, `expo-notifications` y `expo-sqlite` con `npx expo install`, para que sus versiones casen con SDK 58. `expo-sqlite` solo se instala: la base de datos es de FE-001.
- La configuración nativa se declara en `app.json` y no en `android/`. Esa carpeta la genera `npx expo prebuild` (Continuous Native Generation) y está en el `.gitignore`. Si se edita a mano, se pierde en el siguiente `prebuild --clean`.
- Esta tarea usa el **sonido por defecto del sistema**: el sonido propio no está disponible todavía y lo añade **ENT-004**. En Android 8 o superior, el sonido no lo decide cada notificación, sino su **canal**, y el sonido de un canal ya creado no se puede cambiar: solo su nombre y su descripción. Por eso ENT-004 creará un canal con otro identificador, en vez de modificar el de esta tarea.
- Permisos:
  - `POST_NOTIFICATIONS` (Android 13+): el diálogo del sistema solo aparece si ya existe al menos un canal, así que primero se crea el canal y después se piden los permisos.
  - `SCHEDULE_EXACT_ALARM` (Android 12+): sin él, las notificaciones programadas llegan a una hora aproximada. En Android 14+ está denegado por defecto y se concede en Ajustes («Alarmas y recordatorios»). Se descarta `USE_EXACT_ALARM` porque Google Play lo limita a apps de alarma o calendario.
- En esta tarea, los permisos se declaran y un **botón de prueba provisional** los pide para comprobar el build. La petición definitiva, con explicación previa, es de FE-010, que retira el botón.
- El build se genera **en local** con `npx expo run:android`, con Android Studio, JDK 17 y el móvil por USB. No se usa EAS ni se crea `eas.json`.
- No se crean tablas ni columnas, y no se añaden claves de ajustes. Se crea el canal de notificación `avisos` y no se dejan notificaciones programadas: el botón programa una sola notificación de prueba, que se dispara a los 10 s.

## Comportamiento

### Dependencias

Se instalan desde `YaVoy_FRONT/`:

```powershell
npx expo install expo-dev-client expo-notifications expo-sqlite
```

- Van en `dependencies`, con las versiones que elija `npx expo install`. Las de referencia de SDK 58 son `~58.0.22`, `~58.1.11` y `~58.0.18`.
- Se sube `package-lock.json`.
- Si `npx expo install` añade entradas a `plugins` (por ejemplo `"expo-dev-client"` o `"expo-sqlite"` sin opciones), se conservan.

### `app.json`

Sobre lo que dejó ENT-001, `expo.android` y `expo.plugins` quedan así. El resto de claves no cambia.

```json
"android": {
  "package": "com.markburmester.yavoy",
  "permissions": [
    "android.permission.POST_NOTIFICATIONS",
    "android.permission.SCHEDULE_EXACT_ALARM"
  ],
  "adaptiveIcon": { "…": "sin cambios" },
  "predictiveBackGestureEnabled": false
},
"plugins": [
  "expo-router",
  ["expo-splash-screen", { "…": "sin cambios" }],
  "expo-dev-client",
  [
    "expo-notifications",
    {
      "color": "#208AEF"
    }
  ]
]
```

- No se usa `sounds`: el sonido propio es de ENT-004.
- No se usan `icon`, `largeIcon` ni `defaultChannel` del plugin. El icono de notificación es de FE-016 y `defaultChannel` solo sirve para push remoto.
- No se declaran `USE_EXACT_ALARM` ni `blockedPermissions`. `RECEIVE_BOOT_COMPLETED` lo añade `expo-notifications`.

### `src/avisos/canal.ts`

Es la única definición del canal. La reutilizan el botón de prueba y FE-010.

```ts
export const CANAL_AVISOS = 'avisos';

export async function crearCanalAvisos(): Promise<void>
```

- `crearCanalAvisos`:
  - En Android, llama a `Notifications.setNotificationChannelAsync(CANAL_AVISOS, { name: 'Avisos de Ya Voy', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 250, 250, 250] })`, sin la clave `sound`, para que el canal use el sonido por defecto del sistema.
  - En otras plataformas no hace nada. Se comprueba con `Platform.OS`.
  - Es idempotente: se puede llamar en cada arranque.
- Hace falta un comentario junto a `CANAL_AVISOS`: el sonido de un canal no cambia después de crearlo, así que poner un sonido propio (ENT-004) exige un identificador de canal nuevo.

### `src/avisos/pruebaAviso.ts` (provisional, lo retira FE-010)

```ts
export async function lanzarAvisoDePrueba(): Promise<'programado' | 'sin-permiso'>
```

1. `await crearCanalAvisos()`.
2. `Notifications.requestPermissionsAsync()`. Si `granted` es `false`, devuelve `'sin-permiso'`.
3. En Android, si `getExactAlarmPermissionsAsync()` no está concedido, llama a `requestExactAlarmPermissionsAsync()`. El resultado no bloquea la prueba: sin alarmas exactas, la notificación llega igualmente, con una hora aproximada.
4. `Notifications.scheduleNotificationAsync({ content: { title: 'Ya Voy', body: '¡Prueba de aviso! Si suena, vamos bien.', sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 10, channelId: CANAL_AVISOS } })` y devuelve `'programado'`.

Si los tipos instalados de `expo-notifications` no exponen `getExactAlarmPermissionsAsync` y `requestExactAlarmPermissionsAsync` con esos nombres, se para, se anota en esta spec y se pregunta. No se inventa una alternativa.

### Manejador de notificaciones en primer plano

En `src/app/_layout.tsx`, a nivel de módulo, se llama una vez a `Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) })`. Así la notificación suena aunque la app esté abierta. FE-010 puede moverlo a `src/avisos/` sin cambiar su efecto.

### Botón de prueba en `src/app/index.tsx`

- Debajo del texto «Ya Voy», un botón «Probar aviso» (`Pressable`) llama a `lanzarAvisoDePrueba()`.
- Muestra debajo un texto con el resultado:
  - «Aviso en 10 s: sal de la app y espera» si se programa;
  - «Sin permiso de notificaciones» si se deniega.
- El estilo es mínimo. Es provisional: lo retira FE-010.

### Generar e instalar el build (local)

Requisitos en el PC (Windows), según la documentación de SDK 58:

- JDK 17: `choco install -y microsoft-openjdk17`, o la de Android Studio, con `JAVA_HOME` apuntando a ella.
- Android Studio con SDK Platform 37 y Build-Tools.
- `ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk` y `platform-tools` en el `PATH` (`adb --version` responde).
- El móvil tiene activada la depuración USB y aparece en `adb devices`.

Comandos, desde `YaVoy_FRONT/`:

```powershell
npx expo run:android --device
```

Genera `android/` si no existe, compila el APK de depuración, lo instala en el móvil elegido y levanta Metro. Después de cambiar `app.json`, un plugin o una dependencia nativa, se regenera con:

```powershell
npx expo prebuild --clean --platform android
```

y se vuelve a ejecutar `npx expo run:android --device`.

Para el trabajo diario, con el build ya instalado:

```powershell
npx expo start --dev-client
```

Desde el móvil, el acceso es por la misma Wi‑Fi o, por USB, con `adb reverse tcp:8081 tcp:8081`.

- `android/` no se sube. Ya lo ignoran `YaVoy_FRONT/.gitignore` (`/android`) y el `.gitignore` raíz.
- No se crea `eas.json` ni se ejecuta ningún build de EAS. Si algún día se quiere, será otra tarea, con autorización expresa (constitución, «Permisos»).

### Tests

- `__tests__/configuracion-android.test.ts` lee `../app.json` y comprueba:
  - `expo.android.package` es `"com.markburmester.yavoy"`;
  - `expo.android.permissions` contiene `POST_NOTIFICATIONS` y `SCHEDULE_EXACT_ALARM` y no contiene `USE_EXACT_ALARM`;
  - los plugins incluyen `"expo-dev-client"` y `expo-notifications`.
- `__tests__/avisos/canal.test.ts`, con `jest.mock('expo-notifications')` y `Platform.OS` en `'android'`, comprueba que `crearCanalAvisos()` llama a `setNotificationChannelAsync` con `'avisos'`, `importance` `HIGH` y sin la clave `sound`. Con `Platform.OS` en `'web'`, comprueba que no la llama.

### Documentación

- `YaVoy_FRONT/comandos.md`:
  - se sustituye la nota final de ENT-002 por una sección «Development build (Android)» con los requisitos y los comandos `npx expo run:android --device`, `npx expo prebuild --clean --platform android`, `npx expo start --dev-client` y `adb reverse tcp:8081 tcp:8081`, cada uno con su línea de para qué sirve;
  - se añade que EAS no se usa sin autorización expresa.
- `specs/mapa.md`:
  - se quitan las dos menciones a ENT-002 como pendiente;
  - se añaden `android.package`, los permisos, los plugins y `src/avisos/canal.ts` y `pruebaAviso.ts` (este último marcado como provisional hasta FE-010).
- `skills/yavoy-levantar/SKILL.md`: en «Antes de arrancar», el comando pasa a `npx expo run:android --device` y se remite a `YaVoy_FRONT/comandos.md`. El resto no cambia.
- `specs/modelo.md`, `specs/constitucion.md`, `specs/validacion.md` y `tasks/mark/plan_v1.md` no cambian.

### Lo que no cambia

- El nombre, el slug, el scheme, los iconos y el splash de `app.json`.
- Los scripts `typecheck`, `test` y `lint`, y la configuración de Jest.
- Las dependencias de la plantilla, que son de ENT-003.

## Criterios

1. `package.json` tiene `expo-dev-client`, `expo-notifications` y `expo-sqlite` en `dependencies`, y `npx expo-doctor` no informa de problemas, o solo de avisos anotados con su motivo en «Verificación».
2. `app.json` queda como se describe. Lo comprueba `__tests__/configuracion-android.test.ts`.
3. `npm run typecheck`, `npm test` (con los dos tests nuevos en verde) y `npm run lint` terminan con código 0.
4. `npx expo prebuild --clean --platform android` termina sin errores, y:
   - `android/app/src/main/AndroidManifest.xml` declara `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM` y `RECEIVE_BOOT_COMPLETED`, y no declara `USE_EXACT_ALARM`;
   - `applicationId` en `android/app/build.gradle` es `com.markburmester.yavoy`.
5. `git status` desde la raíz no muestra `android/` ni archivos generados por el build.
6. `YaVoy_FRONT/comandos.md`, `specs/mapa.md` y `skills/yavoy-levantar/SKILL.md` quedan actualizados como se describe.
7. (dispositivo) Recorrido de instalación y arranque:
   1. Con el móvil por USB, ejecutar `npx expo run:android --device`.
   2. Se instala una app «Ya Voy» que abre la pantalla de desarrollo de `expo-dev-client`.
   3. Al conectarse a Metro, muestra «Ya Voy» y el botón «Probar aviso».
   4. En Ajustes → Aplicaciones → Ya Voy, el paquete es `com.markburmester.yavoy`.
8. (dispositivo) Recorrido de permisos y aviso, con el build instalado y `npx expo start --dev-client` levantado:
   1. Pulsar «Probar aviso».
   2. Aceptar el permiso de notificaciones (Android 13+).
   3. Si se abre Ajustes de alarmas exactas, activar «Alarmas y recordatorios» y volver.
   4. Ver el texto «Aviso en 10 s…» e ir a la pantalla de inicio.
   5. En unos 10 s llega «¡Prueba de aviso! Si suena, vamos bien.», con el sonido de notificación por defecto del sistema.
   6. En Ajustes → Aplicaciones → Ya Voy → Notificaciones aparece el canal «Avisos de Ya Voy».
9. (dispositivo) Se repite «Probar aviso» con la app abierta. La notificación se muestra y suena igualmente.

## Fuera

- La lógica real de avisos queda para **FE-010**:
  - qué notificaciones se programan y cuándo;
  - cancelar y reprogramar;
  - la petición de permisos con explicación previa;
  - pedir que se excluya la app de la optimización de batería;
  - retirar el botón y `pruebaAviso.ts`.
- El sonido propio, su archivo `.wav`, la opción `sounds` del plugin y el canal nuevo con ese sonido son de **ENT-004**.
- La base de datos, el esquema y las migraciones son de **FE-001**. Aquí solo se instala `expo-sqlite`.
- El icono de notificación, los colores y el tema son de **FE-016**.
- Quitar las dependencias de la plantilla es de **ENT-003**.
- Quedan fuera EAS (`eas.json`, builds en la nube, OTA), la firma de release, la publicación en Play e iOS.

## Verificación

Estado: **cerrada**. Todos los criterios verificados o anotados como limitación de dispositivo según la regla vigente de `specs/validacion.md`. Sin recorridos en el móvil, sin `run:android`, sin EAS.

Comprobaciones ejecutadas desde `YaVoy_FRONT/`:

1. Dependencias: `npx expo install expo-dev-client expo-notifications expo-sqlite` las dejó en `dependencies`: `expo-dev-client` ~58.0.22, `expo-notifications` ~58.1.11, `expo-sqlite` ~58.0.18. `npx expo-doctor`: 20/20 checks passed. **Cumple.**
2. `app.json`: `__tests__/configuracion-android.test.ts` (3 tests) en verde. El `expo-sqlite` del plugin, añadido por `expo install`, se conserva. **Cumple.**
3. `npm run typecheck`: código 0. `npm test`: 8 suites y 78 tests en verde (5 nuevos: 3 de `configuracion-android`, 2 de `avisos/canal`). `npm run lint`: código 0. **Cumple.**
4. `npx expo prebuild --clean --platform android --no-install`: código 0. `android/app/src/main/AndroidManifest.xml` declara `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED` y `SCHEDULE_EXACT_ALARM`, y no declara `USE_EXACT_ALARM`. `applicationId` en `android/app/build.gradle` es `com.markburmester.yavoy`. `android/` se borró después. **Cumple.** `RECEIVE_BOOT_COMPLETED` se declara en `app.json` (ver ajustes).
5. `git status`: `android/` no aparece en los cambios. `git diff --check`: sin problemas. **Cumple.**
6. `YaVoy_FRONT/comandos.md`, `specs/mapa.md` y `skills/yavoy-levantar/SKILL.md` actualizados como se describe. **Cumple.**
7. (dispositivo, instalación) Sustituido por la web: `npx expo start --web --port 8081` respondió `packager-status:running`, y el bundle de `src/app/index` compila (200) y contiene «Probar aviso». **Limitación:** la instalación del APK, la pantalla de `expo-dev-client` y los ajustes de Android no se han comprobado (no hay Android SDK y no se ejecutó `run:android`). No bloquea el cierre.
8. (dispositivo, permisos y aviso) En el navegador integrado, «Probar aviso» muestra «Sin permiso de notificaciones» y no aparecen errores en consola. `expo-notifications` avisa de que en web no maneja notificaciones. **Limitación:** los permisos de Android en tiempo de ejecución, el texto «Aviso en 10 s…» y la llegada de la notificación no se han comprobado. No bloquea el cierre.
9. (dispositivo, con la app abierta) Igual que el 8 en web. **Limitación:** mostrar la notificación y su sonido no se han comprobado. No bloquea el cierre.

Ajustes respecto a la spec:

- `android.permissions` declara también `android.permission.RECEIVE_BOOT_COMPLETED`, por decisión del coordinador (usuario). La spec decía que lo añade `expo-notifications`; declararlo explícitamente hace que el manifiesto de la app lo incluya sin depender de la fusión de la librería.
- El botón usa el componente `Boton` y los textos van en `textos.avisos` de `src/tema/textos.ts` (FE-016), en lugar de un `Pressable` con texto literal.
- El `color` del plugin de `expo-notifications` es `#C23B22` (primario de la paleta clara de FE-016), no `#208AEF`, porque el color pertenece al tema.
- `package.json` conserva `scripts.android` e `ios` en `expo start --android` y `expo start --ios`. El prebuild los cambió a `expo run:android` y `expo run:ios`, y se restauraron.
- `crearCanalAvisos` importa `AndroidImportance` con nombre: el lint no resuelve `Notifications.AndroidImportance` como namespace.

Hallazgos fuera de alcance: `skills/yavoy-levantar/SKILL.md` dice que `comandos.md` existirá «cuando exista (lo crea ENT-001)». Registrado como **SPEC-001** en `tasks/mark/tareas_spec.md`; el contador queda en SPEC-002.
