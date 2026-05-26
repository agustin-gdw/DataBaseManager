# 🔧 Solución Rápida - Error ETIMEDOUT

## El Problema

Tu certificado SSL es **válido** ✅  
El problema es que **no puedes conectarte al servidor** ❌

## Solución en 3 Pasos

### Paso 1: Ejecuta el Script de Diagnóstico

Abre PowerShell en esta carpeta y ejecuta:

```powershell
.\test-connection.ps1
```

Ingresa tu host y puerto cuando te lo pida.

### Paso 2: Interpreta los Resultados

**Si dice "TCP Success: True"** ✅
- El servidor es alcanzable
- El problema es de autenticación o configuración
- Verifica usuario, contraseña y SSL

**Si dice "TCP Success: False"** ❌
- Tu IP no está permitida en el firewall
- Ve al Paso 3

### Paso 3: Permitir tu IP en el Servidor

#### Para Aiven:

1. Ve a https://console.aiven.io
2. Selecciona tu servicio
3. Pestaña **"Overview"**
4. Busca **"Allowed IP Addresses"**
5. Haz clic en **"Change"**
6. Agrega tu IP (la que te mostró el script)
7. O agrega `0.0.0.0/0` para permitir todas (solo desarrollo)
8. Guarda los cambios

#### Para AWS RDS:

1. Ve a la consola de RDS
2. Selecciona tu instancia
3. "Connectivity & security"
4. Haz clic en el Security Group
5. "Inbound rules" → "Edit inbound rules"
6. Agrega regla: Type=MySQL/PostgreSQL, Source=Mi IP
7. Guarda

#### Para Google Cloud SQL:

1. Ve a Cloud SQL
2. Selecciona tu instancia
3. "Connections" → "Networking"
4. "Add network"
5. Ingresa tu IP
6. Guarda

## Configuración Correcta en la App

Una vez que tu IP esté permitida:

```
Host: [tu-host].aivencloud.com
Puerto: 3306 (MySQL) o 5432 (PostgreSQL)
Usuario: avnadmin (o tu usuario)
Contraseña: [tu contraseña]
Base de datos: defaultdb (o la tuya)

☑ Habilitar SSL/TLS
CA Certificate: [pegar certificado completo]
```

## Verificación Rápida

Ejecuta en PowerShell:

```powershell
# Reemplaza con tus datos
Test-NetConnection -ComputerName "tu-host.aivencloud.com" -Port 3306
```

Si dice `TcpTestSucceeded : True` → ¡Listo para conectar!

## Cambios que Hice en el Código

✅ Aumenté el timeout de 10 a **30 segundos**  
✅ Mejoré los mensajes de error  
✅ Agregué diagnóstico de errores comunes  

## ¿Aún no Funciona?

Dime:
1. ¿Qué resultado te dio el script `test-connection.ps1`?
2. ¿Qué servicio usas? (Aiven, AWS, local, etc.)
3. ¿Agregaste tu IP a la lista permitida?

Con esa info puedo ayudarte más específicamente.
