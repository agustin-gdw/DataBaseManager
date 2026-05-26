# 📖 Manual de Usuario - MySQL Desktop Manager

## Índice

1. [Introducción](#introducción)
2. [Instalación](#instalación)
3. [Primer Uso](#primer-uso)
4. [Gestión de Usuarios](#gestión-de-usuarios)
5. [Conexiones a Bases de Datos](#conexiones-a-bases-de-datos)
6. [Exploración de Datos](#exploración-de-datos)
7. [Consultas SQL](#consultas-sql)
8. [Compartir Conexiones](#compartir-conexiones)
9. [Configuración SSL](#configuración-ssl)
10. [Atajos de Teclado](#atajos-de-teclado)

---

## Introducción

**MySQL Desktop Manager** es una aplicación de escritorio para gestionar y consultar bases de datos MySQL y PostgreSQL de forma visual e intuitiva.

### Características Principales

✅ **Multi-usuario** - Cada usuario tiene sus propias conexiones  
✅ **MySQL y PostgreSQL** - Soporte para ambos motores  
✅ **SSL/TLS** - Conexiones seguras con certificados  
✅ **Compartir conexiones** - Invita a otros usuarios por email  
✅ **Editor SQL** - Con resaltado de sintaxis  
✅ **Explorador visual** - Navega tablas, columnas e índices  
✅ **Búsqueda global** - Busca en todas las tablas  
✅ **Diagramas ERD** - Visualiza relaciones entre tablas  
✅ **Historial** - Guarda tus consultas ejecutadas  

---

## Instalación

### Windows

1. Descarga `MySQL Desktop Manager Setup.exe`
2. Ejecuta el instalador
3. Sigue el asistente de instalación
4. La aplicación se instalará en `C:\Program Files\MySQL Desktop Manager`
5. Se creará un acceso directo en el escritorio

### Versión Portable

1. Descarga la carpeta `win-unpacked`
2. Extrae en cualquier ubicación
3. Ejecuta `MySQL Desktop Manager.exe`
4. No requiere instalación

### Requisitos del Sistema

- **Sistema Operativo:** Windows 10/11 (64-bit)
- **RAM:** 4 GB mínimo, 8 GB recomendado
- **Espacio en disco:** 500 MB
- **Conexión a Internet:** Requerida para conectar a bases de datos remotas

---

## Primer Uso

### 1. Pantalla de Bienvenida

Al abrir la aplicación por primera vez, verás la pantalla de login/registro.

### 2. Crear tu Cuenta

1. Haz clic en la pestaña **"Registrarse"**
2. Completa los campos:
   - **Nombre completo:** Tu nombre (ej: Juan García)
   - **Correo electrónico:** Tu email (ej: juan@gmail.com)
   - **Contraseña:** Mínimo 6 caracteres
   - **Color de avatar:** Elige tu color favorito
3. Haz clic en **"Crear cuenta"**

### 3. Iniciar Sesión

Si ya tienes cuenta:

1. Pestaña **"Iniciar sesión"**
2. Ingresa tu email y contraseña
3. Haz clic en **"Iniciar sesión"**

---

## Gestión de Usuarios

### Tu Perfil

Tu perfil incluye:
- **Nombre completo**
- **Correo electrónico** (único en el sistema)
- **Avatar con iniciales** (color personalizable)
- **Contraseña** (almacenada de forma segura con bcrypt)

### Seguridad

- Las contraseñas se cifran con **bcrypt** (10 salt rounds)
- Las credenciales de bases de datos se cifran con **AES-256-GCM**
- La clave de cifrado se almacena localmente en tu máquina

### Cambiar Contraseña

*Próximamente en una actualización futura*

---

## Conexiones a Bases de Datos

### Crear una Nueva Conexión

#### Opción 1: Desde el Botón "+"

1. Haz clic en el botón **"+"** en la barra superior
2. Selecciona el tipo de base de datos:
   - **MySQL**
   - **PostgreSQL**
3. Completa los datos:
   - **Host:** Dirección del servidor (ej: localhost, mysql.ejemplo.com)
   - **Puerto:** 3306 (MySQL) o 5432 (PostgreSQL)
   - **Usuario:** Tu usuario de base de datos
   - **Contraseña:** Tu contraseña
   - **Base de datos:** (Opcional) Nombre de la base de datos
   - **Nombre del perfil:** Nombre para identificar esta conexión
   - **Color:** Color de la tarjeta de conexión

4. (Opcional) Configura SSL si es necesario
5. Haz clic en **"Guardar perfil"** para guardar
6. Haz clic en **"Conectar"** para conectar

#### Opción 2: Desde la Pantalla Principal

1. En la pantalla principal, haz clic en **"Nueva conexión"**
2. Sigue los mismos pasos de arriba

### Tipos de Conexión

#### MySQL

```
Tipo: MySQL
Host: localhost
Puerto: 3306
Usuario: root
Contraseña: ••••••••
Base de datos: mi_base_datos
```

#### PostgreSQL

```
Tipo: PostgreSQL
Host: localhost
Puerto: 5432
Usuario: postgres
Contraseña: ••••••••
Base de datos: postgres
```

#### MySQL en la Nube (Aiven, AWS RDS, etc.)

```
Tipo: MySQL
Host: mysql-xxxxx.aivencloud.com
Puerto: 3306
Usuario: avnadmin
Contraseña: ••••••••
☑ Habilitar SSL/TLS
CA Certificate: [pegar certificado]
```

### Gestionar Conexiones

#### Editar una Conexión

1. Haz clic en el icono de **lápiz** (editar) en la tarjeta de conexión
2. Modifica los campos necesarios
3. Haz clic en **"Guardar"**

#### Eliminar una Conexión

1. Haz clic en el icono de **papelera** (eliminar)
2. Confirma la eliminación

#### Conectar

1. Haz clic en el botón **"Conectar"** en la tarjeta
2. Espera a que se establezca la conexión
3. La aplicación cambiará a la vista de exploración

### Conexiones Guardadas

Todas tus conexiones se guardan en la base de datos interna y están disponibles cada vez que inicias sesión.

---

## Exploración de Datos

### Barra Lateral (Sidebar)

La barra lateral muestra:

#### 1. Bases de Datos
- Lista de todas las bases de datos disponibles
- Haz clic para expandir y ver las tablas

#### 2. Tablas
- Lista de tablas en la base de datos seleccionada
- Icono diferente para vistas (VIEW)
- Haz clic para ver los datos

#### 3. Información de la Tabla
Al seleccionar una tabla, verás:
- **Columnas:** Nombre, tipo, nullable, default, key
- **Índices:** Índices definidos en la tabla
- **Datos:** Vista previa de los datos

### Pestaña "Tabla"

Muestra los datos de la tabla seleccionada:

- **Paginación:** 200 registros por página
- **Navegación:** Botones anterior/siguiente
- **Total de registros:** Se muestra en la parte superior
- **Scroll horizontal:** Para tablas con muchas columnas

### Pestaña "Consulta"

Editor SQL con:

- **Resaltado de sintaxis** SQL
- **Autocompletado** básico
- **Ejecutar:** Ctrl+Enter o botón "Ejecutar"
- **Limpiar:** Botón para limpiar el editor
- **Resultados:** Se muestran debajo del editor

#### Ejemplo de Consulta

```sql
SELECT * FROM usuarios WHERE edad > 18;
```

### Pestaña "Búsqueda Global"

Busca un término en todas las tablas:

1. Ingresa el término a buscar
2. Haz clic en **"Buscar"**
3. Verás resultados agrupados por tabla
4. Muestra hasta 5 resultados por tabla

**Ejemplo:** Buscar "juan" encontrará:
- Usuarios con nombre "Juan"
- Emails que contengan "juan"
- Cualquier campo de texto con "juan"

### Pestaña "ERD" (Diagrama)

Visualiza las relaciones entre tablas:

- **Tablas:** Representadas como cajas
- **Columnas:** Listadas dentro de cada tabla
- **Relaciones:** Líneas que conectan tablas (foreign keys)
- **Zoom:** Usa la rueda del mouse
- **Mover:** Arrastra las tablas

---

## Consultas SQL

### Editor SQL

El editor incluye:

- **Resaltado de sintaxis** para SQL
- **Números de línea**
- **Tema oscuro** (One Dark)
- **Autocompletado** básico

### Ejecutar Consultas

**Método 1:** Botón "Ejecutar"
1. Escribe tu consulta
2. Haz clic en **"Ejecutar"**

**Método 2:** Atajo de teclado
1. Escribe tu consulta
2. Presiona **Ctrl+Enter**

### Tipos de Consultas

#### SELECT (Consultas de Lectura)

```sql
SELECT * FROM usuarios;
SELECT nombre, email FROM usuarios WHERE activo = 1;
SELECT COUNT(*) FROM pedidos;
```

**Resultado:** Tabla con los datos

#### INSERT (Insertar Datos)

```sql
INSERT INTO usuarios (nombre, email) VALUES ('Juan', 'juan@ejemplo.com');
```

**Resultado:** Filas afectadas, ID insertado

#### UPDATE (Actualizar Datos)

```sql
UPDATE usuarios SET activo = 1 WHERE id = 5;
```

**Resultado:** Filas afectadas

#### DELETE (Eliminar Datos)

```sql
DELETE FROM usuarios WHERE id = 5;
```

**Resultado:** Filas afectadas

### Resultados

Los resultados muestran:

- **Columnas:** Nombres de las columnas
- **Filas:** Datos devueltos
- **Tiempo de ejecución:** En milisegundos
- **Total de filas:** Cantidad de registros

### Historial de Consultas

Todas tus consultas se guardan automáticamente:

1. Haz clic en el icono de **historial** (reloj)
2. Verás tus últimas 100 consultas
3. Información mostrada:
   - SQL ejecutado
   - Base de datos
   - Éxito/Error
   - Tiempo de ejecución
   - Fecha y hora

#### Gestionar Historial

- **Reutilizar:** Haz clic en una consulta para copiarla al editor
- **Eliminar:** Haz clic en el icono de papelera
- **Limpiar todo:** Botón "Limpiar historial"

---

## Compartir Conexiones

### Invitar Usuarios

Puedes compartir tus conexiones con otros usuarios:

1. Haz clic en el icono de **compartir** (usuarios) en la tarjeta de conexión
2. Ingresa el **correo electrónico** del usuario
3. Haz clic en **"Invitar"**

**Requisitos:**
- El usuario debe estar registrado en la aplicación
- Debes ser el propietario de la conexión

### Aceptar Invitaciones

Si recibes una invitación:

1. Verás una notificación en la pantalla principal
2. Haz clic en el icono de **campana** (notificaciones)
3. Revisa las invitaciones pendientes
4. Haz clic en **"Aceptar"** o **"Rechazar"**

### Conexiones Compartidas

Las conexiones compartidas contigo aparecen en una sección separada:

- **Icono de compartido:** Indica que no eres el propietario
- **Nombre del propietario:** Se muestra en la tarjeta
- **Solo lectura:** No puedes editar o eliminar

### Revocar Acceso

Si compartiste una conexión y quieres revocar el acceso:

1. Haz clic en el icono de **compartir**
2. Verás la lista de usuarios con acceso
3. Haz clic en **"Revocar"** junto al usuario

---

## Configuración SSL

### ¿Cuándo Usar SSL?

Usa SSL cuando:
- Te conectas a un servidor remoto
- El servidor requiere conexiones seguras
- Usas servicios cloud (AWS RDS, Aiven, Google Cloud SQL, etc.)
- Quieres cifrar la comunicación

### Configurar SSL

1. Al crear/editar una conexión
2. Marca **"Habilitar SSL/TLS"**
3. (Opcional) Pega tus certificados:
   - **CA Certificate:** Certificado de la autoridad certificadora
   - **Client Certificate:** Certificado del cliente
   - **Client Key:** Clave privada del cliente

### Obtener Certificados

#### Aiven
1. Ve a tu servicio en Aiven Console
2. Pestaña "Overview"
3. Descarga "CA Certificate"

#### AWS RDS
1. Descarga desde: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.SSL.html
2. Usa `rds-ca-bundle.pem`

#### Google Cloud SQL
1. Ve a tu instancia
2. Conexiones → SSL
3. Descarga los certificados

### Formato de Certificados

Los certificados deben estar en formato PEM:

```
-----BEGIN CERTIFICATE-----
MIIEUDCCArigAwIBAgIUEgXjRi9Ee1fhxZbTT5FtDxZ3160wDQYJKoZIhvcNAQEM
...
-----END CERTIFICATE-----
```

### Seguridad

- Los certificados se almacenan **cifrados** con AES-256-GCM
- Solo tu aplicación local puede descifrarlos
- La clave de cifrado está en tu máquina

---

## Atajos de Teclado

### Globales

| Atajo | Acción |
|-------|--------|
| `Ctrl+N` | Nueva conexión |
| `Ctrl+W` | Cerrar conexión actual |
| `Ctrl+Q` | Salir de la aplicación |

### Editor SQL

| Atajo | Acción |
|-------|--------|
| `Ctrl+Enter` | Ejecutar consulta |
| `Ctrl+L` | Limpiar editor |
| `Ctrl+/` | Comentar/descomentar línea |
| `Ctrl+Z` | Deshacer |
| `Ctrl+Y` | Rehacer |

### Navegación

| Atajo | Acción |
|-------|--------|
| `Ctrl+1` | Pestaña Tabla |
| `Ctrl+2` | Pestaña Consulta |
| `Ctrl+3` | Pestaña Búsqueda |
| `Ctrl+4` | Pestaña ERD |
| `Ctrl+H` | Mostrar historial |

---

## Preguntas Frecuentes

### ¿Puedo conectarme a múltiples bases de datos a la vez?

Sí, puedes tener múltiples conexiones abiertas simultáneamente. Usa las pestañas en la parte superior para cambiar entre ellas.

### ¿Mis datos están seguros?

Sí. Las contraseñas se cifran con bcrypt y las credenciales de bases de datos con AES-256-GCM. La clave de cifrado se almacena localmente en tu máquina.

### ¿Puedo usar la aplicación sin internet?

Sí, si te conectas a bases de datos locales (localhost). Para bases de datos remotas necesitas conexión a internet.

### ¿Cuántas conexiones puedo guardar?

No hay límite. Puedes guardar tantas conexiones como necesites.

### ¿Puedo exportar mis consultas?

Actualmente no, pero está planeado para una futura actualización.

### ¿Soporta otros motores de bases de datos?

Actualmente solo MySQL y PostgreSQL. Otros motores pueden agregarse en el futuro.

---

## Soporte

Si tienes problemas o preguntas:

1. Revisa esta documentación
2. Consulta las guías específicas:
   - `AUTHENTICATION_GUIDE.md` - Autenticación
   - `SSL_CONFIGURATION_GUIDE.md` - Configuración SSL
   - `TROUBLESHOOTING_CONNECTION.md` - Problemas de conexión
3. Reporta bugs o solicita funciones en GitHub

---

## Actualizaciones

La aplicación se actualiza regularmente con:
- Nuevas funciones
- Correcciones de bugs
- Mejoras de rendimiento
- Actualizaciones de seguridad

Revisa el `CHANGELOG.md` para ver los cambios en cada versión.
