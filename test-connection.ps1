# Script de Diagnóstico de Conexión
# Ejecuta este script para diagnosticar problemas de conexión

Write-Host "=== Diagnóstico de Conexión MySQL/PostgreSQL ===" -ForegroundColor Cyan
Write-Host ""

# Solicitar datos de conexión
$host_input = Read-Host "Ingresa el HOST (ej: mysql-xxxxx.aivencloud.com)"
$port_input = Read-Host "Ingresa el PUERTO (ej: 3306 o 5432)"

Write-Host ""
Write-Host "Iniciando diagnóstico..." -ForegroundColor Yellow
Write-Host ""

# 1. Verificar tu IP pública
Write-Host "1. Tu IP pública:" -ForegroundColor Green
try {
    $myIp = (Invoke-RestMethod -Uri "https://api.ipify.org?format=json").ip
    Write-Host "   ✅ Tu IP es: $myIp" -ForegroundColor White
    Write-Host "   💡 Asegúrate de que esta IP esté permitida en tu servidor" -ForegroundColor Gray
} catch {
    Write-Host "   ⚠️  No se pudo obtener tu IP pública" -ForegroundColor Yellow
}
Write-Host ""

# 2. Resolver DNS
Write-Host "2. Resolución DNS:" -ForegroundColor Green
try {
    $resolved = [System.Net.Dns]::GetHostAddresses($host_input)
    Write-Host "   ✅ Host resuelto a: $($resolved[0].IPAddressToString)" -ForegroundColor White
} catch {
    Write-Host "   ❌ No se pudo resolver el host: $host_input" -ForegroundColor Red
    Write-Host "   💡 Verifica que el hostname sea correcto" -ForegroundColor Gray
    exit
}
Write-Host ""

# 3. Ping (ICMP)
Write-Host "3. Ping (ICMP):" -ForegroundColor Green
$ping = Test-Connection -ComputerName $host_input -Count 2 -Quiet
if ($ping) {
    Write-Host "   ✅ El host responde a ping" -ForegroundColor White
} else {
    Write-Host "   ⚠️  El host no responde a ping (puede estar bloqueado, no es crítico)" -ForegroundColor Yellow
}
Write-Host ""

# 4. Prueba de conexión TCP
Write-Host "4. Conexión TCP al puerto $port_input" -ForegroundColor Green
$tcpClient = New-Object System.Net.Sockets.TcpClient
$connect = $tcpClient.BeginConnect($host_input, $port_input, $null, $null)
$wait = $connect.AsyncWaitHandle.WaitOne(5000, $false)

if ($wait) {
    try {
        $tcpClient.EndConnect($connect)
        Write-Host "   ✅ Conexión TCP exitosa a $host_input`:$port_input" -ForegroundColor White
        Write-Host "   💡 El servidor es alcanzable" -ForegroundColor Gray
        $tcpClient.Close()
    } catch {
        Write-Host "   ❌ No se pudo conectar: $($_.Exception.Message)" -ForegroundColor Red
    }
} else {
    Write-Host "   ❌ Timeout: No se pudo conectar a $host_input`:$port_input" -ForegroundColor Red
    Write-Host "   💡 Posibles causas:" -ForegroundColor Gray
    Write-Host "      • Tu IP no está permitida en el firewall" -ForegroundColor Gray
    Write-Host "      • El puerto es incorrecto" -ForegroundColor Gray
    Write-Host "      • El servidor está caído" -ForegroundColor Gray
    Write-Host "      • Necesitas VPN" -ForegroundColor Gray
    $tcpClient.Close()
}
Write-Host ""

# 5. Test-NetConnection (Windows 10+)
Write-Host "5. Test-NetConnection detallado:" -ForegroundColor Green
try {
    $netTest = Test-NetConnection -ComputerName $host_input -Port $port_input -WarningAction SilentlyContinue
    
    Write-Host "   Ping Success: $($netTest.PingSucceeded)" -ForegroundColor White
    Write-Host "   TCP Success: $($netTest.TcpTestSucceeded)" -ForegroundColor White
    Write-Host "   Remote Address: $($netTest.RemoteAddress)" -ForegroundColor White
    
    if ($netTest.TcpTestSucceeded) {
        Write-Host ""
        Write-Host "   ✅ ¡CONEXIÓN EXITOSA!" -ForegroundColor Green
        Write-Host "   💡 El problema puede ser de autenticación o configuración SSL" -ForegroundColor Gray
    } else {
        Write-Host ""
        Write-Host "   ❌ NO SE PUEDE CONECTAR" -ForegroundColor Red
        Write-Host "   💡 Verifica la configuración del firewall del servidor" -ForegroundColor Gray
    }
} catch {
    Write-Host "   ⚠️  Test-NetConnection no disponible" -ForegroundColor Yellow
}
Write-Host ""

# 6. Verificar si MySQL/PostgreSQL client está instalado
Write-Host "6. Clientes de base de datos instalados:" -ForegroundColor Green
$mysqlInstalled = Get-Command mysql -ErrorAction SilentlyContinue
$psqlInstalled = Get-Command psql -ErrorAction SilentlyContinue

if ($mysqlInstalled) {
    Write-Host "   ✅ MySQL client instalado: $($mysqlInstalled.Source)" -ForegroundColor White
} else {
    Write-Host "   ⚠️  MySQL client no instalado" -ForegroundColor Yellow
}

if ($psqlInstalled) {
    Write-Host "   ✅ PostgreSQL client instalado: $($psqlInstalled.Source)" -ForegroundColor White
} else {
    Write-Host "   ⚠️  PostgreSQL client no instalado" -ForegroundColor Yellow
}
Write-Host ""

# Resumen
Write-Host "=== RESUMEN ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Host: $host_input" -ForegroundColor White
Write-Host "Puerto: $port_input" -ForegroundColor White
Write-Host "Tu IP: $myIp" -ForegroundColor White
Write-Host ""

# Recomendaciones
Write-Host "=== RECOMENDACIONES ===" -ForegroundColor Cyan
Write-Host ""

if ($netTest.TcpTestSucceeded) {
    Write-Host "✅ El servidor es alcanzable desde tu red" -ForegroundColor Green
    Write-Host ""
    Write-Host "Próximos pasos:" -ForegroundColor Yellow
    Write-Host "1. Verifica usuario y contraseña" -ForegroundColor White
    Write-Host "2. Asegúrate de habilitar SSL si es requerido" -ForegroundColor White
    Write-Host "3. Pega el certificado CA completo" -ForegroundColor White
    Write-Host "4. Verifica el nombre de la base de datos" -ForegroundColor White
} else {
    Write-Host "❌ No se puede conectar al servidor" -ForegroundColor Red
    Write-Host ""
    Write-Host "Acciones requeridas:" -ForegroundColor Yellow
    Write-Host "1. Agrega tu IP ($myIp) a la lista permitida del servidor" -ForegroundColor White
    Write-Host "2. Verifica que el host y puerto sean correctos" -ForegroundColor White
    Write-Host "3. Confirma que el servidor esté en línea" -ForegroundColor White
    Write-Host "4. Si usas Aiven, ve a Console → Allowed IP Addresses" -ForegroundColor White
}

Write-Host ""
Write-Host "Presiona Enter para salir..." -ForegroundColor Gray
Read-Host
