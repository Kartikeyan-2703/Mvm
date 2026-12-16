$ErrorActionPreference = 'Stop'

try {
  $raw = [Console]::In.ReadToEnd()
  if ([string]::IsNullOrWhiteSpace($raw)) {
    Write-Output '{}'
    exit 0
  }

  $payload = $raw | ConvertFrom-Json
  $cwd = if ($payload.cwd) { $payload.cwd } elseif ($payload.workspacePaths -and $payload.workspacePaths.Count -gt 0) { $payload.workspacePaths[0] } else { $null }
  $targetPath = $null
  if ($payload.toolCall -and $payload.toolCall.args -and $payload.toolCall.args.Path) {
    $targetPath = [string]$payload.toolCall.args.Path
  }

  if (-not $cwd -or -not $targetPath -or -not (Test-Path -LiteralPath $targetPath)) {
    Write-Output '{}'
    exit 0
  }

  $resolvedCwd = (Resolve-Path -LiteralPath $cwd).Path.TrimEnd('\')
  $resolvedTarget = (Resolve-Path -LiteralPath $targetPath).Path

  # Only act on files inside the workspace and outside .agents/ / node_modules/ / dist/
  if (-not $resolvedTarget.StartsWith($resolvedCwd + '\', [System.StringComparison]::OrdinalIgnoreCase)) {
    Write-Output '{}'
    exit 0
  }
  $relPath = $resolvedTarget.Substring($resolvedCwd.Length + 1)
  if ($relPath -match '^(\.agents|node_modules|dist)[\\/]') {
    Write-Output '{}'
    exit 0
  }

  $ext = [System.IO.Path]::GetExtension($resolvedTarget).ToLowerInvariant()
  $codeExts = @('.ts', '.tsx', '.js', '.jsx', '.css', '.html', '.json')
  if ($codeExts -contains $ext) {
    # Format only if local Prettier is already installed (never auto-install packages)
    $prettier = Join-Path $resolvedCwd 'node_modules\.bin\prettier.cmd'
    if (Test-Path -LiteralPath $prettier) {
      & $prettier --write $resolvedTarget *> $null
    }

    # Record dirty marker for this conversation so Stop hook verifies only when code/config changed
    if ($payload.conversationId) {
      $safeId = ([string]$payload.conversationId) -replace '[^a-zA-Z0-9_-]', '_'
      $flagPath = Join-Path $env:TEMP "mvm-agy-dirty-$safeId.flag"
      Set-Content -Path $flagPath -Value $relPath -Encoding UTF8 -ErrorAction SilentlyContinue
    }
  }
} catch {
  # Never break the agent loop on a non-critical post-edit hook error
}

Write-Output '{}'
exit 0
