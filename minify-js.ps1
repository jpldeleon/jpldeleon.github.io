
$source = "assets/js"
$output = "assets/js/min"

# Create output directory if missing
New-Item -ItemType Directory -Force -Path $output | Out-Null

# Find all JavaScript files, excluding the min directory
$files = Get-ChildItem $source -Filter "*.js" -File

foreach ($file in $files) {
    $destination = Join-Path $output ($file.BaseName + ".min.js")

    npx esbuild $file.FullName `
        --minify `
        --outfile=$destination

    if ($LASTEXITCODE -ne 0) {
        Write-Host "FAILED: $($file.Name)" -ForegroundColor Red
        exit 1
    }

    Write-Host "Minified: $($file.Name)" -ForegroundColor Green
}

Write-Host "`nAll JavaScript files processed!" -ForegroundColor Cyan
