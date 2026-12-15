param([string]$exe)
New-Item -ItemType Directory -Force tests/profile | Out-Null
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Order {
 [DllImport("user32.dll")] public static extern IntPtr FindWindow(string cls,string name);
 [DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr hwnd,int cmd);
 [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr hwnd,int index);
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr hwnd,int msg,int w,int l);
}
"@
if(Get-Process 'FloatView*' -ErrorAction SilentlyContinue){throw 'already running'}
Start-Process $exe -ArgumentList "--user-data-dir=$pwd/tests/profile" -WindowStyle Hidden
Start-Sleep 5
$w=Get-Process FloatView | Where-Object MainWindowTitle -eq '浮窗浏览器' | Select-Object -First 1
if(!$w){throw 'no window'}
$h=$w.MainWindowHandle
$t=[Order]::FindWindow('Shell_TrayWnd',$null)
$s=New-Object -ComObject WScript.Shell
[void]$s.AppActivate($w.Id)
foreach($key in '','0','0','0','0'){
 if($key){$s.SendKeys('0')}
 Start-Sleep -Milliseconds 550
 $p=$h
 for($j=0;$j -lt 500 -and $p -ne 0 -and $p -ne $t;$j++){$p=[Order]::GetWindow($p,3)}
 $style=[Order]::GetWindowLong($h,-20)
 "taskbarAbove=$($p -eq $t) pinned=$([bool]($style -band 8)) transparent=$([bool]($style -band 32)) focused=$([Order]::GetForegroundWindow() -eq $h)"
}
[void][Order]::PostMessage($h,16,0,0)
