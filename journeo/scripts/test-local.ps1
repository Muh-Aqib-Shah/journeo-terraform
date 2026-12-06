param([switch]$Production, [switch]$UseExistingBuild)
$ErrorActionPreference='Stop'
Push-Location (Join-Path $PSScriptRoot '..')
$d=Join-Path $env:TEMP ('jr-'+[guid]::NewGuid())
New-Item -ItemType Directory $d | Out-Null
foreach ($port in 3000,43471) {
  $probe = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,$port)
  try { $probe.Start() } finally { $probe.Stop() }
}
$env:MYSQL_HOST='127.0.0.1'
$env:MYSQL_PORT='43471'
$env:MYSQL_USER='smoke'
$env:MYSQL_PASS=[guid]::NewGuid().ToString('N')
$env:MYSQL_NAME='demo'
$env:ACCESS_TOKEN_SECRET=[guid]::NewGuid().ToString('N')
$env:REFRESH_TOKEN_SECRET=[guid]::NewGuid().ToString('N')
$env:NEXT_TELEMETRY_DISABLED='1'
mysqld --no-defaults --initialize-insecure "--datadir=$d"
if ($LASTEXITCODE){throw 'init failed'}
$db=Start-Process mysqld -WindowStyle Hidden -PassThru -ArgumentList @('--no-defaults',('--datadir="'+$d+'"'),'--bind-address=127.0.0.1','--port=43471','--mysqlx=OFF','--skip-log-bin')
$a=@('--no-defaults','--protocol=tcp','-h127.0.0.1','-P43471','-uroot')
try {
for ($i=0;$i -lt 30;$i++){if ($db.HasExited){Get-Content "$d/*.err" -Tail 8;throw 'db failed'}; if ((mysqladmin @a ping 2>$null) -match 'alive'){break};Start-Sleep -Milliseconds 300}
@("CREATE DATABASE demo; USE demo;",(Get-Content -Raw database/01-tables.sql),(Get-Content -Raw database/02-routines.sql),"CREATE USER 'smoke'@'127.0.0.1' IDENTIFIED BY '$env:MYSQL_PASS'; GRANT SELECT,INSERT,UPDATE,DELETE,EXECUTE ON demo.* TO 'smoke'@'127.0.0.1';") -join [Environment]::NewLine | mysql @a
if ($LASTEXITCODE){throw 'db setup failed'}
$serverArgs = @('node_modules/next/dist/bin/next','dev','-H','127.0.0.1','-p','3000')
if ($Production -or $UseExistingBuild) {
  if (!$UseExistingBuild) {
    node node_modules/next/dist/bin/next build
    if ($LASTEXITCODE) { throw 'Production build failed' }
  }
  if (!(Test-Path '.next/standalone/server.js')) { throw 'Standalone build is missing' }
  $env:HOSTNAME = '127.0.0.1'
  $env:PORT = '3000'
  foreach ($asset in @('public', '.next/static')) {
    $target = Join-Path '.next/standalone' $asset
    [IO.Directory]::CreateDirectory((Join-Path $PWD $target)) | Out-Null
    Copy-Item "$asset/*" -Destination $target -Recurse -Force
  }
  $serverArgs = @('.next/standalone/server.js')
}
$app=Start-Process node -WindowStyle Hidden -PassThru -ArgumentList $serverArgs -RedirectStandardOutput "$d/app.log" -RedirectStandardError "$d/err.log"
for ($i=0;$i -lt 60;$i++){if($app.HasExited){throw 'app exited'};if((Get-Content "$d/app.log" -Raw) -match 'Ready in'){break};Start-Sleep -Milliseconds 500}
node scripts/smoke-local.mjs
if($LASTEXITCODE){throw 'HTTP test failed'}
} finally {Get-Content "$d/app.log","$d/err.log" -Tail 12 -ErrorAction SilentlyContinue; if ($app -and !$app.HasExited){taskkill /PID $app.Id /T /F | Out-Null}; if(!$db.HasExited){mysqladmin @a shutdown 2>$null; if ($LASTEXITCODE) {Stop-Process -Id $db.Id}}; Pop-Location}
