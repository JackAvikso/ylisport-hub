param([Parameter(Mandatory = $true)][string]$OutputFile)
$ErrorActionPreference = "Stop"
if (-not $env:DATABASE_URL) { throw "DATABASE_URL ei ole määratud." }
$resolved = [System.IO.Path]::GetFullPath($OutputFile)
$parent = Split-Path -Parent $resolved
if (-not (Test-Path -LiteralPath $parent)) { New-Item -ItemType Directory -Path $parent | Out-Null }
pg_dump --format=custom --no-owner --no-acl --file=$resolved $env:DATABASE_URL
if ($LASTEXITCODE -ne 0) { throw "Varukoopia loomine ebaõnnestus." }
Write-Host "Varukoopia loodud: $resolved"
