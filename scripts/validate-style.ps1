$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

Push-Location $root
try {
    dotnet format whitespace back/WebYugi.slnx --verify-no-changes
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    dotnet format analyzers back/WebYugi.slnx --verify-no-changes --diagnostics CA1502 IDE0005
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Push-Location (Join-Path $root 'front')
    try {
        npm run format:check
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

        npm run lint
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }
    finally {
        Pop-Location
    }
}
finally {
    Pop-Location
}
