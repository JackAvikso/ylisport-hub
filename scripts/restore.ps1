param([Parameter(Mandatory = $true)][string]$InputFile, [switch]$ConfirmRestore)
$ErrorActionPreference = "Stop"
if (-not $ConfirmRestore) { throw "Taastamine kirjutab andmebaasi üle. Käivita uuesti võtmega -ConfirmRestore." }
if (-not $env:DATABASE_URL) { throw "DATABASE_URL ei ole määratud." }
$resolved = (Resolve-Path -LiteralPath $InputFile).Path
pg_restore --clean --if-exists --no-owner --no-acl --dbname=$env:DATABASE_URL $resolved
if ($LASTEXITCODE -ne 0) { throw "Taastamine ebaõnnestus." }
Write-Host "Andmebaas taastatud failist: $resolved"
