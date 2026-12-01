// Shared browser launcher for the test scripts.
// - Linux / CI: uses @sparticuz/chromium (bundled headless Chromium with SwiftShader WebGL).
// - Windows / macOS: set CHROME_PATH to an installed Chrome or Edge, e.g.
//     set CHROME_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe
// BASE_URL defaults to the Vite dev server (start it first with `npm run dev` in the project).
import puppeteer from 'puppeteer-core';

export const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

export async function launch({ width = 640, height = 360 } = {}) {
  let executablePath = process.env.CHROME_PATH;
  let args = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  if (!executablePath) {
    const chromium = (await import('@sparticuz/chromium')).default;
    executablePath = await chromium.executablePath();
    args = chromium.args;
  }
  return puppeteer.launch({ executablePath, args, headless: 'shell', defaultViewport: { width, height }, protocolTimeout: 900000 });
}
