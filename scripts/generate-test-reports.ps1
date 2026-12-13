# Generates docs/test-report-backend.txt and docs/test-report-frontend.txt as clean UTF-8 text.
$root = Split-Path -Parent $PSScriptRoot
$docs = Join-Path $root 'docs'
New-Item -ItemType Directory -Force $docs | Out-Null

# Read native command output as UTF-8, and switch every kind of colour off.
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$env:NO_COLOR = '1'
$env:FORCE_COLOR = '0'
$env:COLORS = 'false'   # Testing Library's DOM dumps

$commit = git -C $root rev-parse --short HEAD
$stamp = "Generated $(Get-Date -Format 'yyyy-MM-dd HH:mm') at commit $commit"

$backendReport = Join-Path $docs 'test-report-backend.txt'
$stamp | Out-File $backendReport -Encoding utf8
Push-Location (Join-Path $root 'backend')
python -m pytest -v --cov=app --cov-report=term-missing --color=no 2>&1 | Out-File $backendReport -Encoding utf8 -Append
Pop-Location

$frontendReport = Join-Path $docs 'test-report-frontend.txt'
$stamp | Out-File $frontendReport -Encoding utf8
Push-Location (Join-Path $root 'frontend')
npx vitest run --coverage --reporter=verbose 2>&1 | Out-File $frontendReport -Encoding utf8 -Append
Pop-Location

Write-Host "Reports written to $docs"