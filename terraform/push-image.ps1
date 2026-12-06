$ErrorActionPreference = 'Stop'
$region = 'ap-southeast-2'
$repo = aws ecr describe-repositories --region $region --repository-names journeo --query 'repositories[0].repositoryUri' --output text
if ($LASTEXITCODE -ne 0 -or !$repo) { throw 'Could not read the Journeo ECR repository.' }
$registry = $repo.Split('/')[0]
$token = aws ecr get-authorization-token --region $region --query 'authorizationData[0].authorizationToken' --output text
if ($LASTEXITCODE -ne 0 -or !$token -or $token -eq 'None') { throw 'Could not obtain an ECR authorization token.' }

$configDir = Join-Path ([IO.Path]::GetTempPath()) ('journeo-docker-' + [guid]::NewGuid().ToString('N'))
[IO.Directory]::CreateDirectory($configDir) | Out-Null
try {
    $auths = @{}
    $auths[$registry] = @{ auth = $token }
    $config = @{ auths = $auths } | ConvertTo-Json -Depth 4 -Compress
    [IO.File]::WriteAllText((Join-Path $configDir 'config.json'), $config)

    # Keep using the engine selected in Docker Desktop's regular configuration.
    $context = docker context show
    if ($LASTEXITCODE -ne 0) { throw 'Could not read the active Docker context.' }
    $endpoint = docker context inspect $context --format '{{.Endpoints.docker.Host}}'
    if ($LASTEXITCODE -ne 0 -or !$endpoint) { throw 'Could not locate the Docker engine.' }
    docker tag journeo:demo "${repo}:demo"
    if ($LASTEXITCODE -ne 0) { throw 'Could not tag the local journeo:demo image.' }
    docker --config $configDir --host $endpoint push "${repo}:demo"
    if ($LASTEXITCODE -ne 0) { throw 'The Docker push failed.' }
} finally {
    $file = Join-Path $configDir 'config.json'
    if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file -Force }
    [IO.Directory]::Delete($configDir)
}
$digest = aws ecr describe-images --region $region --repository-name journeo --image-ids imageTag=demo --query 'imageDetails[0].imageDigest' --output text
if ($LASTEXITCODE -ne 0 -or $digest -notmatch '^sha256:[a-f0-9]{64}$') { throw 'ECR image digest could not be verified.' }
$env:TF_VAR_image_digest = $digest
Write-Host "Verified ECR image: $digest"
