import { describe, expect, test } from 'vitest';
import { aboutLinks, headersFile, headTags, linkify, redirectsFile, renderAbout, robotsTxt, sitemapXml, webManifest, type HeadMeta, type PageStrings } from '../../build/site';
import { sitePlugin } from '../../build/site-plugin';
import { mainPaths, routeTable } from '../../src/state/url';
import { loadData } from '../../src/data/load';
import en from '../../src/data/locales/en.json';
import { site as live, type SiteConfig } from '../../site.config';

const site: SiteConfig = {
  url: 'https://lpolito.github.io/feels-on-wheels/',
  previewHost: 'dev.example.com',
  indexable: false,
  repo: 'https://github.com/lpolito/feels-on-wheels',
  author: { name: 'Lucas Polito', url: 'https://lucaspolito.dev/' },
};

const strings: PageStrings = {
  name: 'Feels on Wheels',
  shortName: 'Feels',
  imageAlt: 'The wheel.',
  noscript: 'Needs JavaScript.',
  titles: { home: 'Feels on Wheels: find the word for what you feel', homeDescription: 'A free feelings wheel.', about: 'About Feels on Wheels', aboutDescription: 'About it.' },
  about: { heading: 'Feels on Wheels', summary: 's', back: 'Back', newTab: '(opens in a new tab)', sections: [] },
};

const home: HeadMeta = { title: strings.titles.home, description: strings.titles.homeDescription, path: '', canonical: '', jsonLd: true, noindex: false, image: { path: 'og/core-happy.png', alt: 'The wheel.' } };
const about: HeadMeta = { title: strings.titles.about, description: strings.titles.aboutDescription, path: 'about', canonical: 'about', jsonLd: false, noindex: false, image: { path: 'og/core-happy.png', alt: 'The wheel.' } };

const jsonLd = (html: string): Record<string, unknown> => {
  const m = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
  expect(m, 'JSON-LD block').not.toBeNull();
  return JSON.parse(m![1]!) as Record<string, unknown>;
};

describe('head tags', () => {
  test('the wheel page has its title, canonical, preview tags and manifest link', () => {
    const h = headTags(home, site, strings);
    expect(h).toContain('<title>Feels on Wheels: find the word for what you feel</title>');
    expect(h).toContain('<link rel="canonical" href="https://lpolito.github.io/feels-on-wheels/">');
    expect(h).toContain('<meta property="og:url" content="https://lpolito.github.io/feels-on-wheels/">');
    expect(h).toContain('<meta property="og:image" content="https://lpolito.github.io/feels-on-wheels/og/core-happy.png">');
    expect(h).toContain('<meta property="og:image:alt" content="The wheel.">');
    expect(h).toContain('<meta name="twitter:image:alt" content="The wheel.">');
    expect(h).toContain('<meta property="og:image:width" content="1200">');
    expect(h).toContain('<meta property="og:image:height" content="630">');
    expect(h).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(h).toContain('<link rel="manifest" href="/manifest.webmanifest">');
  });

  test('a meta with another image writes that image and its alt', () => {
    const h = headTags({ ...home, image: { path: 'og/core-sad.png', alt: 'Sad "wedges".' } }, site, strings);
    expect(h).toContain('<meta property="og:image" content="https://lpolito.github.io/feels-on-wheels/og/core-sad.png">');
    expect(h).toContain('<meta property="og:image:alt" content="Sad &quot;wedges&quot;.">');
    expect(h).toContain('<meta name="twitter:image:alt" content="Sad &quot;wedges&quot;.">');
  });

  test('the head is wrapped in markers, each once', () => {
    for (const meta of [home, about]) {
      const h = headTags(meta, site, strings);
      expect(h.match(/<!--head-->/g)).toHaveLength(1);
      expect(h.match(/<!--\/head-->/g)).toHaveLength(1);
      expect(h.indexOf('<!--head-->')).toBeLessThan(h.indexOf('<title>'));
      expect(h.indexOf('<!--/head-->')).toBeGreaterThan(h.indexOf('rel="manifest"'));
    }
  });

  test('the About page has its own canonical and title, and no JSON-LD', () => {
    const h = headTags(about, site, strings);
    expect(h).toContain('<link rel="canonical" href="https://lpolito.github.io/feels-on-wheels/about">');
    expect(h).toContain('<title>About Feels on Wheels</title>');
    expect(h).not.toContain('application/ld+json');
  });

  test('noindex appears exactly when the site is not indexable', () => {
    const noindex = '<meta name="robots" content="noindex">';
    expect(headTags(home, site, strings)).toContain(noindex);
    expect(headTags(about, site, strings)).toContain(noindex);
    expect(headTags(home, { ...site, indexable: true }, strings)).not.toContain(noindex);
  });

  test('a route can ask for noindex even when the site is indexable, and leave out JSON-LD (URL redesign spec §5)', () => {
    const h = headTags({ ...home, title: 'Not found · Feels on Wheels', jsonLd: false, noindex: true }, { ...site, indexable: true }, strings);
    expect(h).toContain('<meta name="robots" content="noindex">');
    expect(h).not.toContain('application/ld+json');
  });

  test('a route\'s path makes its canonical and og:url, and its title and description are used as given', () => {
    const h = headTags({ title: 'Playful · Feels on Wheels', description: 'Fun & light.', path: 'happy/cheerful/playful', canonical: 'happy/cheerful/playful', jsonLd: false, noindex: false, image: { path: 'og/core-happy.png', alt: 'x' } }, site, strings);
    expect(h).toContain('<link rel="canonical" href="https://lpolito.github.io/feels-on-wheels/happy/cheerful/playful">');
    expect(h).toContain('<meta property="og:url" content="https://lpolito.github.io/feels-on-wheels/happy/cheerful/playful">');
    expect(h).toContain('<title>Playful · Feels on Wheels</title>');
    expect(h).toContain('<meta property="og:title" content="Playful · Feels on Wheels">');
    expect(h).toContain('<meta name="description" content="Fun &amp; light.">');
    expect(h).not.toContain('application/ld+json');
  });

  test("a page with another main address names it as canonical, and og:url stays its own, so a shared link keeps its preview (search pages spec §1)", () => {
    const h = headTags({ ...home, path: 'emoji/angry', canonical: 'angry', jsonLd: false }, site, strings);
    expect(h).toContain('<link rel="canonical" href="https://lpolito.github.io/feels-on-wheels/angry">');
    expect(h).toContain('<meta property="og:url" content="https://lpolito.github.io/feels-on-wheels/emoji/angry">');
  });

  test('the wheel page describes itself as a free web app by Lucas Polito', () => {
    const ld = jsonLd(headTags(home, site, strings));
    expect(ld['@type']).toBe('WebApplication');
    expect(ld['isAccessibleForFree']).toBe(true);
    expect((ld['offers'] as Record<string, unknown>)['price']).toBe('0');
    expect((ld['author'] as Record<string, unknown>)['url']).toBe('https://lucaspolito.dev/');
    expect(ld['license']).toBe('https://github.com/lpolito/feels-on-wheels/blob/main/LICENSE');
  });

  test('special characters are escaped (Review Focus 3)', () => {
    const s = { ...strings, titles: { ...strings.titles, homeDescription: 'it\'s </script>' } };
    const h = headTags({ ...home, title: 'A & B "C" <D>', description: s.titles.homeDescription }, site, s);
    expect(h).toContain('A &amp; B &quot;C&quot; &lt;D&gt;');
    expect(h).not.toContain('"C"');
    expect(h.match(/<\/script>/g)?.length).toBe(1);
  });
});

describe('generated files', () => {
  test('the manifest takes its name and description from the strings', () => {
    const m = webManifest(strings);
    expect(m).toMatchObject({
      name: 'Feels on Wheels', short_name: 'Feels', description: 'A free feelings wheel.',
      id: './', start_url: './', scope: './', display: 'standalone',
    });
    expect((m['icons'] as { src: string }[]).map((i) => i.src)).toEqual([
      'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
    ]);
  });

  test('robots.txt allows everything and points at the sitemap', () => {
    expect(robotsTxt(site)).toBe('User-agent: *\nAllow: /\nSitemap: https://lpolito.github.io/feels-on-wheels/sitemap.xml\n');
  });

  test('/about.html and an extra slash at the end redirect for good (static pages spec §2)', () => {
    expect(redirectsFile()).toBe('/about.html /about 301\n/*/ /:splat 301\n');
  });

  test('the build writes the preview rule, the redirects, and a sitemap of the main addresses only (search pages spec §1, §4)', () => {
    const out = new Map<string, string>();
    const { generateBundle } = sitePlugin() as unknown as { generateBundle(this: { emitFile(f: { fileName: string; source: string }): void }): void };
    generateBundle.call({ emitFile: (f) => out.set(f.fileName, f.source) });
    expect(out.get('_headers')).toBe(headersFile(live));
    expect(out.get('_redirects')).toBe(redirectsFile());
    expect(out.get('sitemap.xml')).toBe(sitemapXml(live, mainPaths(routeTable(loadData().wheels))));
  });

  test('the sitemap has one entry per path', () => {
    const paths = mainPaths(routeTable(loadData().wheels));
    const locs = [...sitemapXml(site, paths).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toHaveLength(paths.length);
    expect(new Set(locs).size).toBe(locs.length);
    for (const tail of ['', 'about', 'body', 'happy/cheerful/playful']) expect(locs).toContain(`${site.url}${tail}`);
  });
});

describe('About page', () => {
  const links = aboutLinks(site);
  const about = (en as unknown as { page: PageStrings }).page.about;
  const html = renderAbout(about, site);

  test('the link map points at the repo, accessibility notes, contributing guide, issues, credits, author and the wheel', () => {
    expect(links).toEqual({
      github: 'https://github.com/lpolito/feels-on-wheels',
      accessibility: 'https://github.com/lpolito/feels-on-wheels/blob/main/ACCESSIBILITY.md',
      contributing: 'https://github.com/lpolito/feels-on-wheels/blob/main/CONTRIBUTING.md',
      issues: 'https://github.com/lpolito/feels-on-wheels/issues/new?template=wheel-content.yml',
      credits: 'https://github.com/lpolito/feels-on-wheels#credits',
      author: 'https://lucaspolito.dev/',
      home: '/',
      about: '/about',
    });
  });

  test('the noscript message links to About (spec §7.2)', () => {
    const noscript = (en as unknown as { page: PageStrings }).page.noscript;
    expect(linkify(noscript, links)).toContain('<a href="/about">');
  });

  test('linkify escapes text and turns [label](target) into links', () => {
    expect(linkify('[Home]({home}) & co', links)).toBe('<a href="/">Home</a> &amp; co');
    expect(linkify('see [this](https://example.com/a?b=1&c=2)', links, '(new)')).toBe('see <a href="https://example.com/a?b=1&amp;c=2" target="_blank" rel="noopener">this<span class="visually-hidden"> (new)</span></a>');
  });

  test('every link off the site opens a new tab and says so; links on the site stay', () => {
    const out = linkify('[a](https://example.org/) [b]({accessibility}) [c]({home}) [d]({about})', links, '(opens in a new tab)');
    expect(out).toContain('<a href="https://example.org/" target="_blank" rel="noopener">a<span class="visually-hidden"> (opens in a new tab)</span></a>');
    expect(out).toContain('<a href="https://github.com/lpolito/feels-on-wheels/blob/main/ACCESSIBILITY.md" target="_blank" rel="noopener">b<span class="visually-hidden"> (opens in a new tab)</span></a>');
    expect(out).toContain('<a href="/">c</a>');
    expect(out).toContain('<a href="/about">d</a>');
  });

  test('linkify draws {github} as the GitHub icon, named by its label', () => {
    const out = linkify('[Feels on Wheels on GitHub]({github})', links, '(opens in a new tab)');
    expect(out.startsWith('<a class="about-icon" href="https://github.com/lpolito/feels-on-wheels" target="_blank" rel="noopener" aria-label="Feels on Wheels on GitHub (opens in a new tab)" title="Feels on Wheels on GitHub"><svg')).toBe(true);
    expect(out).toContain('aria-hidden="true"');
    expect(out).toContain('focusable="false"');
    expect(out).toContain('currentColor');
    expect(out.endsWith('</svg></a>')).toBe(true);
    // Nothing but tags: no visible text beside the icon.
    expect(out).toMatch(/^(?:<[^>]+>)+$/);
  });

  test('an icon link label is escaped in its attributes', () => {
    expect(linkify('[A "q" & b]({github})', links, '(new)')).toContain('aria-label="A &quot;q&quot; &amp; b (new)"');
  });

  test('on the About page, exactly the links off the site open a new tab, and they say so to screen readers', () => {
    const anchors = html.match(/<a [^>]*>/g)!;
    const external = anchors.filter((a) => /href="https:\/\//.test(a));
    expect(external.length).toBeGreaterThan(2);
    for (const a of anchors) expect(a.includes('target="_blank" rel="noopener"')).toBe(external.includes(a));
    expect(html.match(/target="_blank"/g)?.length).toBe(external.length);
    expect(section('why')).toContain('aria-label="Feels on Wheels on GitHub (opens in a new tab)"');
  });

  test('a new-tab link needs the new-tab text', () => {
    expect(() => linkify('[Me]({author})', links)).toThrow(/new tab/);
    expect(() => linkify('[x](https://example.org/)', links)).toThrow(/new tab/);
  });

  test('linkify refuses unknown link keys', () => {
    expect(() => linkify('[x]({nope})', links)).toThrow(/nope/);
  });

  test('one h1, then the sections in order', () => {
    expect(html.match(/<h1[ >]/g)?.length).toBe(1);
    const ids = [...html.matchAll(/<section id="([^"]+)">\s*<h2>/g)].map((m) => m[1]);
    expect(ids).toEqual(['what', 'how', 'install', 'why', 'credits', 'translate']);
  });

  const section = (id: string): string => new RegExp(`<section id="${id}">([\\s\\S]*?)</section>`).exec(html)![1]!;

  test('nothing about AI', () => {
    expect(html).not.toMatch(/Claude|Superpowers|\bAI\b/);
  });

  test('why it exists ends with the dedication, in its own paragraph', () => {
    const why = section('why');
    expect(why.match(/<p>[\s\S]*?<\/p>/g)!.at(-1)).toBe('<p>For A, E, and M.</p>');
    expect(why).toContain('accessible, beautiful, fast, and versatile');
  });

  test('why it exists signs off with the name and the GitHub icon, just before the dedication', () => {
    const signOff = section('why').match(/<p>[\s\S]*?<\/p>/g)!.at(-2)!;
    expect(signOff.startsWith('<p>— <a href="https://lucaspolito.dev/" target="_blank" rel="noopener">Lucas Polito<span class="visually-hidden"> (opens in a new tab)</span></a> <a class="about-icon"')).toBe(true);
    expect(signOff).toContain('aria-label="Feels on Wheels on GitHub (opens in a new tab)"');
  });

  test('how to use it claims no more than was tested', () => {
    const how = section('how');
    expect(how).toContain('built for screen readers');
    expect(how).toContain('href="https://github.com/lpolito/feels-on-wheels/blob/main/ACCESSIBILITY.md"');
    expect(how).not.toContain('with a screen reader.');
  });

  test('aboutLinks has issues and credits', () => {
    expect(aboutLinks(site).issues).toBe(`${site.repo}/issues/new?template=wheel-content.yml`);
    expect(aboutLinks(site).credits).toBe(`${site.repo}#credits`);
  });

  test('credits are brief: the main sources by name, a link to the full credits, and a way to say a word is wrong', () => {
    const credits = section('credits');
    for (const name of ['Gloria Willcox', 'Lindsay Braman', 'feelingswheel.com']) expect(credits).toContain(name);
    expect(credits).not.toContain('<li>');
    expect(credits).toContain('href="https://github.com/lpolito/feels-on-wheels#credits"');
    expect(credits).toContain('>Read the full credits and the research behind the wheels<');
    expect(credits).toContain('href="https://github.com/lpolito/feels-on-wheels/issues/new?template=wheel-content.yml"');
    expect(credits).toContain('>Think a word or definition is wrong? Tell us<');
    expect(credits).toContain('isn&#39;t a clinical tool');
    expect(credits).not.toMatch(/\bAI\b|Claude|GitHub/);
  });
  test('no placeholders or empty elements are left', () => {
    expect(html).not.toMatch(/[{}]/);
    expect(html).not.toMatch(/<(p|li)>\s*<\/\1>/);
  });

  test('it is the About view: its id, and a heading that takes focus from script (URL redesign spec §3)', () => {
    expect(html.startsWith('<main class="about" id="about">')).toBe(true);
    expect(html).toMatch(/<h1 tabindex="-1"><a class="about-home" href="\/">[\s\S]*?Feels on Wheels<\/a><\/h1>/);
  });

  test('the heading links home with the app icon, which is decorative and sized to hold its space', () => {
    const img = /<h1[^>]*><a class="about-home" href="\/">(<img [^>]*>)Feels on Wheels<\/a><\/h1>/.exec(html)![1]!;
    expect(img).toContain('src="/icons/icon.svg"');
    expect(img).toContain('alt=""');
    expect(img).toMatch(/width="\d+" height="\d+"/);
  });

  test('it ends with the way back to the wheel', () => {
    expect(html.trimEnd()).toMatch(/<a href="\/"><svg class="about-chevron"[^>]*aria-hidden="true"[\s\S]*?<\/svg>Back to the wheel<\/a><\/p>\s*<\/main>$/);
  });

});
