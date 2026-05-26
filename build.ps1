# Script de Build para MySQL Desktop Manager
Write-Host "=== MySQL Desktop Manager - Build Script ===" -ForegroundColor Cyan
Write-Host ""

# Paso 1: Limpiar builds anteriores
Write-Host "1. Limpiando builds anteriores..." -ForegroundColor Yellow
if (Test-Path "build") {
    Remove-Item -Recurse -Force "build"
    Write-Host "   ✓ Carpeta build eliminada" -ForegroundColor Green
}
if (Test-Path "dist") {
    Remove-Item -Recurse -Force "dist"
    Write-Host "   ✓ Carpeta dist eliminada" -ForegroundColor Green
}
Write-Host ""

# Paso 2: Build de React
Write-Host "2. Compilando aplicación React..." -ForegroundColor Yellow
$env:DISABLE_ESLINT_PLUGIN = "true"
npm run react-start -- --build
if ($LASTEXITCODE -ne 0) {
    Write-Host "   ✗ Error al compilar React" -ForegroundColor Red
    exit 1
}
Write-Host "   ✓ React compilado exitosamente" -ForegroundColor Green
Write-Host ""

# Paso 3: Verificar archivos necesarios
Write-Host "3. Verificando archivos..." -ForegroundColor Yellow
$requiredFiles = @(
    "build\index.html",
    "electron\main.js",
    "electron\preload.js",
    "electron\appdb.js",
    "package.json"
)

$allFilesExist = $true
foreach ($file in $requiredFiles) {
    if (Test-Path $file) {
        Write-Host "   ✓ $file" -ForegroundColor Green
    } else {
        Write-Host "   ✗ $file NO ENCONTRADO" -ForegroundColor Red
        $allFilesExist = $false
    }
}

if (-not $allFilesExist) {
    Write-Host ""
    Write-Host "Faltan archivos necesarios. Abortando build." -ForegroundColor Red
    exit 1
}
Write-Host ""

# Paso 4: Build de Electron
Write-Host "4. Empaquetando con Electron Builder..." -ForegroundColor Yellow
npm run build:electron
if ($LASTEXITCODE -ne 0) {
    Write-Host "   ✗ Error al empaquetar con Electron" -ForegroundColor Red
    exit 1
}
Write-Host "   ✓ Aplicación empaquetada exitosamente" -ForegroundColor Green
Write-Host ""

# Paso 5: Verificar output
Write-Host "5. Verificando output..." -ForegroundColor Yellow
if (Test-Path "dist\win-unpacked") {
    Write-Host "   ✓ Build desempaquetado creado" -ForegroundColor Green
}
if (Test-Path "dist\*.exe") {
    $installer = Get-ChildItem "dist\*.exe" | Select-Object -First 1
    Write-Host "   ✓ Instalador creado: $($installer.Name)" -ForegroundColor Green
    Write-Host "   📦 Tamaño: $([math]::Round($installer.Length / 1MB, 2)) MB" -ForegroundColor Cyan
}
Write-Host ""

# Resumen
Write-Host "=== BUILD COMPLETADO ===" -ForegroundColor Green
Write-Host ""
Write-Host "Archivos generados en:" -ForegroundColor Cyan
Write-Host "  • dist\win-unpacked\MySQL Desktop Manager.exe (versión portable)" -ForegroundColor White
Write-Host "  • dist\MySQL Desktop Manager Setup *.exe (instalador)" -ForegroundColor White
Write-Host ""
Write-Host "Para probar la aplicación:" -ForegroundColor Yellow
Write-Host "  cd dist\win-unpacked" -ForegroundColor White
Write-Host "  .\`"MySQL Desktop Manager.exe`"" -ForegroundColor White
Write-Host ""
