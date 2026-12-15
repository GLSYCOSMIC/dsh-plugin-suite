param(
  [Parameter(Mandatory = $true)][string]$OutDir,
  [string]$DshHome = "",
  [switch]$IncludeLegacyPlugin
)

$ErrorActionPreference = "Stop"
if (-not $DshHome) {
  if ($env:DSH_HOME) { $DshHome = $env:DSH_HOME } else { $DshHome = Join-Path $env:USERPROFILE ".dsh" }
}
$repo = Split-Path -Parent $PSScriptRoot
$workspace = Split-Path -Parent $repo
$fullOut = [System.IO.Path]::GetFullPath($OutDir)
New-Item -ItemType Directory -Force -Path $fullOut | Out-Null
$dest = Join-Path $fullOut ("dsh-personal-" + (Get-Date -Format "yyyyMMdd-HHmmss"))
New-Item -ItemType Directory -Force -Path $dest | Out-Null
$copied = New-Object System.Collections.Generic.List[string]

function Copy-Entry([string]$source, [string]$relativeParent) {
  if (-not (Test-Path -LiteralPath $source)) { return }
  $parentDir = Join-Path $dest $relativeParent
  New-Item -ItemType Directory -Force -Path $parentDir | Out-Null
  $item = Get-Item -LiteralPath $source
  if ($item.PSIsContainer) {
    $targetDir = Join-Path $parentDir $item.Name
    New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
    Get-ChildItem -LiteralPath $source -Force | ForEach-Object {
      Copy-Item -LiteralPath $_.FullName -Destination $targetDir -Recurse -Force
    }
  } else {
    Copy-Item -LiteralPath $source -Destination $parentDir -Force
  }
  $script:copied.Add($source)
}

Copy-Entry (Join-Path $DshHome "plugin-data\balance-usage") "dsh-home\plugin-data"
Copy-Entry (Join-Path $DshHome "memory.md") "dsh-home"
Copy-Entry (Join-Path $DshHome "skills") "dsh-home"
Copy-Entry (Join-Path $workspace "tools") "workspace"
if ($IncludeLegacyPlugin) {
  Copy-Entry (Join-Path $DshHome "profiles\desktop\created-plugins") "dsh-home\profiles\desktop"
}

$notes = @(
  "DSH personal files exported by tools/export-personal.ps1",
  "Created: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')",
  "DSH home: $DshHome",
  "",
  "Copied:",
  ($copied | ForEach-Object { "  - " + $_ }),
  "",
  "Restore: copy the contents of dsh-home\\plugin-data\\balance-usage over the new DSH home's plugin-data\\balance-usage,",
  "copy dsh-home\\memory.md and dsh-home\\skills as needed, and copy workspace\\tools into the new workspace's tools folder.",
  "Credentials (DeepSeek API key/login, Feishu auth) are NOT included and must be entered again.",
  "Sessions and attachments live in the DSH sessions directory (for example D:\\dsh-data) and are not copied here.",
  "Nothing was deleted or changed in the source locations."
) -join [Environment]::NewLine
Set-Content -LiteralPath (Join-Path $dest "README.txt") -Value $notes -Encoding UTF8

Write-Output ("Exported {0} item(s) to: {1}" -f $copied.Count, $dest)
$copied | ForEach-Object { Write-Output ("  " + $_) }
Write-Output "This script only copies; it never deletes or modifies the source files."
