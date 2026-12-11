// @vitest-environment happy-dom
import { beforeAll, describe, expect, test } from 'vitest';
import { loadData } from '../../src/data/load';
import { setLocale } from '../../src/i18n';
import '../../src/ui/wheel-switch';
import type { FwWheelSwitch } from '../../src/ui/wheel-switch';

beforeAll(() => setLocale(loadData().locale));

const WHEELS = [{ id: 'core', label: 'Feelings', href: '/' }, { id: 'body', label: 'Body', href: '/body' }];
const mount = (): { el: FwWheelSwitch; got: unknown[] } => {
  document.body.innerHTML = '<fw-wheel-switch></fw-wheel-switch>';
  const el = document.querySelector<FwWheelSwitch>('fw-wheel-switch')!;
  const got: unknown[] = [];
  document.body.addEventListener('fw-wheel', (e) => got.push((e as CustomEvent).detail));
  el.wheels = WHEELS;
  el.current = 'core';
  return { el, got };
};
const links = (el: HTMLElement) => [...el.querySelectorAll<HTMLAnchorElement>('a')];
const THREE = [...WHEELS, { id: 'emoji', label: '🙂', name: 'Emoji', href: '/emoji' }];
/** Dispatches a click on `a` and reports whether the app took it (prevented the browser's own navigation). */
const click = (a: HTMLAnchorElement, init: MouseEventInit = {}): boolean => {
  const e = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
  a.dispatchEvent(e);
  return e.defaultPrevented;
};

describe('<fw-wheel-switch> v2.1', () => {
  test('three wheels: text and accessible names', () => {
    const { el } = mount();
    el.wheels = THREE;
    expect(links(el).map((a) => a.textContent)).toEqual(['Feelings', 'Body', '🙂']);
    expect(links(el).map((a) => a.getAttribute('aria-label'))).toEqual([null, null, 'Emoji']);
    expect(links(el).map((a) => a.getAttribute('aria-current'))).toEqual(['page', null, null]);
  });

  test('a link whose label is a symbol with a spoken name is marked, so it can be drawn larger (emoji wheel changes)', () => {
    const { el } = mount();
    el.wheels = THREE;
    expect(links(el).map((a) => a.classList.contains('fw-switch-symbol'))).toEqual([false, false, true]);
  });

  test('the highlight is one aria-hidden span before the links', () => {
    const { el } = mount();
    const thumb = el.firstElementChild!;
    expect(thumb.className).toBe('fw-switch-thumb');
    expect(thumb.getAttribute('aria-hidden')).toBe('true');
    el.current = 'body';
    el.wheels = THREE;
    expect(el.querySelectorAll('.fw-switch-thumb')).toHaveLength(1);
    expect(el.firstElementChild).toBe(thumb);
  });
});

describe('<fw-wheel-switch>', () => {
  test('one link per wheel, in order, to each wheel at rest, with aria-current on the current one', () => {
    const { el } = mount();
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe('Wheel');
    expect(links(el).map((a) => a.textContent)).toEqual(['Feelings', 'Body']);
    expect(links(el).map((a) => a.getAttribute('href'))).toEqual(['/', '/body']);
    expect(links(el).map((a) => a.getAttribute('aria-current'))).toEqual(['page', null]);
    expect(el.querySelector('[aria-pressed]')).toBeNull();
  });

  test('three wheels link to their own addresses', () => {
    const { el } = mount();
    el.wheels = THREE;
    expect(links(el).map((a) => a.getAttribute('href'))).toEqual(['/', '/body', '/emoji']);
  });

  test('a plain click on another wheel dispatches fw-wheel and is prevented', () => {
    const { el, got } = mount();
    expect(click(links(el)[1]!)).toBe(true);
    expect(got).toEqual([{ wheel: 'body' }]);
  });

  test('a plain click on the current wheel is prevented and dispatches nothing', () => {
    const { el, got } = mount();
    expect(click(links(el)[0]!)).toBe(true);
    expect(got).toEqual([]);
  });

  test('a modified click is left to the browser, on the current wheel and on another', () => {
    const { el, got } = mount();
    const kinds: MouseEventInit[] = [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }];
    for (const init of kinds) {
      for (const a of links(el)) expect(click(a, init), JSON.stringify(init)).toBe(false);
    }
    expect(got).toEqual([]);
  });

  test('setting current moves aria-current without rebuilding the links', () => {
    const { el } = mount();
    const before = links(el);
    before[1]!.focus();
    el.current = 'body';
    expect(links(el)).toEqual(before);
    expect(before.map((a) => a.getAttribute('aria-current'))).toEqual([null, 'page']);
    expect(document.activeElement).toBe(before[1]);
  });
});
