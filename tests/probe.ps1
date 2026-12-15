Add-Type @"
using System;
using System.Runtime.InteropServices;
public class WindowProbe {
 [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr hwnd,int index);
 [DllImport("user32.dll")] public static extern bool GetLayeredWindowAttributes(IntPtr hwnd,out uint c,out byte alpha,out uint flags);
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hwnd,out System.Drawing.Rectangle bounds);
 [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(System.Drawing.Point point);
 [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr hwnd,uint flags);
 [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr hwnd,int msg,int w,int l);
}
"@
function Read-FloatWindow([IntPtr]$handle){
 $rect=[Drawing.Rectangle]::Empty
 [void][WindowProbe]::GetWindowRect($handle,[ref]$rect)
 $point=[Drawing.Point]::new(($rect.X+90),($rect.Y+90))
 $hit=[WindowProbe]::GetAncestor([WindowProbe]::WindowFromPoint($point),2)
 [byte]$alpha=255
 [uint32]$color=0
 [uint32]$flags=0
 $layer=[WindowProbe]::GetLayeredWindowAttributes($handle,[ref]$color,[ref]$alpha,[ref]$flags)
 [pscustomobject]@{Hwnd=$handle;Hit=$hit;Style=('{0:X}' -f [WindowProbe]::GetWindowLong($handle,-20));Alpha=$alpha}
}
