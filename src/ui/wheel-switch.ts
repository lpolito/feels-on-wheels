import { t } from '../i18n';
import { isPlainClick } from '../router';

/**
 * Spec v2 §4.1: "Feelings | Body", one option per wheel in the wheel list's order. Spec 2026-12-10 §3: each option is a
 * link to its wheel at rest (`href`), the current one marked `aria-current="page"`. A plain click is the app's: on
 * another wheel it dispatches 'fw-wheel' ({ wheel }), on the current one it does nothing. Any other click (a new tab,
 * Copy Link) is the browser's. Changing `current` only moves aria-current, so focus stays on its link.
 *
 * Spec v2.1 §4: the current option's fill is one highlight behind the links that slides to it, measured from it, so
 * any number of options and label widths work. A wheel with `name` shows `label` and is named `name`; its label is a
 * symbol (the emoji wheel's 😀), drawn larger than the words beside it.
 */
export class FwWheelSwitch extends HTMLElement {
  #links = new Map<string, HTMLAnchorElement>();
  #current = '';
  #thumb: HTMLSpanElement;
  #placed = false;
  #at = { x: 0, w: 0 };
  #resize: ResizeObserver | null = null;
  #frame = 0;

  constructor() {
    super();
    this.#thumb = document.createElement('span');
    this.#thumb.className = 'fw-switch-thumb';
    this.#thumb.setAttribute('aria-hidden', 'true');
  }

  set wheels(list: { id: string; label: string; name?: string; href: string }[]) {
    this.#links.clear();
    const els = list.map(({ id, label, name, href }) => {
      const b = document.createElement('a');
      b.href = href;
      b.textContent = label;
      if (name) {
        b.setAttribute('aria-label', name);
        b.classList.add('fw-switch-symbol');
      } else {
        // The current label is bold; the CSS keeps room for it in bold, so switching never resizes the switch.
        b.dataset.label = label;
      }
      b.addEventListener('click', (e) => {
        if (!isPlainClick(e)) return;
        e.preventDefault();
        if (id === this.#current) return;
        this.dispatchEvent(new CustomEvent('fw-wheel', { detail: { wheel: id }, bubbles: true }));
      });
      this.#links.set(id, b);
      return b;
    });
    this.replaceChildren(this.#thumb, ...els);
    this.#sync();
    this.#place(false);
  }

  set current(id: string) {
    this.#current = id;
    this.#sync();
    this.#place(this.#placed);
  }

  connectedCallback(): void {
    this.setAttribute('role', 'group');
    this.setAttribute('aria-label', t('wheelSwitch'));
    if (typeof ResizeObserver !== 'undefined') {
      this.#resize = new ResizeObserver(() => this.#place(false));
      this.#resize.observe(this);
    }
  }

  disconnectedCallback(): void {
    this.#resize?.disconnect();
    this.#resize = null;
  }

  #sync(): void {
    for (const [id, a] of this.#links) {
      if (id === this.#current) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  }

  /** Moves the highlight under the current link; without `animate` it jumps there. */
  #place(animate: boolean): void {
    const b = this.#links.get(this.#current);
    if (!b) return;
    const x = b.offsetLeft;
    const w = b.offsetWidth;
    // Anything that resizes the switch during a slide (fonts loading) makes the observer re-measure the same place,
    // and jumping there would cancel the slide that's running (final review #1). Compare numbers, not the style
    // strings: browsers normalise `translate`.
    if (this.#placed && x === this.#at.x && w === this.#at.w) return;
    if (!animate) this.setAttribute('data-instant', '');
    this.#thumb.style.translate = `${x}px 0`;
    this.#thumb.style.width = `${w}px`;
    this.#at = { x, w };
    this.#placed = true;
    if (!animate) {
      // Commit the jump before transitions come back.
      void this.offsetWidth;
      cancelAnimationFrame(this.#frame);
      this.#frame = requestAnimationFrame(() => this.removeAttribute('data-instant'));
    }
  }
}

if (!customElements.get('fw-wheel-switch')) customElements.define('fw-wheel-switch', FwWheelSwitch);
