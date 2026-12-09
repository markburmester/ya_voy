---
name: yavoy-levantar
description: "Levanta en local el servidor de Metro (Expo, puerto 8081) para el development build de Android, comprueba que responde y explica cómo conectar el móvil; opcionalmente abre la versión web para recorridos visuales. Use when: se pide arrancar, levantar o ejecutar la app en local o preparar un recorrido (dispositivo)."
user-invocable: false
---

# Levantar Ya Voy en local

Arranca Metro para que el development build instalado en el Android del usuario cargue el código local, y comprueba que responde. Los comandos de referencia están en `comandos.md` cuando exista (lo crea **ENT-001**); esta skill solo fija el orden y las comprobaciones.

## Antes de arrancar

1. Comprueba que existe `YaVoy_FRONT/node_modules`. Si falta, ejecuta `npm install` en `YaVoy_FRONT/`.
2. Comprueba si el puerto 8081 está libre. Si ya hay un Metro escuchando, no lances otro y avisa.
3. El development build (`expo-dev-client`) debe estar instalado en el móvil. Si no lo está, díselo al usuario: se genera con `npx expo run:android --device` (necesita Android SDK y el móvil por USB; requisitos y comandos en `YaVoy_FRONT/comandos.md`) o con un build de EAS, que requiere su autorización expresa según la constitución.

## Arrancar

En segundo plano, desde la raíz del repositorio:

```powershell
cd YaVoy_FRONT; npx expo start --dev-client --port 8081
```

No pongas `CI=1`: desactiva la recarga de Metro.

Solo para recorridos visuales rápidos (sin persistencia ni notificaciones fiables):

```powershell
cd YaVoy_FRONT; npx expo start --web --port 8081
```

## Comprobar

- `http://localhost:8081/status` devuelve `packager-status:running`.
- El log de Metro no muestra errores de empaquetado.
- Indica al usuario que abra la app de desarrollo en el móvil (misma red Wi‑Fi o `adb reverse tcp:8081 tcp:8081` por USB) y elija el servidor.

Informa de lo observado, no del resultado esperado.

## Abrir en el navegador (solo web)

Si se arrancó con `--web`, abre `http://localhost:8081` en el navegador compartido (el integrado del panel de Claude Code con `preview_start` y `url`, o el de la herramienta que se use). No abras el navegador del sistema.

## Parar

Detén la tarea en segundo plano o pulsa `Ctrl+C` en su terminal.
