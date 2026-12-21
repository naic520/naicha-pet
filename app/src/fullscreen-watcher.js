"use strict";

const { spawn } = require("node:child_process");
const path = require("node:path");

// Windows PowerShell 5.1 is present on every Windows 10/11 install. Keeping one
// tiny hidden watcher process avoids spawning a powershell for every 250 ms poll.
const POWERSHELL = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
const PROBE_SOURCE = [
  "$source = @\"",
  "using System;",
  "using System.Runtime.InteropServices;",
  "public class NaichaFullscreenProbe {",
  "  [StructLayout(LayoutKind.Sequential)] struct RECT { public int Left; public int Top; public int Right; public int Bottom; }",
  "  [StructLayout(LayoutKind.Sequential)] struct MONITORINFO { public int cbSize; public RECT rcMonitor; public RECT rcWork; public uint dwFlags; }",
  "  [DllImport(\"user32.dll\")] static extern IntPtr GetForegroundWindow();",
  "  [DllImport(\"user32.dll\")] static extern IntPtr GetShellWindow();",
  "  [DllImport(\"user32.dll\")] static extern IntPtr GetDesktopWindow();",
  "  [DllImport(\"user32.dll\")] static extern bool IsWindowVisible(IntPtr hWnd);",
  "  [DllImport(\"user32.dll\")] static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);",
  "  [DllImport(\"user32.dll\")] static extern IntPtr MonitorFromWindow(IntPtr hWnd, uint flags);",
  "  [DllImport(\"user32.dll\")] static extern bool GetMonitorInfo(IntPtr hMonitor, ref MONITORINFO info);",
  "  [DllImport(\"dwmapi.dll\")] static extern int DwmGetWindowAttribute(IntPtr hWnd, int attribute, out int value, int size);",
  "  [DllImport(\"user32.dll\")] static extern bool SetProcessDPIAware();",
  "  static NaichaFullscreenProbe() { try { SetProcessDPIAware(); } catch {} }",
  "  public static bool IsFullscreen() {",
  "    IntPtr h = GetForegroundWindow();",
  "    if (h == IntPtr.Zero || h == GetShellWindow() || h == GetDesktopWindow() || !IsWindowVisible(h)) return false;",
  "    int cloaked = 0;",
  "    if (DwmGetWindowAttribute(h, 14, out cloaked, sizeof(int)) == 0 && cloaked != 0) return false;",
  "    RECT r; if (!GetWindowRect(h, out r)) return false;",
  "    MONITORINFO mi = new MONITORINFO(); mi.cbSize = Marshal.SizeOf(typeof(MONITORINFO));",
  "    IntPtr monitor = MonitorFromWindow(h, 2); // MONITOR_DEFAULTTONEAREST",
  "    if (monitor == IntPtr.Zero || !GetMonitorInfo(monitor, ref mi)) return false;",
  "    return r.Left <= mi.rcMonitor.Left && r.Top <= mi.rcMonitor.Top && r.Right >= mi.rcMonitor.Right && r.Bottom >= mi.rcMonitor.Bottom;",
  "  }",
  "}",
  "\"@",
  "Add-Type -TypeDefinition $source",
  "while ($true) {",
  "  try { if ([NaichaFullscreenProbe]::IsFullscreen()) { [Console]::Out.WriteLine('1') } else { [Console]::Out.WriteLine('0') } } catch { [Console]::Out.WriteLine('0') }",
  "  [Console]::Out.Flush()",
  "  Start-Sleep -Milliseconds 250",
  "}",
].join("\n");
const ENCODED_PROBE = Buffer.from(PROBE_SOURCE, "utf16le").toString("base64");

// Calls onChange(true) when a foreground window fully covers its monitor (fullscreen
// or borderless-fullscreen game/video), onChange(false) when it stops being so.
function createFullscreenWatcher(onChange, onError = () => {}) {
  let stopped = false;
  let last = null;
  let buffer = "";
  const child = spawn(POWERSHELL, ["-NoLogo", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-EncodedCommand", ENCODED_PROBE], {
    windowsHide: true,
    stdio: ["ignore", "pipe", "ignore"],
  });
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    buffer += chunk;
    let idx;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (line !== "1" && line !== "0") continue;
      const fullscreen = line === "1";
      if (fullscreen === last) continue;
      last = fullscreen;
      onChange(fullscreen);
    }
  });
  child.on("error", (error) => onError(error));
  child.on("exit", () => {
    if (stopped) return;
    if (last === true) onChange(false);
    onError(new Error("fullscreen watcher stopped"));
  });
  return {
    stop() {
      stopped = true;
      try { child.kill(); } catch { /* already gone */ }
    },
  };
}

module.exports = { createFullscreenWatcher, PROBE_SOURCE };
