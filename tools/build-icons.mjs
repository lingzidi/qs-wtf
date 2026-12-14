/* Generate favicon PNG/ICO set from public/favicon.svg into dist/.
   Binary icons are not committed (push tool is text-only); Google
   Search ignores SVG-only favicons, so PNG/ICO are required. */
import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8');
const out = new URL('../dist/', import.meta.url);
if (!existsSync(out)) { console.error('dist/ missing; run vite build first'); process.exit(1); }
const render = (size) => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
const files = { 16: 'favicon-16x16.png', 32: 'favicon-32x32.png', 48: 'favicon-48x48.png', 180: 'apple-touch-icon.png', 192: 'icon-192.png', 512: 'icon-512.png' };
const pngs = {};
for (const [size, name] of Object.entries(files)) { pngs[size] = render(+size); writeFileSync(new URL(name, out), pngs[size]); }
/* ICO container with PNG entries (16/32/48) */
const sizes = [16, 32, 48];
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i, png = pngs[s];
  header[e] = s === 256 ? 0 : s; header[e + 1] = s === 256 ? 0 : s;
  header.writeUInt16LE(1, e + 4); header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(png.length, e + 8); header.writeUInt32LE(offset, e + 12);
  offset += png.length;
});
writeFileSync(new URL('favicon.ico', out), Buffer.concat([header, ...sizes.map((s) => pngs[s])]));
console.log('icons generated:', Object.values(files).join(', '), '+ favicon.ico');
