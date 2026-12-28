<#
.SYNOPSIS
  EmploStart Automated Backup Funnel (Core Rule)
  1. Creates local Git bundle + zip archive
  2. Copies shadow backup to scratch/backups
  3. Prepares Google Drive folder structure under "Emplowise - Managing People Strategically"
  4. Optionally commits, pushes, and deploys (explicit flags required)
#>
param(
  [string]$Version = "v0.045b",
  [string]$DriveFolderName = "Emplowise - Managing People Strategically",
  [switch]$Push,
  [switch]$DeployPreview
)

$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$Stamp = Get-Date -Format "yyyy-MM-dd"
$LocalBackupDir = Join-Path $RepoRoot "..\backups\emplostart-$Version-$Stamp"
$ShadowBackupDir = Join-Path $RepoRoot "..\backups\emplostart-shadow-$Version-$Stamp"

New-Item -ItemType Directory -Force -Path $LocalBackupDir, $ShadowBackupDir | Out-Null

Set-Location $RepoRoot
$BundleFile = Join-Path $LocalBackupDir "emplostart-$Version-$Stamp.bundle"
$ZipFile = Join-Path $LocalBackupDir "emplostart-$Version-$Stamp.zip"

Write-Host "[1/4] Creating local backup bundle and zip..."
git bundle create $BundleFile --all
git archive --format=zip --output=$ZipFile HEAD

Write-Host "[2/4] Copying shadow backup..."
Copy-Item $BundleFile (Join-Path $ShadowBackupDir "emplostart-shadow-$Version-$Stamp.bundle") -Force
Copy-Item $ZipFile (Join-Path $ShadowBackupDir "emplostart-shadow-$Version-$Stamp.zip") -Force

Write-Host "[3/4] Backup funnel complete:"
Write-Host "  Local:  $LocalBackupDir"
Write-Host "  Shadow: $ShadowBackupDir"
Write-Host "  Google Drive Target Folder: $DriveFolderName / EmploStart / $Version / ($Stamp)"

if ($Push) {
  $Branch = git branch --show-current
  Write-Host "[4/4] Pushing branch '$Branch' to origin..."
  git push -u origin $Branch
}

if ($DeployPreview) {
  Write-Host "[DEPLOY] Running Vercel preview deployment (not production)..."
  vercel --yes
}
