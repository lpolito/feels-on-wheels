// TRIAL, not for main. Runs after `vite build`: writes one HTML file per address, so Cloudflare needs no Worker, and
// keeps About's text only in /about. `node scripts/trial-static.mjs reload|fetched` picks how the app opens About.
import { createServer } from 'vite';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const version = process.argv[2];
if (version !== 'reload' && version !== 'fetched') throw new Error('say which version: reload or fetched');
const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const dist = join(root, 'dist');
const server = await createServer({ root, configFile: false, server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error' });
const load = (path) => server.ssrLoadModule(root + path);
const { handle } = await load('/src/worker/handler.ts');
const { createPageText } = await load('/build/page-text.ts');
const { site } = await load('/site.config.ts');
const { loadData } = await load('/src/data/load.ts');
const { routeTable, allPaths } = await load('/src/state/url.ts');

const en = JSON.parse(readFileSync(join(root, 'src/data/locales/en.json'), 'utf8'));
const data = loadData();
const table = routeTable(data.wheels);
const shell = readFileSync(join(dist, 'index.html'), 'utf8');
const ctx = { table, locale: data.locale, site, strings: { ...en.page, titles: en.titles }, text: createPageText(data, table) };
const assets = { fetch: async () => new Response(shell, { headers: { 'content-type': 'text/html' } }) };
const page = async (path) => (await handle(new Request(`http://localhost${path}`), assets, ctx)).text();

const ABOUT = /<main class="about"[\s\S]*?<\/main>/;
const STUB = '<main class="about" id="about" data-stub><h1 tabindex="-1"><a class="about-home" href="/"></a></h1><p class="about-back"><a href="/"></a></p></main>';
// The plain-page version asks for /about early, so the browser can keep it.
const EARLY = version === 'reload' ? '<script type="module">fetch("/about").then((r)=>r.text()).catch(()=>{})</script>\n' : '';
const withoutAbout = (html) => {
  if (!ABOUT.test(html)) throw new Error('a page has no About to take out');
  return html.replace(ABOUT, STUB).replace('</body>', `${EARLY}</body>`);
};
/** About on its own, without the app: its "Back to the wheel" is the browser's Back when you came from the wheel. */
const aboutAlone = (html) => {
  const head = html.slice(0, html.indexOf('<body>')).replace(/<script type="module"[\s\S]*?<\/script>/g, '').replace(/<link rel="modulepreload"[^>]*>/g, '');
  const back = "document.querySelector('.about-back a').addEventListener('click',function(e){if(history.length>1&&document.referrer.indexOf(location.origin)===0&&!e.metaKey&&!e.ctrlKey){e.preventDefault();history.back()}})";
  return `${head}<body>\n${html.match(ABOUT)[0]}\n<script>${back}</script>\n</body>\n</html>\n`;
};
const write = (file, html) => { const to = join(dist, file); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, html); };

const paths = allPaths(table);
for (const path of paths) {
  if (path === '/') write('index.html', withoutAbout(shell));
  else if (path === '/about') write('about.html', version === 'reload' ? aboutAlone(await page(path)) : await page(path));
  else write(`${path.slice(1)}.html`, withoutAbout(await page(path)));
}
write('404.html', withoutAbout(await page('/not-a-page')));
write('_redirects', `${['/about.html /about 301', ...paths.filter((p) => p !== '/').map((p) => `${p}/ ${p} 301`)].join('\n')}\n`);
const keep = (path, value) => `${path}\n  ! Cache-Control\n  Cache-Control: public, max-age=${value}\n`;
writeFileSync(join(dist, '_headers'), readFileSync(join(dist, '_headers'), 'utf8') + keep('/assets/*', '31536000, immutable') + keep('/about', '300'));
const sw = readFileSync(join(dist, 'sw.js'), 'utf8');
const saved = sw.replace('["./",', '["./","./about",');
if (saved === sw) throw new Error("sw.js: the offline list wasn't found");
writeFileSync(join(dist, 'sw.js'), saved);
await server.close();
console.log(`trial (${version}): ${paths.length} pages and a 404`);
