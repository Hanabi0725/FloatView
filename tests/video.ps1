New-Item -ItemType Directory -Force tests/profile | Out-Null
Set-Content tests/profile/video.log ''
Start-Process "$pwd/node_modules/electron/dist/electron.exe" 'tests/video.cjs' -WindowStyle Hidden
$s=New-Object -ComObject WScript.Shell
foreach($i in 1..50){
 Start-Sleep -Milliseconds 100
 if(Select-String -Path tests/profile/video.log -Pattern ready -Quiet){
 $s.SendKeys('0')
 Start-Sleep -Milliseconds 400
 $s.SendKeys('{`}' )
 Start-Sleep -Milliseconds 1000
 $s.SendKeys('{`}' )
 Start-Sleep -Milliseconds 500
 $s.SendKeys('0')
 Start-Sleep -Milliseconds 1300
 break
 }
}
Get-Content tests/profile/video.log
