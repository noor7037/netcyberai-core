#!/usr/bin/env node
// The Android shell's launcher icons and splash (M1-8, C254), drawn from the TopperRoot app tile
// (public/brand/topperroot-icon.svg, C601) with Playwright's Chromium (already used by the harness). Run once after the
// artwork changes: node scripts/android/brand-assets.mjs. Writes into android/app/src/main/res/.
//   ic_launcher        the tile as drawn (older launchers)
//   ic_launcher_round  the art on the tile colour, in a circle
//   ic_launcher_foreground  the art alone in the adaptive icon's safe zone; the background is
//                      @color/ic_launcher_background (values/ic_launcher_background.xml), the same TILE colour
//   splash             the art centred on the tile colour
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const RES = path.join(ROOT, 'android/app/src/main/res');
const TILE = '#3B0FB0';
const tile = readFileSync(path.join(ROOT, 'public/brand/topperroot-icon.svg'), 'utf8');
// The art without the tile's own rounded square and rim (the two rects with rx="124").
const art = tile.replace(/<rect[^>]*rx="124"[^>]*\/>\s*/g, '');
const uri = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

const DENSITY = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const page = (w, h, bg, svg, size, radius = '0') =>
  `<html><body style="margin:0"><div style="width:${w}px;height:${h}px;background:${bg};display:flex;align-items:center;justify-content:center;border-radius:${radius};overflow:hidden">` +
  `<img src="${uri(svg)}" style="width:${size}px;height:${size}px"></div></body></html>`;

// CHROMIUM_PATH: an already installed Chromium, when the pinned Playwright's own browser is not downloaded.
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const tab = await browser.newPage();
async function shot(file, w, h, html, transparent = false) {
  await tab.setViewportSize({ width: w, height: h });
  await tab.setContent(html);
  await tab.screenshot({ path: file, omitBackground: transparent, clip: { x: 0, y: 0, width: w, height: h } });
}
for (const [d, k] of Object.entries(DENSITY)) {
  const icon = Math.round(48 * k);
  await shot(path.join(RES, `mipmap-${d}/ic_launcher.png`), icon, icon, page(icon, icon, 'transparent', tile, icon), true);
  await shot(path.join(RES, `mipmap-${d}/ic_launcher_round.png`), icon, icon, page(icon, icon, TILE, art, Math.round(icon * 0.84), '50%'), true);
  // Adaptive icon foreground: a 108 dp canvas whose safe zone is the middle 66 dp.
  const fg = Math.round(108 * k);
  await shot(path.join(RES, `mipmap-${d}/ic_launcher_foreground.png`), fg, fg, page(fg, fg, 'transparent', art, Math.round(fg * 0.64)), true);
}
// Splash: every size the template ships, the art centred on the tile colour.
for (const dir of readdirSync(RES).filter((x) => x.startsWith('drawable'))) {
  const file = path.join(RES, dir, 'splash.png');
  try {
    statSync(file);
  } catch {
    continue;
  }
  const png = readFileSync(file);
  const w = png.readUInt32BE(16);
  const h = png.readUInt32BE(20);
  await shot(file, w, h, page(w, h, TILE, art, Math.round(Math.min(w, h) * 0.42)));
}
await browser.close();
console.log('android: launcher icons and splash written from public/brand/topperroot-icon.svg');
