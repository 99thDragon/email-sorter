$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("$env:USERPROFILE\Desktop\Email Sorter Backend.lnk")
$Shortcut.TargetPath = "C:\Users\99thDragon\Desktop\AI\email-sorter\start-backend.bat"
$Shortcut.WorkingDirectory = "C:\Users\99thDragon\Desktop\AI\email-sorter\backend"
$Shortcut.Description = "Start Email Sorter Backend Server"
$Shortcut.Save()
Write-Host "Shortcut created on Desktop!"
