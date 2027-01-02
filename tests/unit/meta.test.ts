import { describe, expect, test } from 'vitest';
import { loadData } from '../../src/data/load';
import { routeMeta } from '../../src/meta';
import { mainPaths, parsePath, routeTable } from '../../src/state/url';

const { wheels, locale } = loadData();
const table = routeTable(wheels);
const m = (p: string) => routeMeta(parsePath(table, p).route, table, locale);

describe('route meta (§6)', () => {
  test('§6 table', () => {
    expect(m('/')).toEqual({ title: 'Feels on Wheels: a feelings wheel to find the word for what you feel', description: locale.titles.homeDescription });
    expect(m('/happy/cheerful/playful')).toEqual({ title: 'Playful · Feels on Wheels', description: 'In the mood to joke around and have fun.' });
    expect(m('/body/chest/tight-chest/anxious').title).toBe('Anxious · Feels on Wheels');
    expect(m('/body')).toEqual({ title: 'Body sensations · Feels on Wheels', description: locale.titles.wheelDescriptions['body'] });
    expect(m('/body/chest/tight-chest')).toEqual({ title: 'Tight chest · Feels on Wheels', description: 'A tight chest can come with feelings like anxious, trapped, overwhelmed, or resentful.' });
    // An urge's label only reads after "The urge to…", so on its own the page is named with its card phrase.
    expect(m('/body/urges/give-up')).toEqual({ title: 'The urge to give up · Feels on Wheels', description: 'The urge to give up can come with feelings like hopeless, inadequate, or helpless.' });
    expect(m('/body/urges')).toEqual({ title: 'The urge to… · Feels on Wheels', description: 'What you feel pulled to do, and the feelings it can come with.' });
    expect(m('/body/urges/give-up/hopeless').title).toBe('Hopeless · Feels on Wheels');
    expect(m('/body/chest').description).toBe(`${locale.areas['chest']}: what you might notice, and the feelings it can come with.`);
    expect(m('/emoji')).toEqual({ title: 'Emojis · Feels on Wheels', description: locale.titles.wheelDescriptions['emoji'] });
    expect(m('/emoji/happy/amazed').title).toBe('Amazed · Feels on Wheels');
    expect(m('/about').title).toBe('About Feels on Wheels');
    expect(m('/nope')).toEqual({ title: 'Not found · Feels on Wheels', description: locale.titles.homeDescription });
  });

  test("a sensation's title is its label, and its description is the card's phrase and the feelings under it (search pages spec §3)", () => {
    expect(m('/body/chest/racing-heart')).toEqual({ title: 'Racing heart · Feels on Wheels', description: 'A racing heart can come with feelings like angry, attracted, scared, or excited.' });
    expect(m('/body/hands/sweaty-palms').description).toBe('Sweaty palms can come with feelings like nervous or excited.');
  });

  test('no two main addresses share a description', () => {
    const seen = new Map<string, string>();
    for (const p of mainPaths(table)) {
      const { description } = m(p);
      expect(seen.get(description), `${p} says what ${seen.get(description)} says`).toBeUndefined();
      seen.set(description, p);
    }
  });
});
