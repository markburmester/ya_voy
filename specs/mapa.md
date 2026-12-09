# Mapa

Ya Voy ayuda a llegar a tiempo a los planes: pregunta a qué hora has quedado, adónde vas y qué tienes que hacer antes, y calcula a qué hora empezar a prepararte con un perfil de lo que tardas en cada cosa. Funciona entera en local en Android.

Este mapa describe la estructura que ya existe y se corrige con cada cambio que la altere. Las decisiones de producto de la primera versión están en [plan_v1.md](../tasks/mark/plan_v1.md).

## YaVoy_FRONT

Expo SDK 58 (`expo` ~58.1.2), React Native 0.88.1, React 19.3, Expo Router ~58.0.35, TypeScript ~6.0.3, Jest ~30.5 con `jest-expo`, ESLint con `eslint-config-expo`. Creado con la plantilla `default` de `create-expo-app` (**ENT-001**). Los comandos están en [YaVoy_FRONT/comandos.md](../YaVoy_FRONT/comandos.md).

| Ruta | Qué contiene |
|---|---|
| `src/app/` | Rutas de Expo Router (cada archivo es una pantalla). `_layout.tsx`: `Stack` sin cabecera, `StatusBar` automática y manejador de notificaciones en primer plano (ENT-002). `index.tsx`: muestra `textos.app.nombre` con `Texto` dentro de `Pantalla` (FE-016) y el botón provisional «Probar aviso» (ENT-002). `onboarding.tsx`: ruta `/onboarding`, una pantalla con las 6 tareas predefinidas y un stepper (−5, −1, +1, +5) por tarea; «Listo» guarda con `repo.onboarding.completar` y va al inicio; si el onboarding ya está hecho, redirige al inicio (FE-005). El botón provisional «Ajustes» abre `/ajustes` (FE-015) y el botón provisional «Mis tiempos» abre `/perfil` (FE-014). `perfil.tsx`: ruta `/perfil`, una fila por tarea activa con su minutaje pesimista y la diferencia con humor; «Editar» abre la edición en la propia fila (nombre y estimación inicial, con «Guardar» y «Cancelar»), y las tareas propias tienen «Borrar», con confirmación en pantalla, que archiva la tarea (FE-014). `ajustes/index.tsx`: `/ajustes`, margen y preaviso con «Guardar», lista de destinos (tocar para editar, «Borrar» con confirmación, «Añadir destino») y recarga al recuperar el foco. `ajustes/destino.tsx`: `/ajustes/destino`, con parámetro opcional `id` (sin `id` crea, con `id` edita) (FE-015). |
| `src/calculo/` | Lógica pura de horario (`horario.ts`, `calcularHorario`, FE-002), de estimación pesimista (`estimacion.ts`, `estimarPesimista`, FE-003) y de los minutos del stepper del onboarding (`minutosOnboarding.ts`, `ajustarMinutos`, límites 1 a 180, FE-005). Validación de los minutos de ajustes y destinos (`ajustes.ts`: `RANGOS`, `validarMinutos`, `ajustarMinutos`, `validarAjustes`, `validarDestino`, FE-015). Tiempos del perfil (`perfil.ts`, `armarFilasPerfil`, `validarEdicion`, FE-014). |
| `src/datos/` | Persistencia local con `expo-sqlite` (FE-001). `tipos.ts`: tipos del dominio y `ErrorDatos`. `baseDatos.ts`: interfaz `BaseDatos`, subconjunto de `SQLiteDatabase`. `esquema.ts`: `MIGRACIONES`, `VERSION_ESQUEMA` y `migrar` (versión en `PRAGMA user_version`). `semilla.ts`: las seis tareas predefinidas. `repositorio.ts`: `crearRepositorio(db)`, el único sitio con SQL; incluye el grupo `onboarding` (`hecho`, `completar`, FE-005), que FE-012 consultará para decidir la pantalla de arranque. `abrirBase.ts`: `abrirBase()` abre `yavoy.db`, activa WAL y claves foráneas y migra, una vez por proceso. Datos e invariantes en [modelo.md](modelo.md). |
| `src/avisos/` | `canal.ts`: `CANAL_AVISOS` (`avisos`) y `crearCanalAvisos()`, el único canal de notificación (ENT-002). `pruebaAviso.ts`: `lanzarAvisoDePrueba()`, provisional, lo retira FE-010 (ENT-002). El resto de avisos es de FE-010. |
| `src/componentes/` | Componentes base `Pantalla`, `Texto` y `Boton` (FE-016). Leen colores y medidas solo con `useTema()`. `CampoMinutos.tsx`: entrada de minutos con botones −/+ y `textoErrorMinutos` para los mensajes de error (FE-015). |
| `src/tema/` | Paleta clara y oscura (`paleta.ts`, `elegirPaleta`), medidas (`medidas.ts`), `contraste.ts`, el hook `useTema.ts` y el catálogo de textos `textos.ts` con `interpolar` y `elegirVariante` (FE-016), con los grupos `ajustes` (FE-015) y `perfil` (FE-014). Textos con tono de la diferencia de estimación (`textosDiferencia.ts`, `textoDiferencia`, FE-003). |
| `assets/` | Iconos y splash de la plantilla. |
| `__tests__/` | Tests de Jest fuera de `src/`. `entorno.test.ts`: prueba de humo. `datos/`: esquema y repositorio (FE-001). |
| `pruebas/` | Ayudas de test fuera de `src/` y de `__tests__/`. `baseEnMemoria.ts`: `crearBaseEnMemoria()`, una `BaseDatos` real en memoria con `node:sqlite` (FE-001). No entra en la app. |
| `metro.config.js` | Añade `wasm` a `assetExts` para que `expo-sqlite` funcione en web (FE-001). |

- Los textos de la app viven en `src/tema/textos.ts` (FE-016). Los de la diferencia de estimación siguen en `src/tema/textosDiferencia.ts` (FE-003), fuera de ese catálogo.
- Alias de importación: `@/` → `src/` y `@/assets/` → `assets/`, en `tsconfig.json` y en el `moduleNameMapper` de Jest (`package.json`).
- `tsconfig.json` declara `"types": ["jest"]`: TypeScript 6 no incluye tipos globales por defecto.
- `app.json`: nombre «Ya Voy», slug `ya-voy`, scheme `yavoy`, vertical, modo de color automático. `android.package` es `com.markburmester.yavoy`. Declara los permisos `POST_NOTIFICATIONS` y `SCHEDULE_EXACT_ALARM`, y los plugins `expo-dev-client`, `expo-notifications` (con `color`) y `expo-sqlite` (ENT-002).
- Dependencias añadidas con `npx expo install` (ENT-002): `expo-dev-client`, `expo-notifications` y `expo-sqlite`. `expo-sqlite` la usa `src/datos/abrirBase.ts` (FE-001).
- `tsconfig.json` añade `"node"` a `types` para que `pruebas/baseEnMemoria.ts` vea `node:sqlite` (FE-001); no hay dependencias nuevas.
