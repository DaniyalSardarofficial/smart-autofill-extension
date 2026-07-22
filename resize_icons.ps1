Add-Type -AssemblyName System.Drawing

# Determine directories relative to script path
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Definition
$src = Join-Path $scriptPath "public/icons/icon128.png"  # Default source file
$outDir = Join-Path $scriptPath "public/icons"

if (-not (Test-Path $src)) {
    Write-Warning "Source icon not found at $src. Please place a baseline icon128.png in $outDir to resize."
    exit
}

New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$sizes = @(16, 32, 48, 128)
$orig = [System.Drawing.Image]::FromFile($src)

foreach ($size in $sizes) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.DrawImage($orig, 0, 0, $size, $size)
    $g.Dispose()
    $outPath = Join-Path $outDir "icon$size.png"
    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "Saved $outPath"
}

$orig.Dispose()
Write-Host "All icons generated successfully!"
