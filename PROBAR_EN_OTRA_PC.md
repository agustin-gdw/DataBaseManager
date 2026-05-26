# 🔍 Probar App en Otra PC - Pantalla Negra

## Problema

La app se instala pero queda con pantalla negra al abrirla.

## Solución

He actualizado el código para:
1. ✅ Mejor manejo de rutas en producción
2. ✅ Logging de errores
3. ✅ Múltiples intentos de carga
4. ✅ Script de debug incluido

## Pasos para Probar

### 1. Hacer un Nuevo Build

En tu PC de desarrollo (donde está el código):

```powershell
# Abrir PowerShell como Administrador
cd C:\Users\omar\Desktop\BaseDatos

# Limpiar
Remove-Item -Recurse -Force dist, build -ErrorAction SilentlyContinue

# Build nuevo
npm run build
```

### 2. Copiar a la Otra PC

Copia **toda la carpeta** `dist\win-unpacked` a la otra PC.

O usa el instalador `dist\MySQL Desktop Manager Setup.exe`

### 3. Ejecutar con Logs

En la otra PC, abre PowerShell y ejecuta:

```powershell
cd "ruta\donde\copiaste\win-unpacked"
.\MySQL` Desktop` Manager.exe
```

Esto mostrará los logs en la consola.

### 4. Ver los Logs

Busca en los logs:

```
=== DEBUG INFO ===
App path: ...
Is packaged: true
__dirname: ...

=== CHECKING PATHS ===
✓ o ✗ para cada ruta

=== FILES IN __dirname ===
Lista de archivos
```

**Copia esos logs y envíamelos** para diagnosticar el problema.

## Verificación Rápida

### Opción A: Ejecutar desde CMD

```cmd
cd "C:\Program Files\MySQL Desktop Manager"
"MySQL Desktop Manager.exe"
```

### Opción B: Ver Logs en Archivo

Los logs también se guardan en:
```
%APPDATA%\mysql-desktop-manager\logs\
```

## Causas Comunes

### 1. Falta el archivo index.html

**Síntoma:** Pantalla negra, sin errores  
**Solución:** Verificar que `build/index.html` esté en el paquete

### 2. Rutas incorrectas

**Síntoma:** Error "Cannot find module"  
**Solución:** Ya corregido en el código actualizado

### 3. Falta Node.js en la otra PC

**Síntoma:** La app no abre  
**Solución:** Electron incluye Node.js, no debería ser necesario

### 4. Antivirus bloqueando

**Síntoma:** La app se cierra inmediatamente  
**Solución:** Agregar excepción en el antivirus

## Estructura Correcta del Build

Después del build, verifica que exista:

```
dist\win-unpacked\
├── MySQL Desktop Manager.exe  ← Ejecutable principal
├── resources\
│   └── app.asar  ← Contiene todo el código
│       ├── build\
│       │   └── index.html  ← DEBE ESTAR AQUÍ
│       ├── electron\
│       │   ├── main.js
│       │   ├── preload.js
│       │   └── appdb.js
│       └── package.json
├── locales\
├── chrome_100_percent.pak
└── ... (otros archivos de Electron)
```

## Verificar el Contenido del .asar

Para ver qué hay dentro del app.asar:

```powershell
# Instalar asar
npm install -g asar

# Extraer contenido
asar extract "dist\win-unpacked\resources\app.asar" "temp-extract"

# Ver estructura
tree temp-extract /F
```

Debe contener:
- ✅ `build/index.html`
- ✅ `build/static/js/main.*.js`
- ✅ `build/static/css/main.*.css`
- ✅ `electron/main.js`
- ✅ `electron/preload.js`
- ✅ `electron/appdb.js`

## Si Aún No Funciona

### Opción 1: Build sin asar

Actualiza `electron-builder.json`:

```json
{
  "asar": false,
  ...
}
```

Luego haz build de nuevo.

### Opción 2: Modo Debug

Agrega al inicio de `electron/main.js`:

```javascript
// Habilitar DevTools en producción
mainWindow.webContents.openDevTools();
```

Esto abrirá las DevTools automáticamente para ver errores.

## Probar Localmente Primero

Antes de copiar a otra PC, prueba localmente:

```powershell
cd dist\win-unpacked
.\MySQL` Desktop` Manager.exe
```

Si funciona aquí pero no en la otra PC, el problema es de la otra PC (antivirus, permisos, etc.)

## Información Necesaria

Si sigue sin funcionar, necesito:

1. **Logs de la consola** (cuando ejecutas desde PowerShell)
2. **Versión de Windows** de la otra PC
3. **¿Tiene antivirus?** ¿Cuál?
4. **¿Aparece algún error?** Captura de pantalla
5. **Contenido del app.asar** (usa el comando asar extract)

## Build Alternativo (Sin Instalador)

Si el instalador da problemas, usa la versión portable:

```powershell
npm run build:portable
```

Luego copia toda la carpeta `dist\win-unpacked` a la otra PC.

## Siguiente Paso

1. Haz el nuevo build con los cambios
2. Prueba localmente primero
3. Si funciona, copia a la otra PC
4. Ejecuta desde PowerShell y envíame los logs
