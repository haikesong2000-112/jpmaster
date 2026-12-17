param(
    [string]$Workspace = "",
    [string]$Repo = "haikesong2000-112/jpmaster",
    [string]$Branch = "main",
    [string]$TokenFile = "",
    [switch]$DryRun,
    [switch]$Yes,
    [int]$TimeoutSec = 900,
    [switch]$NoPause
)

# Language Shushuzhe - auto release wrapper (ASCII only; messages come from scripts-auto.mjs)
# Security: token is read from env GITHUB_TOKEN or Windows Credential Manager (tools\set-token.ps1),
# scripts never overwrite themselves, and a confirmation is required before uploading.
$ErrorActionPreference = "Stop"
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }

$core = Join-Path $PSScriptRoot "scripts-auto.mjs"
if (-not (Test-Path -LiteralPath $core)) {
    Write-Host "scripts-auto.mjs not found next to this script: $PSScriptRoot"
    exit 1
}

if (-not $Workspace) {
    $parent = Split-Path $PSScriptRoot -Parent
    if (Test-Path -LiteralPath (Join-Path $parent "source")) {
        $Workspace = $parent
    } else {
        $Workspace = Join-Path ([Environment]::GetFolderPath("Desktop")) ([char]0x8BED + [char]0x8A00 + [char]0x9A9A + [char]0x8212 + [char]0x8005)
    }
}

if (-not $DryRun -and -not $Yes) {
    Write-Host ""
    Write-Host "About to upload local source to GitHub ($Repo / $Branch) and trigger a cloud build."
    Write-Host "Type YES (uppercase) to continue, anything else cancels:"
    $ans = Read-Host
    if ($ans -ne "YES") {
        Write-Host "Cancelled."
        exit 2
    }
}

$nodeExe = $null
$candidates = @()
if ($env:GITHUB_UPLOADER_NODE) { $candidates += $env:GITHUB_UPLOADER_NODE }
$candidates += (Join-Path $PSScriptRoot "runtime\node.exe")
$candidates += (Join-Path $PSScriptRoot "node.exe")
$candidates += (Join-Path (Split-Path $PSScriptRoot -Parent) "GitHub_Uploader\runtime\node.exe")
$candidates += (Join-Path ([Environment]::GetFolderPath("Desktop")) "GitHub_Uploader\runtime\node.exe")
foreach ($c in $candidates) {
    if ($c -and (Test-Path -LiteralPath $c)) { $nodeExe = $c; break }
}
if (-not $nodeExe) {
    $cmd = Get-Command node.exe -ErrorAction SilentlyContinue
    if ($cmd) { $nodeExe = $cmd.Source }
}
if (-not $nodeExe) {
    Write-Host "Node.js not found. Put portable node.exe into the tools folder or install Node.js 20+."
    exit 1
}

$nodeArgs = @($core, "release", "--workspace", $Workspace, "--repo", $Repo, "--branch", $Branch, "--timeout", "$TimeoutSec")
if ($TokenFile) { $nodeArgs += @("--token-file", $TokenFile) }
if ($DryRun) { $nodeArgs += "--dry-run" }

Write-Host "Workspace: $Workspace"
& $nodeExe @nodeArgs
$code = $LASTEXITCODE
if ($code -ne 0) { Write-Host "Exit code: $code" }
exit $code
