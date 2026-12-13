import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

// Include module imports and the offline cache: a standalone build must work
// without the surrounding GitHub Pages checkout.
export async function verifyPackage(output) {
  output = path.resolve(output);
  const files = [];
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) await walk(file);
      else files.push(file);
    }
  }
  await walk(output);
  async function verifyReference(file, reference) {
    if (/^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(reference)) return;
    const pathname = decodeURIComponent(reference.split(/[?#]/)[0]);
    if (!pathname) return;
    const target = pathname.startsWith('/')
      ? path.resolve(output, '.' + pathname)
      : path.resolve(path.dirname(file), pathname);
    if (target !== output && !target.startsWith(output + path.sep)) {
      throw new Error(`Dependency outside package: ${path.relative(output, file)} → ${reference}`);
    }
    try {
      if ((await stat(target)).isDirectory()) await stat(path.join(target, 'index.html'));
    } catch {
      throw new Error(`Missing dependency: ${path.relative(output, file)} → ${reference}`);
    }
  }
  for (const file of files) {
    const extension = path.extname(file);
    if (!['.html', '.css', '.js', '.webmanifest'].includes(extension)) continue;
    const content = await readFile(file, 'utf8');
    let references = [];
    if (extension === '.html' || extension === '.css') {
      references = [...content.matchAll(/(?:src|href)=["']([^"']+)["']|url\(["']?([^"')]+)["']?\)/g)]
        .map(match => match[1] || match[2]);
    } else if (extension === '.js') {
      references = [...content.matchAll(/\b(?:from\s*|import\s*\(?\s*)["'](\.[^"']+)["']/g)]
        .map(match => match[1]);
      if (path.basename(file) === 'sw.js') {
        const cache = content.match(/const FILES=\[([^\]]+)\]/);
        if (!cache) throw new Error('Offline cache file list is missing');
        references.push(...[...cache[1].matchAll(/["']([^"']+)["']/g)].map(match => match[1]));
      }
    } else {
      const manifest = JSON.parse(content);
      references = [manifest.start_url, manifest.scope, ...(manifest.icons || []).map(icon => icon.src)].filter(Boolean);
    }
    for (const reference of references) await verifyReference(file, reference);
  }
  console.log(`Verified ${files.length} standalone files and their local dependencies: ${output}`);
}
