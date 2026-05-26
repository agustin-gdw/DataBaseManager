# Cómo lanzar una nueva versión

## Setup inicial (una sola vez)

1. Ir a GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Generar un token con permiso `repo`
3. Crear el archivo `.env` en la raíz del proyecto con:
   ```
   GH_TOKEN=tu_token_aqui
   ```
   ⚠️ Este archivo ya está en .gitignore — nunca se sube al repo.

## Lanzar una versión nueva

```bash
# 1. Editar version en package.json (ej: "version": "1.0.1")

# 2. Ejecutar:
npm run release
```

Esto automáticamente:
- Buildea React
- Genera el instalador .exe
- Crea un GitHub Release con el tag v1.0.1
- Sube el instalador y el latest.yml
- Los usuarios instalados reciben la actualización automáticamente

## Versionado recomendado

- v1.0.0 → v1.0.1 : bugfix
- v1.0.0 → v1.1.0 : nueva funcionalidad
- v1.0.0 → v2.0.0 : cambio grande / breaking
