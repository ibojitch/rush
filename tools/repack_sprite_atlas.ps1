param(
  [string]$Source = (Join-Path $PSScriptRoot "..\ibojigen_sprite_atlas.png"),
  [string]$Output = (Join-Path $PSScriptRoot "..\ibojigen_sprite_atlas.png")
)

# Revised atlases are prepared externally. Validate their fixed layout before
# copying an explicitly supplied source to the stable runtime filename.
$sourcePath = [IO.Path]::GetFullPath($Source)
$outputPath = [IO.Path]::GetFullPath($Output)
$cellWidth = 128
$cellHeight = 192
$expectedPopulatedCells = @(
  "0,0","1,0","2,0","3,0","4,0","5,0","6,0","7,0",
  "0,1","1,1","2,1","3,1","4,1","5,1","6,1","7,1",
  "0,2","1,2","2,2","3,2"
)

Add-Type -AssemblyName System.Drawing
$sourceImage = [Drawing.Bitmap]::FromFile($sourcePath)
try {
  if ($sourceImage.Width -ne 1024 -or $sourceImage.Height -ne 576) {
    throw "Expected a 1024x576 atlas, got $($sourceImage.Width)x$($sourceImage.Height)."
  }

  foreach ($cell in $expectedPopulatedCells) {
    $column,$row = $cell.Split(',') | ForEach-Object { [int]$_ }
    $hasOpaquePixel = $false
    for ($y = 0; $y -lt $cellHeight -and -not $hasOpaquePixel; $y++) {
      for ($x = 0; $x -lt $cellWidth; $x++) {
        if ($sourceImage.GetPixel($column*$cellWidth+$x,$row*$cellHeight+$y).A -gt 0) {
          $hasOpaquePixel = $true
          break
        }
      }
    }
    if (-not $hasOpaquePixel) { throw "Expected populated atlas cell column $($column+1), row $($row+1)." }
  }
} finally {
  $sourceImage.Dispose()
}

if ($sourcePath -ne $outputPath) {
  Copy-Item -LiteralPath $sourcePath -Destination $outputPath -Force
}
Write-Output "Validated $sourcePath (1024x576, cell/pitch 128x192, 20 populated sprites)."
