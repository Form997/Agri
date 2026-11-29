param([int]$Port = 8765, [switch]$OpenBrowser)
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$dataDir = Join-Path $root 'du-lieu'
$trainDir = Join-Path $dataDir 'mau-huan-luyen'
$modelDir = Join-Path $dataDir 'mo-hinh-da-luu'
$catDir   = Join-Path $dataDir 'danh-muc'
$pinFile  = Join-Path $dataDir 'ma-pin-quan-tri.txt'

foreach ($d in @($dataDir, $trainDir, $modelDir, $catDir)) {
  if (!(Test-Path $d)) { New-Item -ItemType Directory -Path $d -Force | Out-Null }
}

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$utf8Bom   = New-Object System.Text.UTF8Encoding($true)

if (!(Test-Path $pinFile)) {
  [System.IO.File]::WriteAllText($pinFile, '1234', $utf8NoBom)
}

# Đảm bảo các file CSV có UTF-8 BOM để mở bằng Excel trên Windows không lỗi font tiếng Việt
Get-ChildItem -Path $dataDir -Recurse -Filter '*.csv' -ErrorAction SilentlyContinue | ForEach-Object {
  $b = [System.IO.File]::ReadAllBytes($_.FullName)
  if ($b.Length -lt 3 -or $b[0] -ne 0xEF -or $b[1] -ne 0xBB -or $b[2] -ne 0xBF) {
    $txt = $utf8NoBom.GetString($b)
    [System.IO.File]::WriteAllText($_.FullName, $txt, $utf8Bom)
  }
}

function Safe-Name([string]$name, [string]$ext) {
  if ([string]::IsNullOrWhiteSpace($name)) { return $null }
  $clean = [System.IO.Path]::GetFileName($name.Trim()) -replace '[\\/:*?"<>|]', '-'
  if (!$clean.ToLower().EndsWith($ext)) { $clean += $ext }
  return $clean
}

function Send-Json($res, $obj, [int]$code = 200) {
  $res.StatusCode = $code
  $res.ContentType = 'application/json; charset=utf-8'
  $json = ConvertTo-Json $obj -Depth 8 -Compress
  $bytes = $utf8NoBom.GetBytes($json)
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
}

function Read-Body($req) {
  $sr = New-Object System.IO.StreamReader($req.InputStream, $utf8NoBom)
  $txt = $sr.ReadToEnd()
  $sr.Close()
  return $txt
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Output "READY on http://localhost:$Port/ (data: $dataDir)"

if ($OpenBrowser) {
  Start-Process "http://localhost:$Port/"
}

while ($listener.IsListening) {
  try {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response
    $res.Headers.Add('Cache-Control', 'no-store')
    $p = $req.Url.AbsolutePath

    if ($p -eq '/api/info') {
      $ds = @(Get-ChildItem -Path $trainDir -Filter '*.csv' | Sort-Object Name | ForEach-Object {
        $lines = @([System.IO.File]::ReadAllLines($_.FullName, $utf8NoBom) | Where-Object { $_.Trim() -ne '' })
        $rows = [Math]::Max(0, $lines.Count - 1)
        @{ name = $_.Name; rows = $rows; sizeKb = [Math]::Round($_.Length / 1KB, 1); updated = $_.LastWriteTime.ToString('dd/MM HH:mm') }
      })
      $ms = @(Get-ChildItem -Path $modelDir -Filter '*.json' | Sort-Object LastWriteTime -Descending | ForEach-Object {
        @{ name = $_.Name; sizeKb = [Math]::Round($_.Length / 1KB, 1); updated = $_.LastWriteTime.ToString('dd/MM HH:mm') }
      })
      Send-Json $res @{ ok = $true; dataDir = $dataDir; trainDir = $trainDir; modelDir = $modelDir; datasets = $ds; models = $ms }
    }
    elseif ($p -eq '/api/catalog') {
      $cropsCsv = Join-Path $catDir 'cay-trong.csv'
      $symsCsv  = Join-Path $catDir 'trieu-chung.csv'
      Send-Json $res @{
        ok = $true
        crops = if (Test-Path $cropsCsv) { [System.IO.File]::ReadAllText($cropsCsv, $utf8NoBom) } else { '' }
        symptoms = if (Test-Path $symsCsv) { [System.IO.File]::ReadAllText($symsCsv, $utf8NoBom) } else { '' }
      }
    }
    elseif ($p -eq '/api/dataset') {
      $rawName = $req.QueryString['name']
      if ($req.HttpMethod -eq 'GET') {
        if ($rawName -eq '*ALL*') {
          $files = @(Get-ChildItem -Path $trainDir -Filter '*.csv' | Sort-Object Name)
          $allRows = New-Object System.Collections.Generic.List[string]
          $allRows.Add('ma_cay,cac_trieu_chung,ma_benh,ghi_chu,tep_nguon')
          foreach ($f in $files) {
            $ls = [System.IO.File]::ReadAllLines($f.FullName, $utf8NoBom)
            for ($i = 1; $i -lt $ls.Length; $i++) {
              if ($ls[$i].Trim() -ne '') { $allRows.Add($ls[$i] + ',' + $f.Name) }
            }
          }
          Send-Json $res @{ ok = $true; name = '*ALL*'; content = ($allRows -join "`n") }
        } else {
          $fn = Safe-Name $rawName '.csv'
          $fp = if ($fn) { Join-Path $trainDir $fn } else { $null }
          if ($fp -and (Test-Path $fp -PathType Leaf)) {
            Send-Json $res @{ ok = $true; name = $fn; content = [System.IO.File]::ReadAllText($fp, $utf8NoBom) }
          } else { Send-Json $res @{ ok = $false; error = 'Không tìm thấy file CSV' } 404 }
        }
      }
      elseif ($req.HttpMethod -eq 'POST') {
        $fn = Safe-Name $rawName '.csv'
        if (!$fn) { Send-Json $res @{ ok = $false; error = 'Tên file không hợp lệ' } 400 }
        else {
          $body = Read-Body $req
          $fp = Join-Path $trainDir $fn
          [System.IO.File]::WriteAllText($fp, $body, $utf8Bom)
          Send-Json $res @{ ok = $true; name = $fn; path = $fp }
        }
      }
      elseif ($req.HttpMethod -eq 'DELETE') {
        $fn = Safe-Name $rawName '.csv'
        $fp = if ($fn) { Join-Path $trainDir $fn } else { $null }
        if ($fp -and (Test-Path $fp -PathType Leaf)) { Remove-Item $fp -Force; Send-Json $res @{ ok = $true } }
        else { Send-Json $res @{ ok = $false; error = 'Không tìm thấy file' } 404 }
      }
    }
    elseif ($p -eq '/api/model') {
      $fn = Safe-Name $req.QueryString['name'] '.json'
      $fp = if ($fn) { Join-Path $modelDir $fn } else { $null }
      if ($req.HttpMethod -eq 'GET') {
        if ($fp -and (Test-Path $fp -PathType Leaf)) {
          $bytes = [System.IO.File]::ReadAllBytes($fp)
          $res.ContentType = 'application/json; charset=utf-8'
          $res.ContentLength64 = $bytes.Length
          $res.OutputStream.Write($bytes, 0, $bytes.Length)
        } else { Send-Json $res @{ ok = $false; error = 'Không tìm thấy mô hình' } 404 }
      }
      elseif ($req.HttpMethod -eq 'POST') {
        if (!$fn) { Send-Json $res @{ ok = $false; error = 'Tên file không hợp lệ' } 400 }
        else {
          $body = Read-Body $req
          [System.IO.File]::WriteAllText($fp, $body, $utf8NoBom)
          Send-Json $res @{ ok = $true; name = $fn; path = $fp }
        }
      }
      elseif ($req.HttpMethod -eq 'DELETE') {
        if ($fp -and (Test-Path $fp -PathType Leaf)) { Remove-Item $fp -Force; Send-Json $res @{ ok = $true } }
        else { Send-Json $res @{ ok = $false; error = 'Không tìm thấy file' } 404 }
      }
    }
    elseif ($p -eq '/api/auth' -and $req.HttpMethod -eq 'POST') {
      $bodyObj = Read-Body $req | ConvertFrom-Json
      $curPin = ([System.IO.File]::ReadAllText($pinFile, $utf8NoBom)).Trim()
      if ($bodyObj.action -eq 'verify') {
        Send-Json $res @{ ok = ([string]$bodyObj.pin -eq $curPin) }
      }
      elseif ($bodyObj.action -eq 'change') {
        if ([string]$bodyObj.oldPin -ne $curPin) {
          Send-Json $res @{ ok = $false; error = 'Mã PIN hiện tại không đúng' } 403
        } elseif ([string]::IsNullOrWhiteSpace($bodyObj.newPin)) {
          Send-Json $res @{ ok = $false; error = 'Mã PIN mới không được để trống' } 400
        } else {
          [System.IO.File]::WriteAllText($pinFile, ([string]$bodyObj.newPin).Trim(), $utf8NoBom)
          Send-Json $res @{ ok = $true }
        }
      }
    }
    elseif ($p -eq '/api/open-folder' -and $req.HttpMethod -eq 'POST') {
      $sub = $req.QueryString['sub']
      $target = switch ($sub) {
        'train' { $trainDir }
        'model' { $modelDir }
        'cat'   { $catDir }
        default { $dataDir }
      }
      Start-Process explorer.exe -ArgumentList "`"$target`""
      Send-Json $res @{ ok = $true; opened = $target }
    }
    else {
      $rel = $p.TrimStart('/')
      if ([string]::IsNullOrEmpty($rel)) { $rel = 'index.html' }
      $path = Join-Path $root ($rel -replace '/', '\')
      $fullRoot = [System.IO.Path]::GetFullPath($root)
      $fullData = [System.IO.Path]::GetFullPath($dataDir)
      $fullPath = [System.IO.Path]::GetFullPath($path)
      if ($fullPath.StartsWith($fullRoot) -and !$fullPath.StartsWith($fullData) -and $rel -ne 'server.ps1' -and (Test-Path $fullPath -PathType Leaf)) {
        $ext = [System.IO.Path]::GetExtension($fullPath).ToLower()
        $res.ContentType = switch ($ext) {
          '.html' { 'text/html; charset=utf-8' }
          '.css'  { 'text/css; charset=utf-8' }
          '.js'   { 'application/javascript; charset=utf-8' }
          '.json' { 'application/json; charset=utf-8' }
          '.csv'  { 'text/csv; charset=utf-8' }
          default { 'application/octet-stream' }
        }
        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        $res.ContentLength64 = $bytes.Length
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $res.StatusCode = 404
      }
    }
    $res.Close()
  } catch {
    try { $ctx.Response.StatusCode = 500; $ctx.Response.Close() } catch {}
  }
}
