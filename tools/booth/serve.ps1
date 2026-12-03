# 온앤오프 부스 시연용 로컬 서버 (인터넷 없이 실행)
#  - 이 저장소 폴더(USB)를 http://localhost:<포트>/ 로 엽니다. 여러 요청을 동시에 처리하고, 영상 되감기(Range)도 지원합니다.
#  - -Open kiosk : 시연 화면(demo/)을 전체화면 브라우저로 엶 / -Open tour : 소개 페이지(demo/tour.html)를 창으로 엶 / -Open none : 서버만
#  - 이 창을 닫으면 서버도 꺼집니다.
param([string]$Root = "", [int]$Port = 8090, [ValidateSet("kiosk", "tour", "none")][string]$Open = "kiosk")
$ErrorActionPreference = "Stop"
if (-not $Root) { $Root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path }

$code = @"
using System; using System.IO; using System.Net; using System.Threading;
public static class OnOffBoothServer {
  static string root; static HttpListener listener;
  public static bool Start(string r, int port) {
    root = Path.GetFullPath(r).TrimEnd('\\') + "\\";
    try { listener = new HttpListener(); listener.Prefixes.Add("http://localhost:" + port + "/"); listener.Start(); return true; }
    catch { try { listener.Close(); } catch {} return false; }
  }
  public static void Loop() { while (listener.IsListening) { HttpListenerContext c; try { c = listener.GetContext(); } catch { break; } ThreadPool.QueueUserWorkItem(_ => Handle(c)); } }
  static string Mime(string e) {
    switch (e) {
      case ".html": return "text/html; charset=utf-8"; case ".js": return "text/javascript; charset=utf-8"; case ".css": return "text/css; charset=utf-8";
      case ".json": return "application/json; charset=utf-8"; case ".svg": return "image/svg+xml"; case ".png": return "image/png"; case ".jpg": case ".jpeg": return "image/jpeg";
      case ".webp": return "image/webp"; case ".gif": return "image/gif"; case ".ico": return "image/x-icon"; case ".mp3": return "audio/mpeg"; case ".ogg": return "audio/ogg";
      case ".wav": return "audio/wav"; case ".mp4": return "video/mp4"; case ".webm": return "video/webm"; case ".woff2": return "font/woff2"; case ".woff": return "font/woff";
      case ".ttf": return "font/ttf"; case ".webmanifest": return "application/manifest+json"; case ".txt": case ".md": return "text/plain; charset=utf-8";
      default: return "application/octet-stream";
    }
  }
  static void Handle(HttpListenerContext c) {
    var res = c.Response;
    try {
      string rel = Uri.UnescapeDataString(c.Request.Url.AbsolutePath).TrimStart('/').Replace('/', '\\');
      string p = Path.GetFullPath(Path.Combine(root, rel));
      if (!(p + "\\").StartsWith(root, StringComparison.OrdinalIgnoreCase) && !p.StartsWith(root, StringComparison.OrdinalIgnoreCase)) { res.StatusCode = 403; return; }
      if (Directory.Exists(p)) p = Path.Combine(p, "index.html");
      if (!File.Exists(p)) { res.StatusCode = 404; return; }
      res.ContentType = Mime(Path.GetExtension(p).ToLowerInvariant());
      res.AddHeader("Cache-Control", "no-cache"); res.AddHeader("Accept-Ranges", "bytes");
      using (var fs = new FileStream(p, FileMode.Open, FileAccess.Read, FileShare.ReadWrite)) {
        long len = fs.Length, start = 0, end = len - 1;
        string range = c.Request.Headers["Range"];
        if (!string.IsNullOrEmpty(range) && range.StartsWith("bytes=") && len > 0) {
          string[] parts = range.Substring(6).Split(',')[0].Split('-');
          if (parts[0] != "") start = long.Parse(parts[0]); else if (parts.Length > 1 && parts[1] != "") { start = Math.Max(0, len - long.Parse(parts[1])); }
          if (parts[0] != "" && parts.Length > 1 && parts[1] != "") end = Math.Min(long.Parse(parts[1]), len - 1);
          if (start > end) { res.StatusCode = 416; res.AddHeader("Content-Range", "bytes */" + len); return; }
          res.StatusCode = 206; res.AddHeader("Content-Range", "bytes " + start + "-" + end + "/" + len);
        }
        res.ContentLength64 = len == 0 ? 0 : end - start + 1;
        if (c.Request.HttpMethod == "HEAD" || len == 0) return;
        fs.Seek(start, SeekOrigin.Begin);
        byte[] buf = new byte[65536]; long left = end - start + 1;
        while (left > 0) { int n = fs.Read(buf, 0, (int)Math.Min(buf.Length, left)); if (n <= 0) break; res.OutputStream.Write(buf, 0, n); left -= n; }
      }
    } catch { try { res.StatusCode = 500; } catch {} }
    finally { try { res.Close(); } catch {} }
  }
}
"@
Add-Type -TypeDefinition $code -Language CSharp

# 비어 있는 포트를 찾아 시작(8090부터 10개)
$p = $Port; $ok = $false
for ($i = 0; $i -lt 10; $i++) { if ([OnOffBoothServer]::Start($Root, $p)) { $ok = $true; break }; $p++ }
if (-not $ok) { Write-Host "서버를 시작하지 못했습니다(포트 $Port~$($Port + 9) 사용 중). 창을 닫고 다시 실행해 주세요."; Read-Host "엔터를 누르면 닫힙니다"; exit 1 }
$base = "http://localhost:$p/"
$Host.UI.RawUI.WindowTitle = "온앤오프 시연 서버 - $base (이 창을 닫으면 꺼집니다)"
Write-Host ""
Write-Host "  온앤오프 시연 서버가 켜졌습니다:  $base"
Write-Host "  폴더: $Root"
Write-Host "  시연 화면: ${base}demo/      소개 페이지: ${base}demo/tour.html"
Write-Host "  이 창을 닫으면 서버가 꺼집니다. (시연 중에는 최소화만 해 두세요)"
Write-Host ""

# 브라우저 열기: 크롬 → 엣지 순서. 시연용 깨끗한 프로필(확장·확대 설정 없음)을 따로 씀
if ($Open -ne "none") {
  $cands = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LocalAppData\Google\Chrome\Application\chrome.exe",
             "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe")
  $exe = $cands | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
  $profileDir = Join-Path $env:TEMP "onoff-booth-profile"
  $url = if ($Open -eq "tour") { "${base}demo/tour.html" } else { "${base}demo/" }
  $argList = @("--user-data-dir=`"$profileDir`"", "--no-first-run", "--no-default-browser-check", "--autoplay-policy=no-user-gesture-required", "--disable-translate")
  if ($Open -eq "kiosk") { $argList += @("--kiosk", "--disable-pinch", "--overscroll-history-navigation=0") } else { $argList += "--new-window" }
  $argList += $url
  if ($exe) { Start-Process -FilePath $exe -ArgumentList $argList; Write-Host "  브라우저를 열었습니다: $url  (전체화면을 끝내려면 Alt+F4)" }
  else { Start-Process $url; Write-Host "  크롬·엣지를 찾지 못해 기본 브라우저로 열었습니다: $url" }
}
[OnOffBoothServer]::Loop()
