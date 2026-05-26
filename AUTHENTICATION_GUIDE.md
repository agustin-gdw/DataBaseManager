# Guía del Sistema de Autenticación

## Cambios Implementados

Se ha actualizado el sistema de autenticación de la aplicación MySQL Desktop Manager con las siguientes mejoras:

### 1. **Registro Obligatorio con Contraseña**
- Ahora es **obligatorio** crear una contraseña al registrarse
- La contraseña debe tener al menos 6 caracteres
- El correo electrónico es obligatorio y único en el sistema
- Las contraseñas se almacenan de forma segura usando bcrypt

### 2. **Pantalla de Login/Registro Unificada**
- Una sola pantalla con dos modos: **Iniciar sesión** y **Registrarse**
- Cambio fácil entre modos con pestañas
- Interfaz moderna y amigable

### 3. **Sistema de Invitaciones por Email**
- Ahora puedes invitar usuarios usando su **correo electrónico** (Gmail u otro)
- El sistema verifica que el usuario exista antes de enviar la invitación
- Los usuarios invitados reciben acceso a las conexiones compartidas

## Cómo Usar

### Registro de Nuevo Usuario

1. Abre la aplicación
2. Selecciona la pestaña **"Registrarse"**
3. Completa los campos:
   - **Nombre completo**: Tu nombre (ej: Juan García)
   - **Correo electrónico**: Tu email (ej: juan@gmail.com)
   - **Contraseña**: Mínimo 6 caracteres
   - **Color de avatar**: Elige tu color favorito
4. Haz clic en **"Crear cuenta"**

### Iniciar Sesión

1. Abre la aplicación
2. En la pestaña **"Iniciar sesión"**
3. Ingresa:
   - Tu correo electrónico
   - Tu contraseña
4. Haz clic en **"Iniciar sesión"**

### Invitar Usuarios a una Conexión

1. Inicia sesión en la aplicación
2. En la pantalla principal, busca la conexión que deseas compartir
3. Haz clic en el botón de compartir (icono de usuarios)
4. Ingresa el **correo electrónico** del usuario que deseas invitar
5. Haz clic en **"Invitar"**

**Nota**: El usuario debe estar registrado en la aplicación para poder recibir la invitación.

### Aceptar Invitaciones

1. Inicia sesión con tu cuenta
2. Si tienes invitaciones pendientes, verás una notificación
3. Revisa las invitaciones y acepta o rechaza según prefieras
4. Las conexiones aceptadas aparecerán en tu lista de conexiones compartidas

## Seguridad

- Las contraseñas se almacenan usando **bcrypt** con salt rounds de 10
- Las credenciales de las conexiones MySQL/PostgreSQL se cifran con **AES-256-GCM**
- Los correos electrónicos son únicos en el sistema
- No se pueden crear usuarios sin contraseña

## Migración de Datos

Si ya tenías usuarios creados:
- Los usuarios sin email recibirán un email temporal: `temp_[id]@migration.local`
- Deberás actualizar estos usuarios con un email real
- Los usuarios sin contraseña no podrán iniciar sesión hasta que configuren una

## Estructura de Base de Datos

### Tabla `mgr_users`
```sql
- id: SERIAL PRIMARY KEY
- email: TEXT UNIQUE NOT NULL
- display_name: TEXT NOT NULL
- avatar_color: TEXT NOT NULL DEFAULT 'blue'
- pin_hash: TEXT (almacena el hash de la contraseña)
- created_at: TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

### Tabla `mgr_invitations`
```sql
- id: SERIAL PRIMARY KEY
- from_user_id: INTEGER (quien envía la invitación)
- to_user_id: INTEGER (quien recibe la invitación)
- connection_id: INTEGER (conexión compartida)
- status: TEXT ('pending', 'accepted', 'declined', 'revoked')
- created_at: TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

## APIs Actualizadas

### Frontend (electronAPI)
- `appVerifyPassword(email, password)` - Reemplaza a `appVerifyPin`
- `appCreateUser({ displayName, email, avatarColor, password })` - Ahora requiere password
- `appSendInvitation(fromUserId, toEmail, connectionId)` - Usa email en lugar de username

### Backend (appdb.js)
- `verifyPassword(email, password)` - Nueva función para autenticación
- `createUser({ displayName, email, avatarColor, password })` - Password obligatorio
- `sendInvitation(fromUserId, toEmail, connectionId)` - Busca por email

## Solución de Problemas

### "Este correo electrónico ya está registrado"
- El email debe ser único. Usa otro correo o recupera tu cuenta existente.

### "Usuario no encontrado" al enviar invitación
- El usuario debe estar registrado primero en la aplicación.
- Verifica que el email esté escrito correctamente.

### "La contraseña debe tener al menos 6 caracteres"
- Usa una contraseña más larga y segura.

### No puedo iniciar sesión
- Verifica que tu email y contraseña sean correctos.
- Las contraseñas distinguen entre mayúsculas y minúsculas.

## Próximas Mejoras Sugeridas

1. **Recuperación de contraseña** por email
2. **Verificación de email** al registrarse
3. **Autenticación de dos factores (2FA)**
4. **Notificaciones por email** cuando recibes una invitación
5. **Cambio de contraseña** desde la configuración del perfil
