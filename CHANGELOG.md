# Changelog - MySQL Desktop Manager

## Versión 2.0.0 - Sistema de Autenticación y SSL

### 🔐 Sistema de Autenticación Completo

#### Nuevas Características
- **Registro obligatorio con contraseña**: Ya no es opcional, todos los usuarios deben crear una contraseña al registrarse
- **Login con email y contraseña**: Sistema de autenticación basado en email en lugar de selección de usuario
- **Pantalla unificada de Login/Registro**: Una sola interfaz con dos modos intercambiables
- **Validación de email único**: No se permiten emails duplicados en el sistema
- **Contraseñas seguras**: Almacenamiento con bcrypt (10 salt rounds)

#### Invitaciones por Email
- **Sistema de invitaciones mejorado**: Ahora se invita usando el correo electrónico del usuario
- **Validación de usuarios**: El sistema verifica que el usuario exista antes de enviar la invitación
- **Interfaz actualizada**: Campo de email en lugar de username para invitaciones

#### Cambios en la Base de Datos
- Campo `email` ahora es **obligatorio y único** en la tabla `mgr_users`
- Migración automática para usuarios existentes sin email
- Campo `pin_hash` renombrado conceptualmente a almacenar contraseñas (mantiene compatibilidad)

### 🔒 Soporte SSL/TLS para Conexiones

#### Nuevas Características
- **Configuración SSL opcional** para conexiones MySQL y PostgreSQL
- **Certificados CA personalizados**: Soporta Certificate Authority certificates
- **Certificados de cliente**: Autenticación mutua (mTLS)
- **Claves privadas de cliente**: Soporte completo para client keys
- **Almacenamiento cifrado**: Todos los certificados se cifran con AES-256-GCM

#### Interfaz de Usuario
- **Checkbox "Habilitar SSL/TLS"** en el modal de conexión
- **Campos de texto para certificados**: CA, Client Cert, Client Key
- **Soporte en edición**: Puedes agregar/modificar SSL en conexiones existentes
- **Indicador visual**: Los certificados se muestran en formato monospace

#### Cambios en la Base de Datos
- Nuevos campos en `mgr_connections`:
  - `ssl_ca`: Certificado CA (cifrado)
  - `ssl_cert`: Certificado de cliente (cifrado)
  - `ssl_key`: Clave privada de cliente (cifrada)
- Migración automática para agregar columnas SSL

#### Seguridad
- Certificados cifrados con AES-256-GCM antes de almacenarse
- Clave de cifrado almacenada localmente en la máquina del usuario
- Soporte para `rejectUnauthorized: false` en desarrollo

### 📝 Archivos Modificados

#### Backend (Electron)
- `electron/appdb.js`: 
  - Funciones de autenticación actualizadas
  - Soporte para certificados SSL cifrados
  - Migraciones de base de datos
- `electron/main.js`:
  - Configuración SSL en conexiones MySQL/PostgreSQL
  - Nuevo endpoint `app-verify-password`
- `electron/preload.js`:
  - API actualizada para autenticación por email
  - API de invitaciones actualizada

#### Frontend (React)
- `src/components/LoginScreen.js`: **Reescrito completamente**
  - Nueva interfaz de Login/Registro
  - Validación de formularios
  - Manejo de errores mejorado
- `src/components/ConnectionModal.js`:
  - Campos SSL agregados
  - Componente TextAreaField para certificados
  - Validación de configuración SSL
- `src/components/HomeScreen.js`:
  - Soporte SSL en EditCard
  - Invitaciones por email
  - Componente EFTextArea agregado
- `src/App.js`:
  - Conexiones con certificados SSL
  - Configuración SSL al conectar desde perfiles

### 📚 Documentación

#### Nuevos Archivos
- `AUTHENTICATION_GUIDE.md`: Guía completa del sistema de autenticación
- `SSL_CONFIGURATION_GUIDE.md`: Guía detallada de configuración SSL/TLS
- `CHANGELOG.md`: Este archivo

### 🔄 Migraciones Automáticas

Al iniciar la aplicación, se ejecutan automáticamente:

1. **Migración de email**:
   - Usuarios sin email reciben `temp_[id]@migration.local`
   - Campo email se hace obligatorio y único

2. **Migración de SSL**:
   - Se agregan columnas `ssl_ca`, `ssl_cert`, `ssl_key` a conexiones existentes

### ⚠️ Breaking Changes

1. **Autenticación obligatoria**: Los usuarios deben tener email y contraseña
2. **Usuarios sin email**: Necesitarán actualizar su perfil con un email válido
3. **API Changes**:
   - `appVerifyPin` → `appVerifyPassword`
   - `appCreateUser` ahora requiere `password` obligatorio
   - `appSendInvitation` usa `toEmail` en lugar de `toUsername`

### 🐛 Correcciones

- Validación de email mejorada
- Manejo de errores en autenticación
- Prevención de emails duplicados
- Validación de formato de certificados SSL

### 🚀 Mejoras de Rendimiento

- Certificados se cargan solo cuando se necesitan
- Conexiones SSL se reutilizan (connection pooling)
- Cifrado/descifrado optimizado con AES-256-GCM

### 📋 Requisitos

- Node.js 14+
- Electron 28+
- PostgreSQL 12+ (para base de datos interna)
- MySQL 5.7+ o PostgreSQL 10+ (para conexiones de usuario)

### 🔜 Próximas Características Sugeridas

1. Recuperación de contraseña por email
2. Verificación de email al registrarse
3. Autenticación de dos factores (2FA)
4. Notificaciones por email para invitaciones
5. Cambio de contraseña desde configuración
6. Importar certificados desde archivos
7. Validación de certificados SSL
8. Soporte para SSH tunneling
9. Gestión de múltiples certificados
10. Exportar/importar configuraciones

### 🛠️ Instalación y Actualización

```bash
# Instalar dependencias (si es necesario)
npm install

# Ejecutar en desarrollo
npm run dev

# Compilar para producción
npm run build
```

### 📞 Soporte

Para reportar problemas o sugerencias:
1. Revisa las guías de documentación
2. Verifica los logs de la aplicación
3. Consulta la sección de solución de problemas en las guías

---

**Fecha de lanzamiento**: Mayo 2026  
**Versión anterior**: 1.0.0  
**Compatibilidad**: Migración automática desde v1.0.0
