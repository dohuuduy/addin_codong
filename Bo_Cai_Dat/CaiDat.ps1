<#
  DHD Check-in – cài add-in lên máy này (không cần quyền Administrator, không cần thư mục chia sẻ).
  Chép nguyên thư mục Bo_Cai_Dat sang máy khác rồi bấm đúp CaiDat.cmd.
    CaiDat.cmd      → cài / cập nhật
    GoCaiDat.cmd    → gỡ
#>
param([switch]$Go)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$src = Join-Path $here 'manifest.xml'
if (-not (Test-Path $src)) { Write-Host "Không thấy manifest.xml cạnh CaiDat.cmd." -ForegroundColor Red; exit 1 }

[xml]$mf = [IO.File]::ReadAllText($src, [Text.Encoding]::UTF8)
$id = $mf.OfficeApp.Id
$ver = $mf.OfficeApp.Version
$url = $mf.OfficeApp.DefaultSettings.SourceLocation.DefaultValue

$dir = Join-Path $env:USERPROFILE 'DHD_Addin'
$dst = Join-Path $dir 'manifest.xml'
$devKey = 'HKCU:\Software\Microsoft\Office\16.0\WEF\Developer'
$catKey = "HKCU:\Software\Microsoft\Office\16.0\WEF\TrustedCatalogs\{$id}"
$wef = Join-Path $env:LOCALAPPDATA 'Microsoft\Office\16.0\Wef'
$excelOn = [bool](Get-Process EXCEL -ErrorAction SilentlyContinue)

Write-Host "DHD Check-in  (Id $id, phiên bản $ver)" -ForegroundColor Cyan
if ($excelOn) { Write-Host "! Excel đang mở – cài xong hãy ĐÓNG HẾT Excel rồi mở lại." -ForegroundColor Yellow }

if ($Go) {
  if (Test-Path $devKey) { Remove-ItemProperty -Path $devKey -Name $id -ErrorAction SilentlyContinue }
  if (Test-Path $dir) { Remove-Item $dir -Recurse -Force }
  Write-Host "Đã gỡ add-in DHD Check-in khỏi máy này." -ForegroundColor Green
  exit 0
}

# 1) Chép manifest vào hồ sơ người dùng
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Copy-Item $src $dst -Force

# 2) Đăng ký với Office (Excel tự nạp add-in mỗi lần khởi động)
if (-not (Test-Path $devKey)) { New-Item -Path $devKey | Out-Null }
New-ItemProperty -Path $devKey -Name $id -Value $dst -PropertyType String -Force | Out-Null

# 3) Bỏ cách cài cũ qua thư mục chia sẻ (nếu có) để không bị hiện 2 lần
if (Test-Path $catKey) { Remove-Item $catKey -Recurse -Force; Write-Host "  Đã bỏ cách cài cũ (Trusted Catalog)." }

# 4) Xoá bộ nhớ đệm add-in để Excel lấy bản mới
if (-not $excelOn -and (Test-Path $wef)) {
  Get-ChildItem $wef -Force -ErrorAction SilentlyContinue | ForEach-Object { try { Remove-Item $_.FullName -Recurse -Force -ErrorAction Stop } catch { } }
}

# 5) Kiểm tra mạng tới trang add-in
try {
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $r = Invoke-WebRequest -Uri ($url -replace '\?.*$', '') -UseBasicParsing -TimeoutSec 15
  Write-Host "  Kết nối tới trang add-in: OK" -ForegroundColor Green
} catch {
  Write-Host "  ! Chưa kết nối được $url – máy cần Internet để add-in chạy." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "ĐÃ CÀI XONG." -ForegroundColor Green
Write-Host "Mở Excel → tab 'ĐHĐCĐ' trên Ribbon (Bảng điều khiển / Check-in / Kiểm phiếu)."
Write-Host "Nếu chưa thấy tab: Insert → My Add-ins → DEVELOPER ADD-INS → DHD Check-in."
