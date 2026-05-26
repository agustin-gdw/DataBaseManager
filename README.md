# MySQL Desktop Manager

App de escritorio para gestionar y consultar bases de datos MySQL, construida con Electron + React.

## Requisitos

- **Node.js** 18+ → https://nodejs.org
- **MySQL** o **MariaDB** corriendo localmente o en red

## Instalación y ejecución

```bash
# Instalar dependencias
npm install

# Ejecutar en modo desarrollo
npm run dev
```

## Características

- **Múltiples conexiones** simultáneas con soporte de perfiles guardados
- **Explorador de bases de datos** en árbol (bases → tablas/vistas)
- **Editor SQL** con resaltado de sintaxis (CodeMirror 6)
- **Ejecución con Ctrl+Enter**
- **Visor de datos** con paginación, filtro y ordenamiento
- **Inspector de columnas** con tipos, claves y extras
- **Inspector de índices** (PRIMARY, UNIQUE, INDEX)
- **Exportar a CSV** y **copiar como TSV**
- **Panel de información** de tabla
- **Interfaz oscura** estilo VS Code / JetBrains DataGrip

## Build para producción

```bash
npm run build
```
