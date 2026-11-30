# Gestión Ambiental y Forestal - Presentation

SPA Angular para escritorio, móvil y Android con Capacitor.

## Desarrollo

Desde `ProyectoFinal/Presentation`:

```powershell
pnpm install
pnpm start
```

La API de desarrollo se configura en `http://localhost:9091/api`. En Compose, Nginx publica la SPA en `http://localhost:4201` y reenvía `/api` a Business.

## Build

```powershell
pnpm build
pnpm run build:android
```

El perfil técnico puede registrar visitas con GPS y evidencia; cuando no hay red, los metadatos y fotografías se conservan en IndexedDB y se reintentan con el mismo UUID.
