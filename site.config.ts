/**
 * The only place the app's public address lives (going-public spec §3.2). The build reads it for every absolute
 * URL: canonical, preview tags, JSON-LD, robots.txt and the sitemap. The app itself only uses relative URLs.
 */
export interface SiteConfig {
  /** The app's public URL, ending in "/". */
  url: string;
  /** Pull requests' preview links are at `<name>.` this host; they never show up in search (`_headers`). */
  previewHost: string;
  /** Whether search engines may list the site. false makes every page say noindex. */
  indexable: boolean;
  repo: string;
  author: { name: string; url: string };
}

export const site: SiteConfig = {
  url: 'https://feelsonwheels.app/',
  previewHost: 'dev.feelsonwheels.app',
  indexable: true,
  repo: 'https://github.com/lpolito/feels-on-wheels',
  author: { name: 'Lucas Polito', url: 'https://lucaspolito.dev/' },
};
