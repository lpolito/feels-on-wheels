import { describe, expect, test } from 'vitest';
import { loadData } from '../../src/data/load';
import { routeMeta } from '../../src/meta';
import { parsePath, routeTable } from '../../src/state/url';

const { wheels, locale } = loadData();
const table = routeTable(wheels);
const m = (p: string) => routeMeta(parsePath(table, p).route, table, locale);

describe('route meta (§6)', () => {
  test('§6 table', () => {
    expect(m('/')).toEqual({ title: 'Feels on Wheels: find the word for what you feel', description: locale.titles.homeDescription });
    expect(m('/happy/cheerful/playful')).toEqual({ title: 'Playful · Feels on Wheels', description: 'In the mood to joke around and have fun.' });
    expect(m('/body/chest/tight-chest/anxious').title).toBe('Anxious · Feels on Wheels');
    expect(m('/body')).toEqual({ title: 'Body sensations · Feels on Wheels', description: locale.titles.wheelDescriptions['body'] });
    expect(m('/body/chest/tight-chest')).toEqual({ title: 'Tight chest · Feels on Wheels', description: 'Tight chest: the feelings it can come with, on the body sensations wheel.' });
    // An urge's label only reads after "The urge to…", so on its own the page is named with its card phrase.
    expect(m('/body/urges/give-up')).toEqual({ title: 'The urge to give up · Feels on Wheels', description: 'The urge to give up: the feelings it can come with, on the body sensations wheel.' });
    expect(m('/body/urges')).toEqual({ title: 'The urge to… · Feels on Wheels', description: 'What you feel pulled to do, and the feelings it can come with.' });
    expect(m('/body/urges/give-up/hopeless').title).toBe('Hopeless · Feels on Wheels');
    expect(m('/body/chest').description).toBe(`${locale.areas['chest']}: what you might notice, and the feelings it can come with.`);
    expect(m('/emoji')).toEqual({ title: 'Emojis · Feels on Wheels', description: locale.titles.wheelDescriptions['emoji'] });
    expect(m('/emoji/happy/amazed').title).toBe('Amazed · Feels on Wheels');
    expect(m('/about').title).toBe('About Feels on Wheels');
    expect(m('/nope')).toEqual({ title: 'Not found · Feels on Wheels', description: locale.titles.homeDescription });
  });
});
