import { packager } from "@electron/packager";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(here, "..");
const root = path.resolve(appDir, "..");
const outDir = path.join(root, "dist");

// Reuse Electron's own downloaded archive (same version as devDependency) when present.
const cacheRoot = path.join(process.env.LOCALAPPDATA, "electron", "Cache");
let electronZipDir;
if (fs.existsSync(cacheRoot)) {
  for (const dir of fs.readdirSync(cacheRoot)) {
    const full = path.join(cacheRoot, dir);
    if (fs.existsSync(path.join(full, "electron-v45.8.2-win32-x64.zip"))) electronZipDir = full;
  }
}

const ignore = [
  /^\/dist(\/|$)/,
  /^\/logs(\/|$)/,
  /^\/scripts(\/|$)/,
  /^\/tests(\/|$)/,
  /^\/\.gitignore$/,
];

console.log("Packaging:", appDir);
const appPaths = await packager({
  dir: appDir,
  out: outDir,
  name: "NaichaPet",
  executableName: "NaichaPet",
  "appVersion": "0.18.3",
  platform: "win32",
  arch: "x64",
  asar: true,
  overwrite: true,
  prune: true,
  ignore,
  icon: path.join(appDir, "src", "assets", "icon.ico"),
  electronZipDir,
  win32metadata: {
    CompanyName: "naic",
    FileDescription: "奶茶桌宠",
    ProductName: "奶茶桌宠",
    InternalName: "NaichaPet",
    OriginalFilename: "NaichaPet.exe",
  },
  quiet: false,
});
console.log("Packaged:", appPaths);

// Electron 45 looks up the WER helper under the renamed executable's basename.
for (const appPath of appPaths) {
  const exe = path.join(appPath, "NaichaPet.exe");
  const oldWer = path.join(appPath, "electron_wer.dll");
  const newWer = path.join(appPath, "NaichaPet_wer.dll");
  if (fs.existsSync(exe) && fs.existsSync(oldWer) && !fs.existsSync(newWer)) {
    fs.copyFileSync(oldWer, newWer);
    console.log("Copied WER helper:", newWer);
  }
}
