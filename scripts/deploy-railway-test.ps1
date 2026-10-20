$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$tokenPath = Join-Path $projectRoot '.cache/railway-token.dpapi'
if (-not (Test-Path -LiteralPath $tokenPath)) {
  throw 'Railway testkeskkonna kohalik krüptitud võti puudub.'
}

$secureToken = Get-Content -LiteralPath $tokenPath -Raw | ConvertTo-SecureString
$tokenPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureToken)
$previousNpmCache = $env:npm_config_cache

try {
  $env:RAILWAY_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($tokenPointer)
  $env:npm_config_cache = Join-Path $projectRoot '.cache/npm'
  Push-Location $projectRoot
  try {
    npm exec --yes --package=@railway/cli -- railway up `
      --project 4c0a5324-c2ab-401a-9755-d5350052a231 `
      --environment f63d61f7-6dd8-4e1e-a47d-b405fe9a1227 `
      --service 33098cd5-d320-4f4b-96fe-f8fdf4ab6fde
    if ($LASTEXITCODE -ne 0) { throw 'Railway testkeskkonna üleslaadimine ebaõnnestus.' }
  } finally {
    Pop-Location
  }
} finally {
  Remove-Item Env:RAILWAY_TOKEN -ErrorAction SilentlyContinue
  $env:npm_config_cache = $previousNpmCache
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($tokenPointer)
}
