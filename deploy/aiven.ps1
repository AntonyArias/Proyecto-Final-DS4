param(
    [ValidateSet('inspect','import','create-admin')][string]$Accion = 'inspect',
    [string]$HostMySql = 'minquartia-db-jaredmora2006613-370a.j.aivencloud.com',
    [int]$Puerto = 27397,
    [string]$Usuario = 'avnadmin',
    [string]$Base = 'gestion_ambiental',
    [string]$Certificado = (Join-Path $PSScriptRoot '..\ca.pem'),
    [string]$Imagen = 'minquartia-datos:despliegue'
)
$ErrorActionPreference = 'Stop'
$caPath = (Resolve-Path -LiteralPath $Certificado).Path
if ($Puerto -lt 1 -or $Puerto -gt 65535) { throw 'Puerto fuera de rango.' }
# La contraseña se escribe dentro de la terminal del contenedor y nunca aparece en argumentos o historial.
$dockerArgs = @('run','--rm','-it','--entrypoint','php',
    '-e',"DB_HOST=$HostMySql",'-e',"DB_PORT=$Puerto",'-e',"DB_USERNAME=$Usuario",'-e',"DB_NAME=$Base",
    '-e','DB_SSL=true','-e','DB_SSL_CA=/etc/secrets/ca.pem',
    '--mount',"type=bind,source=$caPath,target=/etc/secrets/ca.pem,readonly",
    $Imagen,'/var/www/html/bin/database.php',$Accion)
& docker @dockerArgs
if ($LASTEXITCODE -ne 0) { throw 'El procedimiento terminó sin completarse. Revise el mensaje anterior; no borre tablas para reintentarlo.' }
