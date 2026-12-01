param([int]$x,[int]$y,[int]$w,[int]$h,[int]$n,[int]$ms,[string]$out)
Add-Type -AssemblyName System.Drawing
Add-Type 'using System.Runtime.InteropServices;public class D{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();}'
[D]::SetProcessDPIAware()|Out-Null
[Console]::Out.WriteLine("READY");[Console]::Out.Flush();[Console]::In.ReadLine()|Out-Null
$sw=[Diagnostics.Stopwatch]::StartNew()
for($i=0;$i -lt $n;$i++){while($sw.ElapsedMilliseconds -lt $i*$ms){Start-Sleep -Milliseconds 2}
$b=New-Object Drawing.Bitmap $w,$h;$g=[Drawing.Graphics]::FromImage($b);$g.CopyFromScreen($x,$y,0,0,$b.Size);$b.Save("$out\f$('{0:d3}' -f $i).png");$g.Dispose();$b.Dispose()}
[Console]::Out.WriteLine("DONE")
