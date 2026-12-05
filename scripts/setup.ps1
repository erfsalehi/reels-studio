# One-time setup for the Animation Studio. Safe to re-run (each step skips what's already there).
#   powershell -ExecutionPolicy Bypass -File scripts\setup.ps1            # everything
#   powershell -ExecutionPolicy Bypass -File scripts\setup.ps1 -SkipApps  # skills + deps only
param([switch]$SkipApps)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Vendor = Join-Path $Root "vendor"
$Skills = Join-Path $Root ".claude\skills"
New-Item -ItemType Directory -Force $Vendor, $Skills | Out-Null

function Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }

function Winget-Install($id) {
    # --source winget: skips the Microsoft Store source, which fails on some machines (cert errors).
    winget install --id=$id -e --source winget --accept-source-agreements --accept-package-agreements
    # -1978335189 = "already installed / no newer version": fine.
    if ($LASTEXITCODE -ne 0 -and $LASTEXITCODE -ne -1978335189) { throw "winget install $id failed (exit $LASTEXITCODE)" }
}
function Refresh-Path {
    $env:Path = [Environment]::GetEnvironmentVariable("Path", "User") + ";" + [Environment]::GetEnvironmentVariable("Path", "Machine") + ";$HOME\.local\bin"
}

if (-not $SkipApps) {
    Step "uv (runs the Blender MCP server)"
    if (-not (Get-Command uvx -ErrorAction SilentlyContinue)) { Winget-Install "astral-sh.uv"; Refresh-Path }
    if (-not (Get-Command uvx -ErrorAction SilentlyContinue)) { throw "uvx still not on PATH after install" }
    Write-Host "uvx: $((Get-Command uvx).Source)"

    Step "Blender 5.3 (blender-skills needs 5.2 LTS or newer)"
    $blender = Get-ChildItem "C:\Program Files\Blender Foundation" -Filter blender.exe -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $blender) { Winget-Install "BlenderFoundation.Blender"; Refresh-Path }
    $blender = Get-ChildItem "C:\Program Files\Blender Foundation" -Filter blender.exe -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $blender) { throw "Blender not found after install" }
    Write-Host "blender: $($blender.FullName)"

    Step "Blender MCP add-on (installs + enables it in Blender; Claude Code reads .mcp.json)"
    # A fresh Blender has no user addons folder until first launch, so create it and point the installer at it.
    $ver = Split-Path (Split-Path $blender.FullName -Parent) -Leaf   # "Blender 5.3"
    $addons = Join-Path $env:APPDATA ("Blender Foundation\Blender\{0}\scripts\addons" -f $ver.Replace("Blender ", ""))
    New-Item -ItemType Directory -Force $addons | Out-Null
    $env:BLENDERMCP_ADDONS_DIR = $addons
    uvx mcp-for-blender@2.5.0 install-addon
    if ($LASTEXITCODE -ne 0) { throw "add-on install failed (exit $LASTEXITCODE)" }
    & $blender.FullName -b --factory-startup --python-expr "import bpy; bpy.ops.preferences.addon_enable(module='blender_mcp'); bpy.ops.wm.save_userpref()" | Out-Null
    Write-Host "add-on enabled in $ver"
}

function Sync-Repo($url, $dir) {
    if (Test-Path (Join-Path $dir ".git")) { git -C $dir pull --ff-only --quiet }
    else { git clone --depth 1 --quiet $url $dir }
}

Step "Skill packs -> .claude/skills"
Sync-Repo "https://github.com/EL4CTEO/blender-skills" (Join-Path $Vendor "blender-skills")
Sync-Repo "https://github.com/achimala/dream-loop"   (Join-Path $Vendor "dream-loop")
Sync-Repo "https://github.com/remotion-dev/skills"   (Join-Path $Vendor "remotion-skills")

Get-ChildItem (Join-Path $Vendor "blender-skills\skills") -Directory | ForEach-Object {
    Copy-Item $_.FullName (Join-Path $Skills $_.Name) -Recurse -Force
}
Get-ChildItem (Join-Path $Vendor "remotion-skills\skills") -Directory | ForEach-Object {
    Copy-Item $_.FullName (Join-Path $Skills $_.Name) -Recurse -Force
}
$dl = Join-Path $Skills "dream-loop"
New-Item -ItemType Directory -Force $dl | Out-Null
Get-ChildItem (Join-Path $Vendor "dream-loop") -Exclude ".git", "assets" | Copy-Item -Destination $dl -Recurse -Force
Write-Host ("{0} skills installed" -f (Get-ChildItem $Skills -Directory).Count)

Step "Studio Python venv (.venv) for the Hunyuan3D wrapper - kept separate so it can't break global packages"
Refresh-Path
$venvPy = Join-Path $Root ".venv\Scripts\python.exe"
if (-not (Test-Path $venvPy)) { uv venv (Join-Path $Root ".venv") --python 3.12 -q }
uv pip install --python $venvPy -q gradio_client
if ($LASTEXITCODE -ne 0) { throw "venv package install failed" }

Step "Node project (reel CLI + Remotion compositor)"
Push-Location $Root; npm ci --no-fund --no-audit; Pop-Location
if ($LASTEXITCODE -ne 0) { throw "npm ci failed (Node.js 22+ is required)" }

Step ".env"
$envFile = Join-Path $Root ".env"
if (-not (Test-Path $envFile)) { Copy-Item (Join-Path $Root ".env.example") $envFile; Write-Host "created .env - add your keys" }
else { Write-Host ".env exists" }

Write-Host "`nDone. Open Blender (the MCP add-on starts its server automatically), then restart Claude Code in this folder." -ForegroundColor Green
