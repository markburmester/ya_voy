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

El development build de Android y el arranque con `npx expo start --dev-client` llegan con **ENT-002**; ver la skill `skills/yavoy-levantar`.
