$ErrorActionPreference = 'Stop'

try {
  $raw = [Console]::In.ReadToEnd()
  if ([string]::IsNullOrWhiteSpace($raw)) {
    Write-Output '{}'
    exit 0
  }

  $payload = $raw | ConvertFrom-Json

  # Prevent infinite continuation loops and skip non-normal terminations
  if ($payload.continuationActive -eq $true -or $payload.terminationReason -ne 'NO_TOOL_CALL') {
    Write-Output '{}'
    exit 0
  }

  $cwd = if ($payload.cwd) { $payload.cwd } elseif ($payload.workspacePaths -and $payload.workspacePaths.Count -gt 0) { $payload.workspacePaths[0] } else { $null }
  if (-not $cwd -or -not (Test-Path -LiteralPath $cwd)) {
    Write-Output '{}'
    exit 0
  }

  $safeId = if ($payload.conversationId) { ([string]$payload.conversationId) -replace '[^a-zA-Z0-9_-]', '_' } else { 'default' }
  $flagPath = Join-Path $env:TEMP "mvm-agy-dirty-$safeId.flag"
  if (-not (Test-Path -LiteralPath $flagPath)) {
    Write-Output '{}'
    exit 0
  }

  # Consume flag once before running checks
  Remove-Item -LiteralPath $flagPath -Force -ErrorAction SilentlyContinue

  Push-Location -LiteralPath $cwd
  try {
    $pkgPath = Join-Path $cwd 'package.json'
    if (-not (Test-Path -LiteralPath $pkgPath)) {
      Write-Output '{}'
      exit 0
    }
    $pkg = Get-Content -LiteralPath $pkgPath -Raw | ConvertFrom-Json

    # 1. Lint check (actual script: oxlint)
    if ($pkg.scripts -and $pkg.scripts.lint) {
      $lintOut = (& npm run lint 2>&1 | Out-String).Trim()
      if ($LASTEXITCODE -ne 0) {
        $summary = ($lintOut -split "`r?`n" | Select-Object -Last 12) -join "`n"
        @{
          decision = 'continue'
          reason   = "Stop verification failed on 'npm run lint'. Fix the lint error before finishing:`n$summary"
        } | ConvertTo-Json -Compress
        exit 0
      }
    }

    # 2. Test check (only if scripts.test is configured in package.json)
    if ($pkg.scripts -and $pkg.scripts.test) {
      $testOut = (& npm test 2>&1 | Out-String).Trim()
      if ($LASTEXITCODE -ne 0) {
        $summary = ($testOut -split "`r?`n" | Select-Object -Last 12) -join "`n"
        @{
          decision = 'continue'
          reason   = "Stop verification failed on 'npm test'. Fix the failing test before finishing:`n$summary"
        } | ConvertTo-Json -Compress
        exit 0
      }
    }

    # 3. Production build check (actual script: tsc -b && vite build)
    if ($pkg.scripts -and $pkg.scripts.build) {
      $buildOut = (& npm run build 2>&1 | Out-String).Trim()
      if ($LASTEXITCODE -ne 0) {
        $summary = ($buildOut -split "`r?`n" | Select-Object -Last 12) -join "`n"
        @{
          decision = 'continue'
          reason   = "Stop verification failed on 'npm run build'. Fix the TypeScript or Vite build error before finishing:`n$summary"
        } | ConvertTo-Json -Compress
        exit 0
      }
    }
  } finally {
    Pop-Location
  }
} catch {
  # Do not block agent termination if hook script hits an unexpected runtime issue
}

Write-Output '{}'
exit 0
