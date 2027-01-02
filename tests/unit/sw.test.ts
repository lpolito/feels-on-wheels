import { describe, expect, test, vi } from 'vitest';
import { precacheManifest } from '../../build/sw-plugin';
import { canonicalPage, navigationResponse, navigationUrls, precacheResponse } from '../../src/sw/strategy';

describe('service worker navigation strategy', () => {
  test('serves the cached shell and never fetches or writes a newer index from the old worker', async () => {
    const cached = new Response('old shell');
    const cache = { match: vi.fn(async () => cached), put: vi.fn() };
    const network = vi.fn(async () => new Response('new shell'));
    const res = await navigationResponse(cache, ['https://x/'], network);
    expect(await res.text()).toBe('old shell');
    expect(network).not.toHaveBeenCalled();
    expect(cache.put).not.toHaveBeenCalled();
    expect(cache.match).toHaveBeenCalledWith('https://x/', { ignoreVary: true });
  });

  test('falls back to the network when nothing is cached, and to an error response offline', async () => {
    const empty = { match: vi.fn(async () => undefined) };
    expect(await (await navigationResponse(empty, ['u'], async () => new Response('net'))).text()).toBe('net');
    const offline = await navigationResponse(empty, ['u'], async () => { throw new TypeError('offline'); });
    expect(offline.type).toBe('error');
  });

  const site = { match: vi.fn(async (url: string) => (url === 'https://x/' ? new Response('shell') : undefined)) };

  test('every page navigation but About, unknown paths included, gets the home page (URL redesign spec §7, §8)', async () => {
    const network = vi.fn(async () => new Response('net'));
    for (const page of ['https://x/', 'https://x/?ref=a', 'https://x/happy/cheerful/playful', 'https://x/body/chest', 'https://x/nope']) {
      const urls = navigationUrls(page, 'https://x/');
      expect(urls[urls.length - 1]).toBe('https://x/');
      expect(await (await navigationResponse(site, urls, network)).text()).toBe('shell');
    }
    expect(network).not.toHaveBeenCalled();
  });

  test('a navigation to About, or to a saved file that is not a page, gets that file, not the home page (static pages spec §4)', async () => {
    const saved: Record<string, string> = { 'https://x/': 'shell', 'https://x/about': 'about', 'https://x/robots.txt': 'robots' };
    const files = { match: vi.fn(async (url: string) => (url in saved ? new Response(saved[url]) : undefined)) };
    const network = vi.fn(async () => new Response('net'));
    expect(navigationUrls('https://x/robots.txt?a=1#b', 'https://x/')).toEqual(['https://x/robots.txt', 'https://x/']);
    expect(navigationUrls('https://x/?a=1', 'https://x/')).toEqual(['https://x/']);
    expect(await (await navigationResponse(files, navigationUrls('https://x/robots.txt', 'https://x/'), network)).text()).toBe('robots');
    expect(await (await navigationResponse(files, navigationUrls('https://x/about?ref=a#b', 'https://x/'), network)).text()).toBe('about');
    for (const page of ['https://x/angry', 'https://x/nope']) {
      expect(await (await navigationResponse(files, navigationUrls(page, 'https://x/'), network)).text()).toBe('shell');
    }
    expect(network).not.toHaveBeenCalled();
  });
});

describe('precache manifest', () => {
  const files = [
    { path: 'index.html', content: '<html>a</html>' },
    { path: 'assets/index-abc.js', content: 'console.log(1)' },
    { path: 'icons/icon.svg', content: '<svg/>' },
    { path: '.DS_Store', content: 'junk' },
  ];

  test('lists every file relative to the scope, root first, without junk or the worker itself', () => {
    const m = precacheManifest([...files, { path: 'sw.js', content: 'x' }]);
    expect(m.files).toEqual(['./', './assets/index-abc.js', './icons/icon.svg']);
  });

  test('link-preview images are left out of the precache', () => {
    const m = precacheManifest([...files, { path: 'og/core-happy.png', content: 'x' }]);
    expect(m.files).toEqual(['./', './assets/index-abc.js', './icons/icon.svg']);
  });

  test("Cloudflare's _headers is left out of the precache: it's never served, and one missing file fails the whole install", () => {
    const m = precacheManifest([...files, { path: '_headers', content: 'x' }]);
    expect(m.files).toEqual(['./', './assets/index-abc.js', './icons/icon.svg']);
  });

  test("the words' pages, the not-found page, and Cloudflare's _redirects change neither the list nor the version: saving every page would download hundreds", () => {
    const more = ['angry.html', 'happy/cheerful/playful.html', '404.html', '_redirects'].map((path) => ({ path, content: 'x' }));
    expect(precacheManifest([...files, ...more])).toEqual(precacheManifest(files));
  });

  test('two pages are saved, each at the address it is served at: the home page and About (static pages spec §4)', () => {
    const m = precacheManifest([...files, { path: 'about.html', content: '<html>about</html>' }]);
    expect(m.files).toEqual(['./', './about', './assets/index-abc.js', './icons/icon.svg']);
  });

  test('the version changes when any file content changes, even with identical names', () => {
    const a = precacheManifest(files).version;
    const b = precacheManifest(files.map((f) => (f.path === 'index.html' ? { ...f, content: '<html>b</html>' } : f))).version;
    expect(a).not.toBe(b);
    expect(precacheManifest(files).version).toBe(a);
  });
});

describe('precache responses', () => {
  const redirected = (body: string): Response => {
    const res = new Response(body);
    Object.defineProperty(res, 'redirected', { value: true });
    return res;
  };

  test('a plain 200 is kept', async () => {
    const res = await precacheResponse('https://x/about', async () => new Response('about'));
    expect(await res.text()).toBe('about');
  });

  test('a response that followed a redirect is refused, so the install fails and the old worker keeps serving', async () => {
    await expect(precacheResponse('https://x/about.html', async () => redirected('about'))).rejects.toThrow('https://x/about.html');
  });

  test('an error status is refused', async () => {
    await expect(precacheResponse('https://x/gone', async () => new Response('', { status: 404 }))).rejects.toThrow('404');
  });
});

describe('canonical page addresses', () => {
  const scope = 'https://x/';

  test('a .html or trailing-slash address redirects to the clean one, keeping the query', () => {
    expect(canonicalPage('https://x/about.html', scope)).toBe('https://x/about');
    expect(canonicalPage('https://x/about/', scope)).toBe('https://x/about');
    expect(canonicalPage('https://x/about.html?ref=a#b', scope)).toBe('https://x/about?ref=a');
    expect(canonicalPage('https://x/index.html', scope)).toBe('https://x/');
  });

  test('clean addresses and the scope itself need no redirect', () => {
    expect(canonicalPage('https://x/', scope)).toBeNull();
    expect(canonicalPage('https://x/about', scope)).toBeNull();
    expect(canonicalPage('https://x/?ref=a#/core/happy', scope)).toBeNull();
  });

  test('a sub-path scope keeps its own trailing slash', () => {
    expect(canonicalPage('https://x/app/', 'https://x/app/')).toBeNull();
    expect(canonicalPage('https://x/app/index.html', 'https://x/app/')).toBe('https://x/app/');
    expect(canonicalPage('https://x/app/about.html', 'https://x/app/')).toBe('https://x/app/about');
  });
});
