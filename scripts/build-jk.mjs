// Full JK administration: PACA and Vacatá share the existing protected API.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { verifyPackage } from './standalone-package.mjs';

const root = new URL('../', import.meta.url);
const output = new URL('dist/jk/', root);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of ['admin.js', 'admin.css','workspace.js']) {
  await cp(new URL('pages/admin/' + name, root), new URL(name, output));
}
for (const directory of ['shared/', 'js/', 'img/']) await mkdir(new URL(directory, output));
for (const name of ['api.js', 'api-config.js', 'kinetic-trail.js']) {
  await cp(new URL('shared/' + name, root), new URL('shared/' + name, output));
}
await cp(new URL('pages/paula/js/schedule.js', root), new URL('js/schedule.js', output));
await cp(new URL('img/bubble-jk.png', root), new URL('img/bubble-jk.png', output));
const html = (await readFile(new URL('pages/admin/index.html', root), 'utf8'))
  .replaceAll('../../shared/', 'shared/')
  .replaceAll('../../img/', 'img/')
  .replaceAll('../paula/js/schedule.js', 'js/schedule.js');
await writeFile(new URL('index.html', output), html);
await writeFile(new URL('_headers', output), `/*
  Cache-Control: no-store
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
/
  X-Robots-Tag: noindex, nofollow
/index.html
  X-Robots-Tag: noindex, nofollow
/unwind/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://juankmilo-apps-api.camilo200181.chatgpt.site; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self' https://juankmilo11.github.io
  Permissions-Policy: camera=(), microphone=(), geolocation=()
`);
await writeFile(new URL('_redirects', output), '/pages/admin / 302\n/pages/admin/* /:splat 302\n/admin / 302\n/admin/* /:splat 302\n');
await writeFile(new URL('404.html', output), '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>JK · Página no encontrada</title><h1>JK</h1><p>Esta página no existe.</p><a href="/">Volver al acceso ADMIN</a></html>');
await verifyPackage(fileURLToPath(output));
console.log('JK standalone: dist/jk');

// Self-contained La Cajita game, independently addressable on Cloudflare.
await cp(new URL('pages/cajita/',root),new URL('cajita/',output),{recursive:true});

await cp(new URL('pages/unwind/',root),new URL('unwind/',output),{recursive:true});
const unwindHTML=(await readFile(new URL('unwind/index.html',output),'utf8')).replaceAll('../../shared/','../shared/');
await writeFile(new URL('unwind/index.html',output),unwindHTML);
await verifyPackage(fileURLToPath(output));
