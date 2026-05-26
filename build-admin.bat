@echo off
echo ========================================
echo MySQL Desktop Manager - Build Script
echo ========================================
echo.

echo Limpiando builds anteriores...
if exist dist rmdir /s /q dist
if exist build rmdir /s /q build
echo.

echo Compilando React...
call npm run react-start -- --build
if errorlevel 1 (
    echo ERROR: Fallo al compilar React
    pause
    exit /b 1
)
echo.

echo Empaquetando con Electron...
call npx electron-builder --config electron-builder.json --dir
if errorlevel 1 (
    echo ERROR: Fallo al empaquetar
    pause
    exit /b 1
)
echo.

echo ========================================
echo BUILD COMPLETADO
echo ========================================
echo.
echo El ejecutable esta en: dist\win-unpacked\MySQL Desktop Manager.exe
echo.
pause
