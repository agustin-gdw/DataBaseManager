# Prueba de Conexión - Diagnóstico

## Tu Certificado SSL

He visto tu certificado. Es un certificado válido de **Aiven** (GEN 1 Project CA).

```
Emisor: 367bb3b9-a518-4577-bd7f-77f1d5c42756 GEN 1 Project CA
Válido desde: 2025-11-07
Válido hasta: 2035-11-05
```

## El Problema NO es el Certificado

El error `ETIMEDOUT` significa que **no puede conectarse al servidor**, no que el certificado sea inválido.

## Pasos para Solucionar (Aiven)

### 1. Verifica que tu IP esté permitida

1. Ve a https://console.aiven.io
2. Selecciona tu servicio de base de datos
3. Ve a la pestaña **"Overview"**
4. Busca **"Allowed IP Addresses"**
5. Opciones:
   - **Opción A (Desarrollo)**: Agrega `0.0.0.0/0` para permitir todas las IPs
   - **Opción B (Producción)**: Agrega tu IP específica

### 2. Obtén los datos correctos de conexión

En Aiven, ve a **"Overview"** y copia:
- **Host**: Algo como `mysql-xxxxx.aivencloud.com` o `pg-xxxxx.aivencloud.com`
- **Port**: Usualmente `3306` (MySQL) o `5432` (PostgreSQL)
- **User**: Tu usuario (usualmente `avnadmin`)
- **Password**: Tu contraseña

### 3. Verifica que SSL esté habilitado

En Aiven, SSL es **obligatorio**. Asegúrate de:
- ☑ Marcar "Habilitar SSL/TLS" en la app
- Pegar el certificado CA en el campo correspondiente

### 4. Prueba desde PowerShell

```powershell
# Reemplaza con tus datos de Aiven
$host = "mysql-xxxxx.aivencloud.com"  # o pg-xxxxx.aivencloud.com
$port = 3306  # o 5432 para PostgreSQL

Test-NetConnection -ComputerName $host -Port $port
```

**Si dice `TcpTestSucceeded : True`** → El servidor es alcanzable, el problema es de configuración  
**Si dice `TcpTestSucceeded : False`** → Tu IP no está permitida o hay un problema de red

## Configuración Correcta para Aiven

### Para MySQL en Aiven:

```
Host: mysql-xxxxx.aivencloud.com
Puerto: 3306
Usuario: avnadmin
Contraseña: [tu contraseña]
Base de datos: defaultdb (o la que creaste)
☑ Habilitar SSL/TLS
CA Certificate: [pegar tu certificado]
```

### Para PostgreSQL en Aiven:

```
Host: pg-xxxxx.aivencloud.com
Puerto: 5432
Usuario: avnadmin
Contraseña: [tu contraseña]
Base de datos: defaultdb
☑ Habilitar SSL/TLS
CA Certificate: [pegar tu certificado]
```

## Errores Comunes y Soluciones

### Error: `ETIMEDOUT`
**Causa**: Tu IP no está en la lista permitida  
**Solución**: Agrega tu IP en Aiven Console → Allowed IP Addresses

### Error: `ECONNREFUSED`
**Causa**: El servidor no está corriendo o el puerto es incorrecto  
**Solución**: Verifica que el servicio esté "Running" en Aiven

### Error: `ENOTFOUND`
**Causa**: El hostname es incorrecto  
**Solución**: Copia el hostname exacto desde Aiven Console

### Error: `Access denied`
**Causa**: Usuario o contraseña incorrectos  
**Solución**: Verifica las credenciales en Aiven Console

### Error: `SSL connection error`
**Causa**: Falta el certificado CA o es incorrecto  
**Solución**: Descarga el certificado desde Aiven y pégalo completo

## Obtener el Certificado CA de Aiven

1. Ve a tu servicio en Aiven Console
2. Pestaña **"Overview"**
3. Busca **"CA Certificate"**
4. Haz clic en **"Download CA cert"** o copia el texto
5. Pega TODO el certificado (incluyendo `-----BEGIN CERTIFICATE-----` y `-----END CERTIFICATE-----`)

## Verificar tu IP Actual

Para saber qué IP debes agregar en Aiven:

```powershell
# En PowerShell
Invoke-RestMethod -Uri "https://api.ipify.org?format=json"
```

O visita: https://whatismyipaddress.com/

## Prueba con Cliente de Línea de Comandos

### MySQL:
```bash
mysql -h mysql-xxxxx.aivencloud.com -P 3306 -u avnadmin -p --ssl-mode=REQUIRED --ssl-ca=ca.pem
```

### PostgreSQL:
```bash
psql "host=pg-xxxxx.aivencloud.com port=5432 user=avnadmin dbname=defaultdb sslmode=require"
```

Si esto funciona, entonces el problema está en la configuración de la app.

## Checklist de Verificación

Antes de intentar conectar, verifica:

- [ ] El servicio está "Running" en Aiven Console
- [ ] Tu IP está en "Allowed IP Addresses"
- [ ] Copiaste el hostname correcto (con .aivencloud.com)
- [ ] El puerto es correcto (3306 para MySQL, 5432 para PostgreSQL)
- [ ] Usuario y contraseña son correctos
- [ ] Marcaste "Habilitar SSL/TLS" en la app
- [ ] Pegaste el certificado CA completo
- [ ] No hay espacios extra al inicio/final del certificado

## Configuración Recomendada para Desarrollo

Si solo estás probando, usa esta configuración en Aiven:

**Allowed IP Addresses**: `0.0.0.0/0` (permite todas las IPs)

⚠️ **IMPORTANTE**: En producción, usa solo tu IP específica por seguridad.

## Siguiente Paso

Dime:
1. ¿Qué resultado te da `Test-NetConnection`?
2. ¿Tu IP está en la lista permitida de Aiven?
3. ¿Cuál es el hostname exacto que estás usando?

Con esa información puedo ayudarte mejor.
