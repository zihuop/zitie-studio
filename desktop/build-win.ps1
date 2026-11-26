# 在 Windows 10/11 上打 exe 安装包。结束时列出产物绝对路径与大小。
# 前置（只做一次，每步装完重开 PowerShell 再跑本脚本）：
#   1. C++ 工具链（MSVC + Windows SDK）  https://aka.ms/vs/17/release/vs_buildtools.exe
#      安装时只勾「使用 C++ 的桌面开发」
#   2. Rust                              https://win.rustup.rs/x86_64  （保存为 rustup-init.exe，一路回车选 msvc）
#   3. Node.js LTS                       https://nodejs.org/dist/latest-v22.x/  （node-v22.x-x64.msi）
#   4. WebView2：Win11 自带；Win10 多数随 Edge 更新已装（本脚本会检查）
# 详见 README.md 第五节「不想用 winget：手动下载安装」。
$ErrorActionPreference = 'Continue'
Set-Location $PSScriptRoot

$missing = @()
foreach ($c in 'node', 'cargo') {
  if (-not (Get-Command $c -ErrorAction SilentlyContinue)) { $missing += $c }
}

# Build Tools 不会把 cl.exe 放进 PATH，用 vswhere 查有没有装 C++ 工作负载
$pf86 = ${env:ProgramFiles(x86)}
$vswhere = if ($pf86) { Join-Path $pf86 'Microsoft Visual Studio\Installer\vswhere.exe' } else { '' }
$hasMsvc = $false
if ($vswhere -and (Test-Path $vswhere)) {
  $found = & $vswhere -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
  $hasMsvc = [bool]$found
} else {
  $hasMsvc = Test-Path 'C:\BuildTools\VC\Auxiliary\Build\vcvars64.bat'
}
if (-not $hasMsvc) { $missing += 'MSVC (C++ 生成工具)' }

if ($missing.Count) {
  Write-Host ('缺少：' + ($missing -join '、')) -ForegroundColor Red
  Write-Host '  node / cargo -> 装完重开 PowerShell；MSVC -> 跑 vs_BuildTools.exe 勾「使用 C++ 的桌面开发」'
  Write-Host '  详细直链与验证命令见 README.md 第五节。'
  exit 1
}

Write-Host ('node   ' + (node -v)) -ForegroundColor Green
Write-Host ('cargo  ' + (cargo -V)) -ForegroundColor Green

# 目标机器缺 WebView2 时，安装程序会联网下载运行时（Win11 不会走到这一步）
$wv = 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-BBEE-0E7C4137CA4A}'
if (Test-Path $wv) {
  Write-Host 'WebView2 运行时：已安装' -ForegroundColor Green
} else {
  Write-Host 'WebView2 运行时：本机没查到 —— 打出来的包在别人机器上首次安装会联网下载它' -ForegroundColor Yellow
}

npm install --no-audit --no-fund
if ($LASTEXITCODE) { Write-Host 'npm install 失败，检查网络后重跑本脚本' -ForegroundColor Red; exit 1 }
npm run build:win
if ($LASTEXITCODE) { Write-Host "打包失败（exit $LASTEXITCODE），把上面最后 20 行报错发回来" -ForegroundColor Red; exit 1 }

Write-Host ''
Write-Host '产物（发这个 exe）：' -ForegroundColor Green
Get-ChildItem src-tauri\target\release\bundle\nsis -Filter *.exe -ErrorAction SilentlyContinue |
  ForEach-Object { Write-Host ('  ' + $_.FullName + '   ' + [math]::Round($_.Length / 1MB, 1) + 'MB') }
$portable = Join-Path (Get-Location) 'src-tauri\target\release\zitie-studio.exe'
if (Test-Path $portable) {
  Write-Host '免安装单文件（可选）：' -ForegroundColor Green
  Write-Host ('  ' + $portable)
}
