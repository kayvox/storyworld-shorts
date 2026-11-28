# Renders BridgeShort in 300-frame chunks (skips chunks already done), then joins them into out/tower/video.mp4.
# Safe to re-run after an interruption: finished chunks are kept.
$ErrorActionPreference = 'Continue'
Set-Location 'D:\ProjectZ\citicorp-short'
$env:TEMP = 'D:/remotion-tmp'; $env:TMP = 'D:/remotion-tmp'; $env:REMOTION_TMP = 'D:/remotion-tmp'
$total = 1574; $step = 200
$dir = 'out/tower/chunks'; New-Item -ItemType Directory -Force $dir | Out-Null
$log = 'out/tower/chunks.log'
$list = @()
for ($a = 0; $a -lt $total; $a += $step) {
  $b = [Math]::Min($a + $step, $total) - 1
  $f = "$dir/c_{0:D4}.mp4" -f $a
  $list += "file 'c_{0:D4}.mp4'" -f $a
  if (Test-Path "$f.done") { Add-Content $log "skip $a-$b"; continue }
  Add-Content $log "render $a-$b $(Get-Date -Format HH:mm:ss)"
  & npx remotion render src/index.ts BridgeShort $f --codec h264 --crf 17 --timeout=300000 --frames="$a-$b" --browser-executable "C:/Program Files/Google/Chrome/Application/chrome.exe" 2>&1 | Select-Object -Last 2 | Add-Content $log
  if ($LASTEXITCODE -eq 0 -and (Test-Path $f)) { New-Item "$f.done" -ItemType File -Force | Out-Null } else { Add-Content $log "FAILED $a-$b"; exit 1 }
}
$list | Set-Content -Encoding ascii "$dir/list.txt"
& ffmpeg -y -v error -f concat -safe 0 -i "$dir/list.txt" -c copy out/tower/video.mp4 2>&1 | Add-Content $log
Add-Content $log "ALL DONE $(Get-Date -Format HH:mm:ss)"
