import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';

await build({
  configFile: path.join(process.cwd(), 'vite.config.js')
});

const builtFile = path.join(process.cwd(), 'dist', 'index.html');
const targetFile = path.join(process.cwd(), 'Index.html');
const html = fs.readFileSync(builtFile, 'utf8');
fs.writeFileSync(targetFile, html, 'utf8');
console.log(`Synced single-file build -> Index.html (${Buffer.byteLength(html, 'utf8')} bytes)`);
