# Guía de Build - MySQL Desktop Manager

## 🚀 Compilar la Aplicación

### Opción 1: Build Automático (Recomendado)

```bash
npm run build
```

Esto ejecutará:
1. Compilación de React (optimizada para producción)
2. Empaquetado con Electron Builder
3. Generación del instalador Windows

### Opción 2: Build con Script PowerShell

```powershell
.\build.ps1
```

Este script incluye:
- Limpieza de builds anteriores
- Verificación de archivos
- Compilación paso a paso
- Validación del output

### Opción 3: Build Manual (Paso a Paso)

```bash
# 1. Compilar React
cross-env DISABLE_ESLINT_PLUGIN=true react-scripts build

# 2. Empaquetar con Electron
electron-builder --config electron-builder.json
```

## 📦 Archivos Generados

Después del build, encontrarás:

```
dist/
├── win-unpacked/
│   └── MySQL Desktop Manager.exe    ← Versión portable
├── MySQL Desktop Manager Setup 1.0.0.exe    ← Instalador
└── builder-effective-config.yaml    ← Configuración usada
```

## 🔧 Configuración del Build

### electron-builder.json

Configuración principal de Electron Builder:

```json
{
  "appId": "com.mysql.desktop.manager",
  "productName": "MySQL Desktop Manager",
  "files": [
    "build/**/*",           // React build
    "electron/**/*",        // Archivos Electron
    "node_modules/**/*",    // Dependencias
    "package.json"
  ],
  "extraMetadata": {
    "main": "electron/main.js"  // Punto de entrada
  }
}
```

### Archivos Incluidos en el Build

**React (build/):**
- `index.html` - HTML principal
- `static/js/` - JavaScript compilado
- `static/css/` - CSS compilado
- `manifest.json` - Manifest de la app

**Electron (electron/):**
- `main.js` - Proceso principal de Electron
- `preload.js` - Script de preload
- `appdb.js` - Gestión de base de datos interna

**Dependencias:**
- `mysql2` - Cliente MySQL
- `pg` - Cliente PostgreSQL
- `bcryptjs` - Hash de contraseñas
- `lucide-react` - Iconos
- Otras dependencias de React

## 🐛 Solución de Problemas

### Error: "electron.js not found"

**Causa:** Electron Builder busca el archivo en la ubicación incorrecta.

**Solución:** Usa el archivo `electron-builder.json` que especifica:
```json
"extraMetadata": {
  "main": "electron/main.js"
}
```

### Error: "Application entry file does not exist"

**Causa:** La configuración de `main` en package.json no coincide con la estructura.

**Solución:** Verifica que `package.json` tenga:
```json
"main": "electron/main.js"
```

### Error: Build de React falla

**Causa:** ESLint encuentra errores.

**Solución:** El script ya incluye `DISABLE_ESLINT_PLUGIN=true`

### Error: "Cannot find module"

**Causa:** Faltan dependencias.

**Solución:**
```bash
npm install
```

### Build muy lento

**Causa:** Electron Builder descarga Electron la primera vez.

**Solución:** Es normal. Las siguientes builds serán más rápidas.

## 📊 Tamaños Aproximados

- **Build de React:** ~220 KB (gzipped)
- **Aplicación portable:** ~150-200 MB
- **Instalador:** ~150-200 MB

## 🎯 Optimizaciones

### Reducir Tamaño del Build

1. **Excluir archivos innecesarios:**
```json
"files": [
  "!**/*.map",
  "!**/node_modules/*/{CHANGELOG.md,README.md,README,readme.md,readme}",
  "!**/node_modules/.bin"
]
```

2. **Comprimir con asar:**
```json
"asar": true
```

3. **Excluir devDependencies:**
Electron Builder ya excluye automáticamente las devDependencies.

### Acelerar el Build

1. **Cache de Electron:**
Electron Builder cachea la descarga de Electron en:
- Windows: `%LOCALAPPDATA%\electron\Cache`

2. **Build incremental:**
No elimines la carpeta `dist` entre builds si solo cambias código.

## 🔐 Firma de Código (Code Signing)

Para producción, deberías firmar la aplicación:

### Windows:

```json
"win": {
  "certificateFile": "path/to/cert.pfx",
  "certificatePassword": "password"
}
```

### macOS:

```json
"mac": {
  "identity": "Developer ID Application: Your Name (TEAM_ID)"
}
```

## 📝 Checklist Pre-Build

Antes de hacer un build de producción:

- [ ] Actualizar versión en `package.json`
- [ ] Probar en modo desarrollo (`npm run dev`)
- [ ] Verificar que todas las dependencias estén instaladas
- [ ] Revisar que no haya console.logs innecesarios
- [ ] Probar conexiones a bases de datos
- [ ] Verificar autenticación de usuarios
- [ ] Probar SSL/TLS
- [ ] Actualizar CHANGELOG.md

## 🚢 Distribución

### Instalador Windows (NSIS)

El instalador generado incluye:
- Instalación en Program Files
- Acceso directo en escritorio
- Acceso directo en menú inicio
- Desinstalador automático

### Versión Portable

La carpeta `win-unpacked` contiene una versión portable que:
- No requiere instalación
- Puede ejecutarse desde USB
- Guarda datos en `%APPDATA%`

## 📦 Publicación

### GitHub Releases

```bash
# Tag de versión
git tag v1.0.0
git push origin v1.0.0

# Subir instalador a GitHub Releases
```

### Auto-actualización

Para implementar auto-actualización, agrega:

```json
"publish": {
  "provider": "github",
  "owner": "tu-usuario",
  "repo": "mysql-desktop-manager"
}
```

## 🔄 Actualizar Versión

```bash
# Actualizar versión
npm version patch  # 1.0.0 -> 1.0.1
npm version minor  # 1.0.0 -> 1.1.0
npm version major  # 1.0.0 -> 2.0.0

# Build con nueva versión
npm run build
```

## 📚 Recursos

- [Electron Builder Docs](https://www.electron.build/)
- [React Scripts](https://create-react-app.dev/docs/production-build/)
- [NSIS Installer](https://nsis.sourceforge.io/)

## 🆘 Soporte

Si tienes problemas con el build:

1. Limpia todo y reinstala:
```bash
rm -rf node_modules build dist
npm install
npm run build
```

2. Verifica versiones:
```bash
node --version  # Debe ser 14+
npm --version   # Debe ser 6+
```

3. Revisa los logs en `dist/builder-debug.yml`
