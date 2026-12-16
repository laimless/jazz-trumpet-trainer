import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// Precomputed CRC32 table for PNG chunks
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function blendPixel(buf, idx, r, g, b, alpha) {
  if (alpha <= 0) return;
  const a = clamp01(alpha);
  const inv = 1 - a;
  buf[idx] = Math.round(buf[idx] * inv + r * a);
  buf[idx + 1] = Math.round(buf[idx + 1] * inv + g * a);
  buf[idx + 2] = Math.round(buf[idx + 2] * inv + b * a);
  buf[idx + 3] = Math.round(Math.min(255, buf[idx + 3] + a * 255 * (1 - buf[idx + 3] / 255)));
}

function sdRoundedBox(px, py, cx, cy, halfW, halfH, radius) {
  const dx = Math.abs(px - cx) - halfW + radius;
  const dy = Math.abs(py - cy) - halfH + radius;
  const outDist = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inDist = Math.min(Math.max(dx, dy), 0);
  return outDist + inDist - radius;
}

/**
 * Render a deterministic, anti-aliased RGBA jazz trumpet 3-valve PWA icon as PNG.
 */
function renderIconPng(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = size / 512;
  const aa = Math.max(0.8, 1.3 * scale);

  const pistons = [
    { cx: 176, cy: 256, r: 42 },
    { cx: 256, cy: 256, r: 42 },
    { cx: 336, cy: 256, r: 42 },
  ];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const sx = (x + 0.5) / scale;
      const sy = (y + 0.5) / scale;

      // Background rounded square gradient
      const boxDist = sdRoundedBox(sx, sy, 256, 256, 256, 256, 104);
      const bgAlpha = 1 - smoothstep(-aa, aa, boxDist / scale * 1.1);
      const gradT = clamp01((sx + sy) / 1024);
      const bgR = Math.round(25 * (1 - gradT) + 11 * gradT);
      const bgG = Math.round(37 * (1 - gradT) + 16 * gradT);
      const bgB = Math.round(71 * (1 - gradT) + 32 * gradT);

      rgba[idx] = bgR;
      rgba[idx + 1] = bgG;
      rgba[idx + 2] = bgB;
      rgba[idx + 3] = Math.round(bgAlpha * 255);

      if (bgAlpha <= 0.01) continue;

      const distCenter = Math.hypot(sx - 256, sy - 256);

      // Outer brass gold ring (radius 204, width 14)
      const goldRingDist = Math.abs(distCenter - 204) - 7;
      const goldRingAlpha = (1 - smoothstep(-aa, aa, goldRingDist)) * 0.9;
      blendPixel(rgba, idx, 245, 185, 66, goldRingAlpha);

      // Inner sky accent ring (radius 182, width 4)
      const skyRingDist = Math.abs(distCenter - 182) - 2;
      const skyRingAlpha = (1 - smoothstep(-aa, aa, skyRingDist)) * 0.35;
      blendPixel(rgba, idx, 56, 189, 248, skyRingAlpha);

      // Valve bridge bar
      const barDist = sdRoundedBox(sx, sy, 256, 256, 128, 22, 22);
      const barAlpha = 1 - smoothstep(-aa, aa, barDist);
      blendPixel(rgba, idx, 30, 41, 59, barAlpha);

      // Top "B♭" minimal brass badge bar (twin accents)
      const topAccentDist = sdRoundedBox(sx, sy, 256, 146, 68, 12, 12);
      const topAccentAlpha = (1 - smoothstep(-aa, aa, topAccentDist)) * 0.85;
      blendPixel(rgba, idx, 248, 250, 252, topAccentAlpha);

      // Bottom "IMPROV" sky bar
      const botAccentDist = sdRoundedBox(sx, sy, 256, 366, 86, 10, 10);
      const botAccentAlpha = (1 - smoothstep(-aa, aa, botAccentDist)) * 0.85;
      blendPixel(rgba, idx, 56, 189, 248, botAccentAlpha);

      // 3 brass pistons
      for (const p of pistons) {
        const pd = Math.hypot(sx - p.cx, sy - p.cy) - p.r;
        if (pd < aa * 2) {
          const pAlpha = 1 - smoothstep(-aa, aa, pd);
          const highlightT = clamp01((p.cy + p.r - sy) / (p.r * 2));
          const pr = Math.round(217 * (1 - highlightT) + 253 * highlightT);
          const pg = Math.round(119 * (1 - highlightT) + 224 * highlightT);
          const pb = Math.round(6 * (1 - highlightT) + 71 * highlightT);
          blendPixel(rgba, idx, pr, pg, pb, pAlpha);

          // Inner piston rim
          const rimDist = Math.abs(pd + 3) - 1.5;
          const rimAlpha = (1 - smoothstep(-aa, aa, rimDist)) * 0.7;
          blendPixel(rgba, idx, 254, 240, 138, rimAlpha);
        }
      }
    }
  }

  // Filter 0 per scanline
  const rawScanlines = Buffer.alloc(size * (1 + size * 4));
  const rowBytes = size * 4;
  for (let y = 0; y < size; y++) {
    const dstStart = y * (1 + rowBytes);
    rawScanlines[dstStart] = 0;
    rgba.copy(rawScanlines, dstStart + 1, y * rowBytes, (y + 1) * rowBytes);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(rawScanlines, { level: 9 });
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    signature,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', idat),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function verifyPngFile(filePath, expectedSize) {
  const buf = fs.readFileSync(filePath);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buf.length < 33 || !buf.subarray(0, 8).equals(sig)) {
    throw new Error(`Invalid PNG signature: ${filePath}`);
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width !== expectedSize || height !== expectedSize) {
    throw new Error(`Unexpected PNG dimensions for ${filePath}: ${width}x${height}`);
  }
}

function checkJsSyntax(relPath) {
  const fullPath = path.join(ROOT_DIR, relPath);
  const res = spawnSync(process.execPath, ['--check', fullPath], {
    encoding: 'utf8',
    shell: false,
  });
  if (res.error || res.status !== 0) {
    throw new Error(`JS syntax check failed for ${relPath}: ${res.stderr || res.error?.message}`);
  }
}

function verifyLocalImports(relPath) {
  const fullPath = path.join(ROOT_DIR, relPath);
  const content = fs.readFileSync(fullPath, 'utf8');
  const importRegex = /^\s*import\s+[\s\S]*?\s+from\s+['"](\.[^'"]+)['"];?/gm;
  let match;
  while ((match = importRegex.exec(content)) !== null) {
    const resolved = path.resolve(path.dirname(fullPath), match[1]);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Missing imported file "${match[1]}" referenced in ${relPath}`);
    }
  }
}

function verifyAssetExists(relRef, originLabel) {
  const cleaned = relRef.replace(/^\.\//, '');
  const target = cleaned === '' ? 'index.html' : cleaned;
  const full = path.join(ROOT_DIR, target);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing asset "${relRef}" referenced in ${originLabel}`);
  }
}

function build() {
  const iconsDir = path.join(ROOT_DIR, 'icons');
  fs.mkdirSync(iconsDir, { recursive: true });

  const iconTargets = [
    { file: 'icons/icon-192.png', size: 192 },
    { file: 'icons/icon-512.png', size: 512 },
    { file: 'icons/apple-touch-icon.png', size: 180 },
  ];

  for (const target of iconTargets) {
    const outPath = path.join(ROOT_DIR, target.file);
    fs.writeFileSync(outPath, renderIconPng(target.size));
    verifyPngFile(outPath, target.size);
  }

  // Validate JS files
  const jsFiles = [
    'src/js/theory.js',
    'src/js/progressions.js',
    'src/js/licks.js',
    'src/js/course.js',
    'src/js/staff.js',
    'src/js/audio.js',
    'src/js/storage.js',
    'src/js/app.js',
    'sw.js',
  ];
  for (const jsRel of jsFiles) {
    checkJsSyntax(jsRel);
    verifyLocalImports(jsRel);
  }

  // Validate manifest.webmanifest
  const manifestPath = path.join(ROOT_DIR, 'manifest.webmanifest');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (!manifest.name || !manifest.start_url || !Array.isArray(manifest.icons)) {
    throw new Error('manifest.webmanifest is missing required fields');
  }
  for (const icon of manifest.icons) {
    verifyAssetExists(icon.src, 'manifest.webmanifest');
  }

  // Validate sw.js PRECACHE_ASSETS
  const swSrc = fs.readFileSync(path.join(ROOT_DIR, 'sw.js'), 'utf8');
  const precacheMatch = swSrc.match(/PRECACHE_ASSETS\s*=\s*\[([\s\S]*?)\]/);
  if (!precacheMatch) {
    throw new Error('sw.js missing PRECACHE_ASSETS array');
  }
  const assetMatches = [...precacheMatch[1].matchAll(/['"]([^'"]+)['"]/g)];
  for (const m of assetMatches) {
    verifyAssetExists(m[1], 'sw.js');
  }

  // Validate index.html local references
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const htmlRefs = [...html.matchAll(/(?:href|src)=["'](\.[^"']+)["']/g)];
  for (const m of htmlRefs) {
    verifyAssetExists(m[1], 'index.html');
  }

  // Ensure .nojekyll exists for GitHub Pages
  if (!fs.existsSync(path.join(ROOT_DIR, '.nojekyll'))) {
    fs.writeFileSync(path.join(ROOT_DIR, '.nojekyll'), '', 'utf8');
  }

  console.log('PWA build & integrity check succeeded:');
  console.log('  - Generated PNG icons: 192x192, 512x512, 180x180');
  console.log(`  - Syntax & import checked: ${jsFiles.length} JS modules/SW`);
  console.log(`  - Verified ${assetMatches.length} precached assets + manifest + index.html links`);
}

build();
