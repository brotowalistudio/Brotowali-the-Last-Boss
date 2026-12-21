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

Push-Location $root
try{
  Write-Host 'Menjalankan Capacitor sync...'
  & npx.cmd cap sync android
  if($LASTEXITCODE -ne 0){throw "Capacitor sync gagal dengan kode $LASTEXITCODE."}

  Write-Host 'Membangun APK debug...'
  Push-Location (Join-Path $root 'android')
  try{
    & .\gradlew.bat assembleDebug
    if($LASTEXITCODE -ne 0){throw "Build APK gagal dengan kode $LASTEXITCODE."}
  }finally{
    Pop-Location
  }
}finally{
  Pop-Location
}

$apk=Join-Path $root 'android\app\build\outputs\apk\debug\app-debug.apk'
if(-not (Test-Path $apk)){throw "APK tidak ditemukan: $apk"}
Write-Host "APK debug tersedia di: $apk" -ForegroundColor Green
