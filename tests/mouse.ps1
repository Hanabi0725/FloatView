Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Drawing;
public class DragProbe {
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hwnd,out Rectangle bounds);
 [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(Point point);
 [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr hwnd,uint flags);
 [DllImport("user32.dll")] public static extern bool GetCursorPos(out Point p);
 [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")] public static extern void mouse_event(int flags,int x,int y,int data,int extra);
 [DllImport("user32.dll")] public static extern uint GetDpiForWindow(IntPtr hwnd);
 [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr hwnd,int msg,int w,int l);
}
"@
New-Item -ItemType Directory -Force tests/profile | Out-Null
Set-Content tests/profile/mouse.log ''
Start-Process "$pwd/node_modules/electron/dist/electron.exe" 'tests/mouse.cjs' -WindowStyle Hidden
Start-Sleep -Milliseconds 1800
$h=[IntPtr][int](Get-Content tests/profile/hwnd)
$r=[Drawing.Rectangle]::Empty
$p=[Drawing.Point]::Empty
[void][DragProbe]::GetCursorPos([ref]$p)
[void][DragProbe]::GetWindowRect($h,[ref]$r)
$s=[DragProbe]::GetDpiForWindow($h)/96
$x=$r.X+[int](25*$s);$y=$r.Y+[int](17*$s)
if([DragProbe]::GetAncestor([DragProbe]::WindowFromPoint([Drawing.Point]::new($x,$y)),2) -ne $h){throw 'covered'}
try{
 [void][DragProbe]::SetCursorPos($x,$y)
 Start-Sleep -Milliseconds 120
 [DragProbe]::mouse_event(2,0,0,0,0)
 foreach($i in 0,20,60,120,180,240,-500,50,1000){
 Start-Sleep -Milliseconds 90
 [void][DragProbe]::SetCursorPos(($x+$i),($y+$i))
 Start-Sleep -Milliseconds 90
 [void][DragProbe]::GetWindowRect($h,[ref]$r)
 "$i -> $($r.X),$($r.Y)"
 }
}finally{
 [DragProbe]::mouse_event(4,0,0,0,0)
 Start-Sleep -Milliseconds 100
 [void][DragProbe]::SetCursorPos($p.X,$p.Y)
 Start-Sleep -Milliseconds 150
 [void][DragProbe]::GetWindowRect($h,[ref]$r)
 "released -> $($r.X),$($r.Y) bottom=$($r.Height)"
 [void][DragProbe]::PostMessage($h,16,0,0)
}
Get-Content tests/profile/mouse.log -First 5
