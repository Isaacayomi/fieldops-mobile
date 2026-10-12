import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const directory = new URL('../assets/brand/', import.meta.url);
const svg = await readFile(new URL('fieldops-mark.svg', directory), 'utf8');
const shapes = svg
  .replace(/<svg[^>]*>/, '')
  .replace('</svg>', '')
  .replace(/<title>.*?<\/title>/, '');
async function png(name, source, width) {
  const renderer = new Resvg(source, {
    fitTo: { mode: 'width', value: width },
  });
  await writeFile(new URL(name, directory), renderer.render().asPng());
  console.log(`Generated ${fileURLToPath(new URL(name, directory))}`);
}
function canvas(markWidth, background) {
  const markHeight = (markWidth * 45) / 37;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${background ? `<rect width="1024" height="1024" fill="${background}"/>` : ''}<g fill="#C94B16" transform="translate(${(1024 - markWidth) / 2} ${(1024 - markHeight) / 2}) scale(${markWidth / 37})">${shapes}</g></svg>`;
}
// 4x raster for the 56-unit in-app mark; native splash is transparent/high-resolution.
await png('fieldops-mark.png', svg, 224);
await png('splash-mark.png', svg, 444);
await png('app-icon.png', canvas(480, '#F5F3ED'), 1024);
// Keep artwork well inside Android's adaptive-icon safe zone; OS supplies the mask.
await png('adaptive-icon-foreground.png', canvas(400), 1024);
