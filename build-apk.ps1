param([switch]$DebugBuild)
$ErrorActionPreference='Stop'

$root=Split-Path -Parent $MyInvocation.MyCommand.Path
$www=Join-Path $root 'www'

Write-Host 'Menyiapkan aset web untuk Android...'
if(Test-Path $www){Remove-Item -Path $www -Recurse -Force}
New-Item -ItemType Directory -Force -Path $www | Out-Null
Copy-Item -Path (Join-Path $root 'index.html') -Destination $www -Force
Copy-Item -Path (Join-Path $root 'style.css') -Destination $www -Force
Copy-Item -Path (Join-Path $root 'sw.js') -Destination $www -Force
Copy-Item -Path (Join-Path $root 'manifest.json') -Destination $www -Force
Copy-Item -Path (Join-Path $root 'gcal-callback.html') -Destination $www -Force
Copy-Item -Path (Join-Path $root 'js') -Destination $www -Recurse -Force
Copy-Item -Path (Join-Path $root 'assets') -Destination $www -Recurse -Force
Remove-Item -Path (Join-Path $www 'assets/.gitkeep') -Force -ErrorAction SilentlyContinue

if(-not $DebugBuild){
  $ksProps=Join-Path $root 'android\keystore.properties'
  if(-not (Test-Path $ksProps)){throw "File keystore.properties tidak ditemukan: $ksProps"}
  $storeFileLine=Get-Content $ksProps | Where-Object { $_ -match '^\s*storeFile\s*=' } | Select-Object -First 1
  if(-not $storeFileLine){throw "Entry storeFile tidak ditemukan di $ksProps"}
  $storeFilePath=($storeFileLine -replace '^\s*storeFile\s*=\s*','').Trim().Replace('/','\')
  if(-not [System.IO.Path]::IsPathRooted($storeFilePath)){
    $storeFilePath=Join-Path (Join-Path $root 'android\app') $storeFilePath
  }
  if(-not (Test-Path $storeFilePath)){throw "File keystore (.jks) tidak ditemukan: $storeFilePath"}
}

Push-Location $root
try{
  Write-Host 'Menjalankan Capacitor sync...'
  & npx.cmd cap sync android
  if($LASTEXITCODE -ne 0){throw "Capacitor sync gagal dengan kode $LASTEXITCODE."}

  if($DebugBuild){
    Write-Host 'Membangun APK debug...'
  }else{
    Write-Host 'Membangun APK release...'
  }
  Push-Location (Join-Path $root 'android')
  try{
    if($DebugBuild){
      & .\gradlew.bat assembleDebug
    }else{
      & .\gradlew.bat assembleRelease
    }
    if($LASTEXITCODE -ne 0){throw "Build APK gagal dengan kode $LASTEXITCODE."}
  }finally{
    Pop-Location
  }
}finally{
  Pop-Location
}

if($DebugBuild){
  $apk=Join-Path $root 'android\app\build\outputs\apk\debug\app-debug.apk'
  if(-not (Test-Path $apk)){throw "APK tidak ditemukan: $apk"}
  Write-Host "APK debug tersedia di: $apk" -ForegroundColor Green
}else{
  $apk=Join-Path $root 'android\app\build\outputs\apk\release\app-release.apk'
  if(-not (Test-Path $apk)){throw "APK release signed tidak ditemukan: $apk"}
  $sizeMb=[Math]::Round((Get-Item $apk).Length / 1MB, 2)
  Write-Host "APK release tersedia di: $apk ($sizeMb MB)" -ForegroundColor Green
}
