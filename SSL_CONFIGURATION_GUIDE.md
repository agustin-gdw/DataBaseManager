# Guía de Configuración SSL/TLS para Conexiones

## Descripción

MySQL Desktop Manager ahora soporta conexiones seguras SSL/TLS con certificados CA personalizados. Los certificados se almacenan de forma segura en la base de datos cifrados con AES-256-GCM.

## Características

✅ **Soporte completo SSL/TLS** para MySQL y PostgreSQL  
✅ **Certificados CA personalizados** (Certificate Authority)  
✅ **Certificados de cliente** (Client Certificate)  
✅ **Claves privadas de cliente** (Client Private Key)  
✅ **Almacenamiento cifrado** con AES-256-GCM  
✅ **Configuración opcional** - puedes usar SSL sin certificados

## Cómo Configurar SSL

### Opción 1: Desde el Modal de Nueva Conexión

1. Haz clic en **"Nueva conexión"** o el botón **"+"** en la barra superior
2. Completa los datos básicos (host, puerto, usuario, contraseña)
3. Marca la casilla **"Habilitar SSL/TLS"**
4. (Opcional) Pega tus certificados en los campos correspondientes:
   - **CA Certificate**: Certificado de la autoridad certificadora
   - **Client Certificate**: Certificado del cliente
   - **Client Key**: Clave privada del cliente
5. Guarda el perfil y conecta

### Opción 2: Editando una Conexión Existente

1. En la pantalla principal, haz clic en el botón de **editar** (lápiz) de la conexión
2. Marca la casilla **"Habilitar SSL/TLS"**
3. Agrega tus certificados si es necesario
4. Guarda los cambios

## Tipos de Certificados

### CA Certificate (Certificado de Autoridad)
El certificado de la CA que firmó el certificado del servidor. Permite verificar la identidad del servidor.

**Formato esperado:**
```
-----BEGIN CERTIFICATE-----
MIIDXTCCAkWgAwIBAgIJAKL0UG+mRKSzMA0GCSqGSIb3DQEBCwUAMEUxCzAJBgNV
...
-----END CERTIFICATE-----
```

### Client Certificate (Certificado de Cliente)
Certificado que identifica al cliente ante el servidor. Usado para autenticación mutua (mTLS).

**Formato esperado:**
```
-----BEGIN CERTIFICATE-----
MIIDXTCCAkWgAwIBAgIJAKL0UG+mRKSzMA0GCSqGSIb3DQEBCwUAMEUxCzAJBgNV
...
-----END CERTIFICATE-----
```

### Client Key (Clave Privada del Cliente)
La clave privada correspondiente al certificado del cliente.

**Formato esperado:**
```
-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC7VJTUt9Us8cKj
...
-----END PRIVATE KEY-----
```

## Ejemplos de Uso

### MySQL con SSL Básico (sin certificados)
```
Host: mysql.ejemplo.com
Puerto: 3306
Usuario: usuario
Contraseña: ••••••••
☑ Habilitar SSL/TLS
```

### MySQL con CA Certificate
```
Host: mysql.ejemplo.com
Puerto: 3306
Usuario: usuario
Contraseña: ••••••••
☑ Habilitar SSL/TLS
CA Certificate: [pegar certificado CA]
```

### PostgreSQL con mTLS (autenticación mutua)
```
Host: postgres.ejemplo.com
Puerto: 5432
Usuario: usuario
Contraseña: ••••••••
☑ Habilitar SSL/TLS
CA Certificate: [pegar certificado CA]
Client Certificate: [pegar certificado cliente]
Client Key: [pegar clave privada]
```

## Obtener Certificados

### Desde tu Proveedor de Base de Datos

**AWS RDS:**
1. Descarga el certificado desde: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.SSL.html
2. Usa el archivo `rds-ca-bundle.pem` como CA Certificate

**Google Cloud SQL:**
1. Ve a la consola de Cloud SQL
2. Selecciona tu instancia → Conexiones → SSL
3. Descarga el certificado del servidor y los certificados de cliente

**Azure Database:**
1. Descarga el certificado desde: https://docs.microsoft.com/azure/mysql/howto-configure-ssl
2. Usa `BaltimoreCyberTrustRoot.crt.pem` como CA Certificate

**DigitalOcean:**
1. Ve a tu base de datos en el panel de control
2. Pestaña "Connection Details"
3. Descarga el certificado CA

**Aiven:**
1. Ve a tu servicio en la consola de Aiven
2. Pestaña "Overview" → "Connection information"
3. Descarga los certificados SSL

### Generar Certificados Propios (Self-Signed)

Para desarrollo o servidores propios:

```bash
# Generar CA
openssl genrsa 2048 > ca-key.pem
openssl req -new -x509 -nodes -days 3650 -key ca-key.pem -out ca-cert.pem

# Generar certificado de servidor
openssl req -newkey rsa:2048 -days 3650 -nodes -keyout server-key.pem -out server-req.pem
openssl x509 -req -in server-req.pem -days 3650 -CA ca-cert.pem -CAkey ca-key.pem -set_serial 01 -out server-cert.pem

# Generar certificado de cliente
openssl req -newkey rsa:2048 -days 3650 -nodes -keyout client-key.pem -out client-req.pem
openssl x509 -req -in client-req.pem -days 3650 -CA ca-cert.pem -CAkey ca-key.pem -set_serial 01 -out client-cert.pem
```

Luego usa:
- `ca-cert.pem` como **CA Certificate**
- `client-cert.pem` como **Client Certificate**
- `client-key.pem` como **Client Key**

## Configuración del Servidor MySQL

Para requerir SSL en tu servidor MySQL:

```sql
-- Verificar si SSL está habilitado
SHOW VARIABLES LIKE '%ssl%';

-- Requerir SSL para un usuario específico
ALTER USER 'usuario'@'%' REQUIRE SSL;

-- Requerir certificado de cliente
ALTER USER 'usuario'@'%' REQUIRE X509;

-- Requerir certificado específico
ALTER USER 'usuario'@'%' REQUIRE ISSUER '/C=US/ST=CA/L=SF/O=MyOrg/CN=MyCA';
```

En `my.cnf`:
```ini
[mysqld]
ssl-ca=/path/to/ca-cert.pem
ssl-cert=/path/to/server-cert.pem
ssl-key=/path/to/server-key.pem
require_secure_transport=ON
```

## Configuración del Servidor PostgreSQL

En `postgresql.conf`:
```ini
ssl = on
ssl_ca_file = '/path/to/ca-cert.pem'
ssl_cert_file = '/path/to/server-cert.pem'
ssl_key_file = '/path/to/server-key.pem'
```

En `pg_hba.conf`:
```
# Requerir SSL
hostssl all all 0.0.0.0/0 md5

# Requerir certificado de cliente
hostssl all all 0.0.0.0/0 cert
```

## Seguridad

### Almacenamiento de Certificados

Los certificados se almacenan en la base de datos PostgreSQL (Aiven) con las siguientes medidas de seguridad:

1. **Cifrado AES-256-GCM**: Todos los certificados y claves se cifran antes de almacenarse
2. **Clave de cifrado local**: La clave de cifrado se genera y almacena localmente en tu máquina
3. **Ubicación de la clave**: `%APPDATA%/mysql-desktop-manager/enc.key` (Windows)
4. **Sin acceso remoto**: Solo tu aplicación local puede descifrar los certificados

### Mejores Prácticas

✅ **Usa certificados válidos** de una CA confiable en producción  
✅ **Rota los certificados** regularmente (cada 1-2 años)  
✅ **Protege las claves privadas** - nunca las compartas  
✅ **Usa contraseñas fuertes** además de SSL  
✅ **Verifica la identidad del servidor** usando CA certificates  
✅ **Habilita mTLS** (autenticación mutua) para máxima seguridad

❌ **No uses certificados self-signed** en producción  
❌ **No deshabilites la verificación SSL** (`rejectUnauthorized: false`) en producción  
❌ **No compartas certificados** entre múltiples aplicaciones  
❌ **No almacenes certificados** en repositorios de código

## Solución de Problemas

### Error: "SSL connection error"
- Verifica que el servidor tenga SSL habilitado
- Confirma que el certificado CA sea correcto
- Revisa que el formato del certificado sea PEM

### Error: "Certificate verify failed"
- El certificado CA no coincide con el del servidor
- El certificado puede haber expirado
- Descarga el certificado CA actualizado

### Error: "SSL is required but not supported"
- El servidor no tiene SSL configurado
- Verifica la configuración del servidor
- Contacta al administrador de la base de datos

### Error: "Client certificate required"
- El servidor requiere autenticación de cliente
- Proporciona tanto el certificado como la clave del cliente
- Verifica que el certificado esté firmado por la CA correcta

### Conexión lenta con SSL
- Es normal que SSL agregue latencia (10-50ms)
- Considera usar connection pooling
- Verifica la calidad de tu conexión de red

## Verificar Conexión SSL

Una vez conectado, puedes verificar que SSL esté activo:

**MySQL:**
```sql
SHOW STATUS LIKE 'Ssl_cipher';
-- Si devuelve un valor, SSL está activo
```

**PostgreSQL:**
```sql
SELECT ssl, cipher FROM pg_stat_ssl WHERE pid = pg_backend_pid();
-- ssl = true indica conexión SSL activa
```

## Estructura de Base de Datos

Los certificados se almacenan en la tabla `mgr_connections`:

```sql
CREATE TABLE mgr_connections (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL,
  name          TEXT NOT NULL,
  host          TEXT NOT NULL,
  port          INTEGER NOT NULL,
  db_user       TEXT NOT NULL,
  db_password   TEXT,        -- Cifrado con AES-256-GCM
  database_name TEXT,
  db_type       TEXT NOT NULL DEFAULT 'mysql',
  ssl_ca        TEXT,        -- Cifrado con AES-256-GCM
  ssl_cert      TEXT,        -- Cifrado con AES-256-GCM
  ssl_key       TEXT,        -- Cifrado con AES-256-GCM
  ...
);
```

## Soporte

Si tienes problemas con la configuración SSL:

1. Verifica que tu servidor soporte SSL
2. Confirma que los certificados estén en formato PEM
3. Revisa los logs del servidor de base de datos
4. Prueba la conexión con el cliente de línea de comandos primero
5. Contacta al soporte de tu proveedor de base de datos

## Referencias

- [MySQL SSL Documentation](https://dev.mysql.com/doc/refman/8.0/en/using-encrypted-connections.html)
- [PostgreSQL SSL Documentation](https://www.postgresql.org/docs/current/ssl-tcp.html)
- [OpenSSL Documentation](https://www.openssl.org/docs/)
- [AWS RDS SSL](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.SSL.html)
