import { data } from './boot';
import { createAnnouncer } from './a11y/announce';
import { installFocusTracking, moveFocus } from './a11y/focus';
import { announceFor, createA11yTree, type A11yTree } from './a11y/tree';
import { createCameraController, isPortrait, openedHalfHeight, restView, sharedSizes, type CameraController, type CameraOpts } from './camera';
import { createController, type Controller } from './controller';
import { glideDone, glideStep, type Edges } from './model/glide';
import { flatAt, LIFT_MS, progressAt } from './model/lift';
import { createUnfold, type Unfold } from './model/unfold';
import { t, wheelText } from './i18n';
import { attachGestures } from './input/gestures';
import { keyTarget, routeKey } from './input/route';
import { TAU, drawWidthOf, normAngle, overDisc, type Viewport } from './model/geometry';
import { buildLayout, homes, litMask, type Layout, type Path } from './model/layout';
import { routeMeta } from './meta';
import { inAppLink } from './router';
import { buildFillTable, inkFor, readPalette } from './render/colors';
import { createSpriteCache } from './render/sprites';
import { createWheelRenderer, emojiRise, labelFont, type WheelRenderer } from './render/wheel';
import { createStore, initialState, withFrom, type Action, type State, type Store } from './state/store';
import { createHistoryWriter, historyOp } from './state/history';
import { formatRoute, parsePath, pathOf, routeTable, stateFor, type Route } from './state/url';
import type { FwBackTo } from './ui/back-to';
import type { FwCard } from './ui/card';
import { cardModel, type JumpContext } from './ui/card-model';
import type { FwHint, HintContent } from './ui/hint';
import { shareLink } from './ui/share';
import { applyPref, readPref, resolvedTheme, safeStorage, themeName, writePref, type ThemePref } from './ui/theme';
import type { FwToolbar } from './ui/toolbar';
import type { FwWheelSwitch } from './ui/wheel-switch';
import './ui/back-to';
import './ui/card';
import './ui/hint';
import './ui/toolbar';
import './ui/wheel-switch';

const FADE_MS = 150;
const PULSE_MS = 180;

const $ = <T extends Element>(sel: string): T => document.querySelector<T>(sel)!;
// Keys and focus spec: the app's own focus moves draw no ring after a tap (src/a11y/focus.ts).
installFocusTracking();
const media = (q: string): MediaQueryList => matchMedia(q);

// ── Wheels (spec v2 §7) ──────────────────────────────────────────────────
const { feelings } = data;
const wheelIds = data.wheels.map((w) => w.id);
/** Known-issues spec §3: worked out once from the wheel list, so every wheel rests in the same view. */
const shared = sharedSizes(data.wheels);
const firstId = wheelIds[0]!;
/** Each feeling's first place on the first wheel: its color and jump target on other wheels (spec v2 §5.1, §6.2). */
const home = homes(buildLayout(data.wheels[0]!));
/** Every center node's hue across all wheels (spec v2 §5.2). */
const hueNames = data.wheels.flatMap((w) => w.children.map((n) => n.hue!));
/** The first wheel keeps inheriting hues from its center; later wheels color feelings from their home (Task 2 ruling). */
const layoutFor = (id: string): Layout =>
  buildLayout(data.wheels.find((w) => w.id === id)!, id === firstId ? undefined : home);
/** Every real path (URL redesign spec §1); the same table the build and the Worker use. */
const table = routeTable(data.wheels);

const root = document.documentElement;
const app = $<HTMLElement>('#app');
const stage = $<HTMLElement>('#stage');
const float = $<HTMLElement>('#float');
const canvas = $<HTMLCanvasElement>('#wheel');
const card = $<FwCard>('fw-card');
// Keys and focus spec: the card's feeling words link to their own addresses.
card.hrefFor = (wheel, path) => formatRoute(table, { kind: 'wheel', wheel, path });
const hint = $<FwHint>('fw-hint');
const toolbar = $<FwToolbar>('fw-toolbar');
/**
 * Wheel and card spec §2: after a card's jump to another wheel, "Back to the body wheel" above the card. `origin` is
 * the opened word jumped from, `at` the word the jump opened; anything but that word, opened, drops it.
 */
const backToEl = $<FwBackTo>('fw-back-to');
let backTo: { origin: { wheel: string; path: Path }; at: { wheel: string; index: number } } | null = null;
/** The jump's history entry says so, so the pill's plain click can be a Back (like About's IN_APP). */
const JUMP = { fwJump: true };
/** The pill's Back is on its way (until popstate). */
let backGoing = false;
const wheelSwitch = $<FwWheelSwitch>('fw-wheel-switch');
wheelSwitch.wheels = data.wheels.map((w) => ({
  id: w.id, label: wheelText(w.id).switch, name: wheelText(w.id).switchName, href: formatRoute(table, { kind: 'wheel', wheel: w.id, path: null }),
}));
const themeMeta = $<HTMLMetaElement>('#theme-color');
const announce = createAnnouncer($<HTMLElement>('#announcer'));
const storage = safeStorage();

const reducedMotion = media('(prefers-reduced-motion: reduce)');
const darkScheme = media('(prefers-color-scheme: dark)');
const moreContrast = media('(prefers-contrast: more)');
const forcedColors = media('(forced-colors: active)');
/** Which instruction the start message gives: touch screens or a mouse and keyboard. */
const coarse = media('(pointer: coarse)');
const hintFor = (text: ReturnType<typeof wheelText>): string => (coarse.matches ? text.hintTouch : text.hintPointer);

// WebKit can run this module before the stylesheets apply (seen on a busy machine). The palette, the stage size
// and the phone/desktop start all read them, so wait for the page's load event when the tokens are missing.
if (!getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() && document.readyState !== 'complete') {
  await new Promise((resolve) => addEventListener('load', resolve, { once: true }));
}
/** The canvas doesn't inherit the page's font, so the wheel is given it. Read once the stylesheets apply (above). */
const fontFamily = getComputedStyle(document.body).fontFamily;

// ── The mounted wheel ────────────────────────────────────────────────────
// Only one wheel is live. mount() replaces all of these; everything else reaches them through these bindings, never
// by capturing an object, so a switched-away wheel can be collected (spec v2 §4.2, plan Review Focus 6).
let layout!: Layout;
let store!: Store;
let camera!: CameraController;
let controller!: Controller;
let renderer!: WheelRenderer;
let unfold!: Unfold;
/** When cells last moved while opening; 0 at rest. */
let unfoldedAt = 0;
let tree!: A11yTree;
let jump: JumpContext | undefined;
let allLit!: Uint8Array;
let lit!: Uint8Array;
let prevLit!: Uint8Array;
let fadeStart = -Infinity;
/** Spin preview: the floating outline's edges (null when not previewing), the last frame's time, and the lift's state. */
let glideEdges: Edges | null = null;
let lastFrameAt = 0;
let previewing = false;
let liftStart = -Infinity;
let lastFlat = 0;
let pulseStart = -Infinity;
/** URL redesign spec §3: About is showing. The wheel is hidden as it was, keeps its state and doesn't draw. */
let onAbout = false;
/** The wheel was mounted while About hid it (a first load at /about), so it measured nothing. */
let mountedHidden = false;

/** Spec 2026-12-10 §4: the one even space around the wheel and the box; mirrors --space in app.css. */
const SPACE_REM = 1.5;
/** The resting wheel is drawn this far inside its space on every side. */
const WHEEL_INSET_PX = 8;

function measure(): { vp: Viewport; opts: CameraOpts } {
  const box = stage.getBoundingClientRect();
  const whole = app.getBoundingClientRect();
  const remPx = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  // Spec v2.1 §6.1: the one portrait rule, matching the stylesheet's container query.
  const portrait = isPortrait(whole);
  // v2.2.1: the app's left padding is env(safe-area-inset-left), a sideways phone's notch.
  const notch = Number.parseFloat(getComputedStyle(app).paddingLeft) || 0;
  // Spec v2.2 §3.1–§3.2: the canvas is the whole stage; sideways, the camera aims left of the card itself, so a
  // safe-area inset that pushes the card left can't cover the opened word. Spec 2026-12-10 §4: sideways, the space
  // starts the side space in from the left (or past the notch), and ends the one space before the box, both measured to
  // the wheel's drawn edge. The side space is --side, not the box's margin, which may be a right inset instead.
  const f = float.getBoundingClientRect();
  const side = Number.parseFloat(getComputedStyle(float).getPropertyValue('--side')) || 0;
  const left = portrait ? notch : Math.max(notch, side - WHEEL_INSET_PX);
  const right = portrait ? box.width : f.left - box.left - SPACE_REM * remPx + WHEEL_INSET_PX;
  const width = Math.max(right - left, 1);
  const { height } = box;
  const vp = { left, width, height, radius: Math.max(Math.min(width, height) / 2 - WHEEL_INSET_PX, 1), drawWidth: box.width };
  return { vp, opts: { remPx, portrait, rest: restView(shared.outerArc, vp, whole), openedY: null, sideCoreWidth: shared.coreWidth } };
}

let vp!: Viewport;
let opts!: CameraOpts;

// ── Rendering ────────────────────────────────────────────────────────────
const makeCanvas = (w: number, h: number): HTMLCanvasElement | OffscreenCanvas =>
  typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
/** Shared by every wheel: keyed on label, size and color (spec v1.2 §7). */
const sprites = createSpriteCache(makeCanvas, 600, labelFont(fontFamily));
/** The emoji font's rise (emoji wheel changes), read once, the first time the emoji wheel is drawn. */
let rise: number | undefined;
/** Spec §4.2: cells fade only while a word is opened. */
const litFor = (s: State): Uint8Array => (s.opened ? litMask(layout, s.selected) : allLit);
const openedKey = (s: State): number | null => (s.opened ? s.selected : null);
let pendingDraw = 0;
const TEST = import.meta.env.MODE === 'test';
const drawTimes: number[] = [];

/** True when the tree has keyboard focus: `:focus-visible`, and not focus the app moved after a pointer press. */
function treeFocusVisible(): boolean {
  const el = document.activeElement;
  return el instanceof HTMLElement && el.closest('#a11y-tree') !== null && el.matches(':focus-visible') && !el.hasAttribute('data-quiet-focus');
}

function frame(): void {
  pendingDraw = 0;
  if (onAbout) return;
  const s = store.get();
  const now = performance.now();
  // Before anything reads a cell's angles or edges.
  unfold.show(controller.preview());
  if (unfold.moving) {
    controller.shift(unfold.step(unfoldedAt === 0 ? 1000 / 60 : now - unfoldedAt, controller.held()));
    unfoldedAt = unfold.moving ? now : 0;
  }
  const fadeT = reducedMotion.matches ? 1 : Math.min(1, (now - fadeStart) / FADE_MS);
  const pulseT = reducedMotion.matches ? 1 : Math.min(1, (now - pulseStart) / PULSE_MS);
  // The loop idles between spins, so a gap since the last frame is not a frame's worth of time.
  const dt = glideEdges !== null && lastFrameAt !== 0 ? Math.min(now - lastFrameAt, 50) : 0;
  lastFrameAt = now;
  const seg = controller.preview();
  let preview: { segment: number; edges: Edges } | null = null;
  let glideMoving = false;
  if (seg !== null) {
    const target = { a0: layout.segments[seg]!.start, a1: layout.segments[seg]!.end };
    // The outline starts on the word that was open, then glides to the one at 3 o'clock.
    const from = s.selected !== null ? layout.segments[s.selected]! : null;
    glideEdges = glideStep(glideEdges ?? (from ? { a0: from.start, a1: from.end } : target), target, dt, !reducedMotion.matches);
    preview = { segment: seg, edges: glideEdges };
    glideMoving = !glideDone(glideEdges, target);
  } else glideEdges = null;
  if ((seg !== null) !== previewing) {
    previewing = seg !== null;
    // Restart the ease from the flatness the lift has now, on the new direction's curve, so a reversal never pops.
    liftStart = now - progressAt(previewing, lastFlat) * LIFT_MS;
  }
  const liftP = reducedMotion.matches ? 1 : Math.min(1, (now - liftStart) / LIFT_MS);
  const flatT = flatAt(previewing, liftP);
  lastFlat = flatT;
  const t0 = TEST ? now : 0;
  renderer.draw({
    cam: camera.current, vp, lit, prevLit, fadeT, pulseT,
    selected: s.selected, opened: s.opened,
    remPx: opts.remPx, moreContrast: moreContrast.matches,
    keyboardFocus: treeFocusVisible(), preview, flatT,
  });
  if (TEST) {
    drawTimes.push(performance.now() - t0);
    if (drawTimes.length > 5000) drawTimes.splice(0, 2500);
  }
  if (fadeT < 1 || pulseT < 1 || glideMoving || liftP < 1 || unfold.moving) requestDraw();
}

function requestDraw(): void {
  if (pendingDraw === 0) pendingDraw = requestAnimationFrame(drawQueued);
}

/** A camera frame queued for this vsync draws it, so the queued draw gives way rather than drawing it twice. */
function drawQueued(): void {
  if (camera.framePending) pendingDraw = 0;
  else frame();
}

/** Draw in this task: resizing clears the canvas, and waiting a frame would paint it blank. */
function drawNow(): void {
  if (pendingDraw !== 0) cancelAnimationFrame(pendingDraw);
  frame();
}

// ── Theme ────────────────────────────────────────────────────────────────
let themePref: ThemePref = readPref(storage);

function refreshColors(): void {
  applyPref(themePref, document.documentElement);
  const palette = readPalette(document.documentElement, hueNames);
  const theme = resolvedTheme(themePref, darkScheme);
  renderer.setColors(buildFillTable(palette, layout.rings.length, theme, { moreContrast: moreContrast.matches }), palette);
  // Spec v1.2 §5.2: hover ink per hue. Forced colors use the system's own link colors instead.
  card.inks = palette.forced
    ? {}
    : Object.fromEntries(Object.entries(palette.hues).map(([hue, base]) => [hue, inkFor(base, theme, palette.surface)]));
  // Spec §5.3: the browser chrome follows the resolved theme, including the manual override.
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (bg) themeMeta.content = bg;
  requestDraw();
}

for (const mq of [darkScheme, moreContrast, forcedColors]) mq.addEventListener('change', refreshColors);
coarse.addEventListener('change', () => renderUi(store.get()));
toolbar.theme = themePref;
app.addEventListener('fw-theme', (e) => {
  themePref = (e as CustomEvent<ThemePref>).detail;
  toolbar.theme = themePref;
  writePref(storage, themePref);
  refreshColors();
  // Spec v1.3 §6.2: a changed button name isn't reliably read out, so announce the new choice.
  announce(themeName(themePref));
});

// ── Accessible tree, card, hint, toolbar ─────────────────────────────────
/**
 * One-line card spec (2026-12-10) §3: on not found the wheel is already at rest, so Start over's clear changes no state
 * and onState never ends not found. It goes to the wheel's base address instead, replacing the mistyped one.
 */
const dispatch = (a: Action): void => {
  if (a.type === 'clear' && notFound !== null) applyRoute({ kind: 'wheel', wheel: layout.wheelId, path: null }, 'replace');
  else store.dispatch(a);
};
app.addEventListener('fw-action', (e) => dispatch((e as CustomEvent<Action>).detail));
app.addEventListener('fw-focus-lost', () => tree.focusSelected());

// Spec v1.2 §3.6: keys work from the page, the wheel and the card's and toolbar's buttons. Buttons keep Enter and
// Space; inputs, selects and textareas keep everything but Escape.
document.addEventListener('keydown', (e) => {
  // On About the keys are the page's (scrolling, links), not the hidden wheel's.
  if (e.defaultPrevented || onAbout) return;
  const action = routeKey(e.key, keyTarget(e.target as Element | null), e.metaKey || e.ctrlKey || e.altKey);
  if (!action) return;
  e.preventDefault();
  // Question-first spec §3: from nothing, a key from outside the tree selects the word at 3 o'clock.
  dispatch(withFrom(action, controller.coreAtThree()));
});

// The ring follows keyboard focus; draws are a frame later, so the quiet mark is already cleared by then.
for (const type of ['focusin', 'focusout']) document.addEventListener(type, requestDraw);
document.addEventListener('keydown', requestDraw, true);

// A mouse click on the wheel puts keyboard focus in the tree, so the arrows work at once.
canvas.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse') tree.focusSelected();
});

// Spec v1.3 §3.5: the grab cursor only over the wheel's disc. Dragging still spins from anywhere.
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') canvas.classList.toggle('fw-over-disc', overDisc(camera.current, vp, e.offsetX, e.offsetY));
});
canvas.addEventListener('pointerleave', () => canvas.classList.remove('fw-over-disc'));

// Spec v2.2 §3.1: the card's column is the wheel's canvas now, so a click on its empty space is the wheel's own tap
// off the wheel (close, then clear), which replaces v1.3 §3.4's click handler on #app.

/**
 * URL redesign spec §7: the word a not-found path named, shown in place of the start message until the state first
 * changes. Null otherwise.
 */
let notFound: { word: string } | null = null;

/**
 * Spec v1.3 §3.1 and v2 §4.1: the message shows exactly when nothing is selected, with a link to another wheel; share
 * spec 2026-11-15 §4: and a line linking to About, on not found too.
 */
function hintContent(s: State): HintContent {
  if (s.selected !== null) return null;
  const text = wheelText(layout.wheelId);
  const wheel = data.suggests[layout.wheelId]!;
  // Spec v2.1 §6.3: the other wheel's own URL, so a new tab opens that wheel.
  const href = formatRoute(table, { kind: 'wheel', wheel, path: null });
  const about = { label: t('about'), href: formatRoute(table, { kind: 'about' }) };
  const usual = { title: text.hintTitle, text: hintFor(text), link: { label: text.hintLink, wheel, href }, about };
  if (notFound === null) return usual;
  return { ...usual, title: t('notFoundTitle'), lead: `${t('notFoundText', { word: notFound.word })} `, variant: 'notFound' };
}

/**
 * Spec v1.2 §4.2: the phone card's height cap leaves room above the card for the opened cell. Known issues, round three:
 * the cell is centered below the controls, not in that room, so on short phones its edges may fall under the card.
 */
function setOpenedHalf(s: State): void {
  const half = s.opened && s.selected !== null ? openedHalfHeight(layout, s.selected, vp, opts) : 0;
  app.style.setProperty('--opened-half', `${half}px`);
}

/**
 * Spec v1.3 §4.2: on portrait stages, the stage y that centers the opened word above the card once fully unfolded.
 * Known issues, round three (Lucas, 2026-11-18): halfway between the bottom of the controls (the switch and the
 * toolbar float over the wheel) and the top of the card, not the top of the stage. Null when nothing is opened or the
 * stage isn't portrait.
 */
function openedYFor(s: State): number | null {
  if (!s.opened || !opts.portrait) return null;
  return openedYForHeight(card.unfoldedHeight());
}

/** The opened word's stage y for a card that unfolds to `unfolded` px (capped like the card itself). */
function openedYForHeight(unfolded: number): number {
  const stageTop = stage.getBoundingClientRect().top;
  const top = Math.max(wheelSwitch.getBoundingClientRect().bottom, toolbar.getBoundingClientRect().bottom);
  const cap = Number.parseFloat(getComputedStyle(float).maxHeight);
  const height = Math.min(unfolded, Number.isFinite(cap) ? cap : Infinity);
  const cardTop = float.getBoundingClientRect().bottom - height;
  return (top + cardTop) / 2 - stageTop;
}

/** Re-measures the opened word's place after the card renders, and springs the camera to it. */
function placeOpened(s: State): void {
  const y = openedYFor(s);
  opts = { ...opts, openedY: y };
  controller.setOpenedY(y);
}

function renderUi(s: State): void {
  // First, so focus is moved once: the card, message and toolbar may hand focus back to the tree below (fw-focus-lost).
  tree.update(s);
  setOpenedHalf(s);
  card.model = cardModel(layout, feelings, s, jump);
  hint.content = hintContent(s);
  // One-line card spec (2026-12-10) §3: Start over shows on not found too (dispatch ends not found on its clear).
  toolbar.startOver = s.selected !== null || notFound !== null;
  app.dataset['mode'] = s.view.mode;
  renderBackTo(s);
}

/** Wheel and card spec §2: the pill shows only while the word the jump opened is still the opened word. */
function renderBackTo(s: State): void {
  if (backTo && !(layout.wheelId === backTo.at.wheel && s.opened && s.selected === backTo.at.index)) backTo = null;
  const hadFocus = backToEl.contains(document.activeElement);
  backToEl.target = backTo === null ? null : {
    href: formatRoute(table, { kind: 'wheel', wheel: backTo.origin.wheel, path: backTo.origin.path }),
    label: wheelText(backTo.origin.wheel).backTo ?? '',
  };
  // Hidden with focus on it (its own Back, a key): focus goes to the card it sat above, or the wheel.
  if (hadFocus && backTo === null) {
    if (card.hidden) tree.focusSelected();
    else card.focusToggle();
  }
}

// ── URL & history (URL redesign spec §1, §6; history rule spec 2026-11-14) ──────────────────────────
const writer = createHistoryWriter(history, () => performance.now(), () => location.pathname);
const routeOf = (s: State): Extract<Route, { kind: 'wheel' }> => ({ kind: 'wheel', wheel: layout.wheelId, path: pathOf(layout, s) });
const urlFor = (s: State): string => formatRoute(table, routeOf(s));
const showTitle = (route: Route): void => {
  document.title = routeMeta(route, table, data.locale).title;
};

/** Writes the mounted wheel's URL for `s` (dropping any query) and its title. */
function writeUrl(how: 'push' | 'replace', s: State, entry?: unknown): void {
  if (how === 'push') writer.push(urlFor(s), entry);
  else writer.replace(urlFor(s));
  showTitle(routeOf(s));
}

function onState(s: State, prev: State, a: Action): void {
  // Spec §7: the first change after not found ends it and replaces its address, even one that names no word.
  const leftNotFound = notFound !== null && a.type !== 'restore';
  if (leftNotFound) notFound = null;
  if (openedKey(s) !== openedKey(prev)) {
    prevLit = lit;
    lit = litFor(s);
    fadeStart = performance.now();
    if (openedKey(s) !== null) pulseStart = fadeStart;
    // A newly opened word starts fully lifted.
    previewing = false;
    liftStart = -Infinity;
    lastFlat = 0;
  }
  unfold.open(s.selected, s.opened);
  if (reducedMotion.matches) controller.shift(unfold.finish(controller.held()));
  const message = announceFor(layout, prev, s);
  if (message) announce(message);
  renderUi(s);
  placeOpened(s);
  requestDraw();
  // Hidden behind About, the wheel never rewrites About's entry.
  if (onAbout) return;
  // History rule spec: the first change on not found replaces the mistyped address, whatever the rule says.
  const op = leftNotFound ? 'replace' : historyOp(prev, s, a);
  if (op !== 'none') writeUrl(op, s);
}

// ── Mounting a wheel (spec v2 §4.2) ──────────────────────────────────────
const live: WeakRef<object>[] = [];

/** A fresh, empty tree root: the old one, and the listeners createA11yTree put on it, go with the old wheel. */
function freshTreeRoot(): HTMLElement {
  const old = $<HTMLElement>('#a11y-tree');
  const root = document.createElement('div');
  root.id = 'a11y-tree';
  old.replaceWith(root);
  return root;
}

/** Unsubscribes the mounted store from onState; a late dispatch to an old store (a pinch's end timer) then goes nowhere. */
let unsubscribe: () => void = () => {};

function mount(next: Layout, initial: State, intro: boolean): void {
  camera?.stop();
  unsubscribe();
  layout = next;
  // Opened before the camera is made, so a link's word is centered where it will stay.
  unfold = createUnfold(layout);
  unfold.open(initial.selected, initial.opened);
  unfold.finish(null);
  unfoldedAt = 0;
  mountedHidden = onAbout;
  // Emoji wheel spec §2: the emoji wheel's card never jumps (cardModel ignores a jump there too).
  jump = layout.wheelId === firstId || layout.labels === 'emoji' ? undefined : { wheel: firstId, home };
  ({ vp, opts } = measure());
  store = createStore(layout, initial);
  camera = createCameraController({
    now: () => performance.now(),
    raf: (cb) => requestAnimationFrame(cb),
    caf: (id) => cancelAnimationFrame(id),
    reducedMotion: () => reducedMotion.matches,
  });
  camera.onFrame(() => {
    if (pendingDraw !== 0) cancelAnimationFrame(pendingDraw);
    frame();
  });
  controller = createController(layout, store, camera, vp, opts);
  if (layout.labels === 'emoji') rise ??= emojiRise(makeCanvas, labelFont(fontFamily));
  renderer = createWheelRenderer(canvas, layout, undefined, sprites, rise, fontFamily);
  allLit = litMask(layout, null);
  lit = litFor(store.get());
  prevLit = lit;
  fadeStart = -Infinity;
  pulseStart = -Infinity;
  // A wheel switched to mid-spin starts with no outline and its opened word fully lifted.
  glideEdges = null;
  previewing = false;
  liftStart = -Infinity;
  lastFlat = 0;
  tree = createA11yTree(freshTreeRoot(), layout, dispatch, () => controller.coreAtThree(), () => card.focusToggle());
  camera.onSettle(() => {
    tree.rest();
    // A spin that ends on the same word changes no store state, but the floating outline must go.
    requestDraw();
  });
  unsubscribe = store.subscribe(onState);
  wheelSwitch.current = layout.wheelId;

  renderer.resize(drawWidthOf(vp), vp.height, devicePixelRatio || 1);
  refreshColors();
  renderUi(store.get());
  // A deep link on a phone starts with the opened word already above its card.
  opts = { ...opts, openedY: openedYFor(store.get()) };
  controller.setViewport(vp, opts);
  if (intro && opts.rest !== 'whole' && !reducedMotion.matches) controller.playIntro();
  drawNow();
  if (TEST) live.push(new WeakRef(layout), new WeakRef(store));}

// ── Routes (URL redesign spec §2, §3) ────────────────────────────────────
let aboutHeading = $<HTMLElement>('#about h1');
let backLink = $<HTMLAnchorElement>('#about .about-back a');
/** About rework: the heading links home like a site title, so it starts fresh (Start over's clear), not a Back. */
let homeLink = $<HTMLAnchorElement>('#about .about-home');
// TRIAL: About's text comes from /about, asked for once the app has started, and waited for if it's opened sooner.
let aboutReady = !$<HTMLElement>('#about').hasAttribute('data-stub');
let aboutLoad: Promise<void> | null = null;
let aboutMain: HTMLElement | null = null;
function placeAbout(): void {
  if (!aboutMain) return;
  $('#about').replaceWith(aboutMain);
  aboutHeading = $<HTMLElement>('#about h1');
  backLink = $<HTMLAnchorElement>('#about .about-back a');
  homeLink = $<HTMLAnchorElement>('#about .about-home');
  aboutMain = null;
}
function loadAbout(): Promise<void> {
  return (aboutLoad ??= fetch('/about').then(async (r) => {
    if (!r.ok) throw new Error(String(r.status));
    const main = new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('#about');
    if (!main) throw new Error('no About');
    // Kept out of the page until About is opened, so search engines that run the app don't find it on every page.
    aboutMain = document.adoptNode(main) as HTMLElement;
    aboutReady = true;
  }).catch((e: unknown) => { aboutLoad = null; throw e; }));
}
/** About's history entry says it was opened from inside the app, so "Back to the wheel" can be a Back (spec §3). */
const IN_APP = { fwInApp: true };
/** The control that opened About; it gets focus back when About closes (WCAG 2.4.3). */
let opener: HTMLElement | null = null;

/**
 * About (spec §3): the wheel hides as it is, with any spin landed first so its URL is final, and the back link
 * points at it. Focus goes to the heading unless this is the first load.
 */
function showAbout(how: 'push' | 'replace' | 'none', from?: Element): void {
  placeAbout();
  const firstLoad = layout === undefined;
  // Wheel and card spec §2: About is navigating, so the pill goes.
  backTo = null;
  backToEl.target = null;
  const entering = !onAbout;
  if (entering && !firstLoad) {
    // From Back or Forward the address is already About's, so the landing must not write over its entry.
    if (how === 'none') onAbout = true;
    controller.shift(unfold.finish(controller.held()));
    controller.land();
    camera.stop();
    // A spin stopped here never settles: the word at 3 o'clock becomes tabbable now, for the return.
    tree.rest();
    const active = from ?? document.activeElement;
    opener = active instanceof HTMLElement && app.contains(active) ? active : null;
  }
  onAbout = true;
  root.dataset['route'] = 'about';
  if (firstLoad) mount(layoutFor(firstId), initialState, false);
  backLink.href = urlFor(store.get());
  if (entering) {
    scrollTo(0, 0);
    if (!firstLoad) moveFocus(aboutHeading);
  }
  const url = formatRoute(table, { kind: 'about' });
  if (how === 'push') writer.push(url, IN_APP);
  else if (how === 'replace') writer.replace(url);
  showTitle({ kind: 'about' });
}

/**
 * The one place a route is shown: mounts its wheel when another is showing (playing the intro on a first load or a
 * switch to a wheel at rest), else restores the state on this wheel; then writes the URL (`how`) and the title.
 * Not found is its wheel at rest with the not-found message, at the path as typed (`link.path` for a link).
 */
function applyRoute(route: Route, how: 'push' | 'replace' | 'none', link?: { path: string; from: Element }, entry?: unknown): void {
  if (route.kind === 'about') {
    if (aboutReady) showAbout(how, link?.from);
    else loadAbout().then(() => showAbout(how, link?.from), () => location.assign('/about'));
    return;
  }
  const firstLoad = layout === undefined;
  const leaving = onAbout;
  if (leaving) {
    onAbout = false;
    root.dataset['route'] = 'wheel';
    // Shown again at its size; mounted while hidden, it measured nothing, so it mounts again as it is.
    if (route.wheel === layout.wheelId) {
      if (mountedHidden) mount(layout, store.get(), false);
      else remeasure(false);
    }
  }
  const wheelPath = route.kind === 'wheel' ? route.path : null;
  notFound = route.kind === 'notFound' ? { word: route.word } : null;
  if (firstLoad || route.wheel !== layout.wheelId) {
    const next = layoutFor(route.wheel);
    const opened = wheelPath === null ? null : stateFor(next, wheelPath);
    mount(next, opened ?? initialState, opened === null && notFound === null && (firstLoad || how !== 'none'));
    if (!firstLoad && notFound === null) {
      announce(opened === null ? wheelText(route.wheel).name : announceFor(layout, initialState, opened) ?? wheelText(route.wheel).name);
    }
  } else {
    const cur = store.get();
    // Back to a wheel's base URL: the whole wheel, keeping the last selection (spec v1.2 §3.1).
    const restored = notFound !== null ? initialState
      : (wheelPath === null ? null : stateFor(layout, wheelPath)) ?? { ...cur, opened: false, view: { mode: 'wheel' } as const };
    store.dispatch({ type: 'restore', state: restored });
    renderUi(store.get());
  }
  if (notFound !== null) {
    const text = wheelText(layout.wheelId);
    announce(`${t('notFoundTitle')} ${t('notFoundText', { word: notFound.word })} ${hintFor(text).replace('{link}', text.hintLink)}`);
  }
  if (how === 'none') showTitle(route);
  else if (route.kind === 'wheel') writeUrl(how, store.get(), entry);
  else {
    writer[how](link?.path ?? location.pathname);
    showTitle(route);
  }
  if (leaving) {
    const back = opener;
    opener = null;
    if (back) moveFocus(back);
    if (!back || document.activeElement !== back) tree.focusSelected();
  }
}

/**
 * Spec §2: a plain click on a same-origin link is shown in the app, the hint's About link included (its link to the
 * other wheel handles its own). A link to the address already showing changes nothing, and "Back to the wheel" on an
 * About opened in the app is a Back.
 * About's heading link starts fresh: home, then Start over's clear, which adds no entry since the address stays /.
 */
document.addEventListener('click', (e) => {
  const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
  if (!(a instanceof HTMLAnchorElement)) return;
  const url = inAppLink(e, { href: a.href, target: a.target, download: a.hasAttribute('download') }, location.origin);
  if (!url) return;
  e.preventDefault();
  if (a === backLink && (history.state as { fwInApp?: unknown } | null)?.fwInApp) history.back();
  else if (url.pathname !== location.pathname) applyRoute(parsePath(table, url.pathname).route, 'push', { path: url.pathname, from: a });
  if (a === homeLink) dispatch({ type: 'clear' });
});

/** Spec v2 §4.2: switching always starts fresh (or, from a jump link, opens that word) and pushes history (history rule spec), except from not found. */
app.addEventListener('fw-wheel', (e) => {
  const { wheel: id, path } = (e as CustomEvent<{ wheel: string; path?: Path }>).detail;
  if (!wheelIds.includes(id) || (id === layout.wheelId && path === undefined)) return;
  const from = e.target;
  const opened = path !== undefined && table.wheels.get(id)!.has(path);
  // Wheel and card spec §2: a jump from an opened word on the card can be gone back from.
  const origin = from === card && opened ? pathOf(layout, store.get()) : null;
  const originWheel = layout.wheelId;
  // History rule spec: on not found, the message's own link replaces the mistyped address, so Back never returns to it.
  applyRoute({ kind: 'wheel', wheel: id, path: opened ? path! : null }, notFound !== null ? 'replace' : 'push', undefined, origin !== null ? JUMP : undefined);
  const at = store.get().selected;
  if (origin !== null && at !== null) {
    backTo = { origin: { wheel: originWheel, path: origin }, at: { wheel: layout.wheelId, index: at } };
    renderBackTo(store.get());
  }
  // Focus: the switch keeps its own link; the message's link and the card's jump are rebuilt, so focus follows.
  if (from === hint) hint.focusLink();
  else if (from === card && !opened) tree.focusSelected();
});

/**
 * Share spec 2026-11-15 §1-3: the toolbar's Share shares the home page, whatever wheel is showing; an opened word's
 * card shares that word's own address. Without a share sheet the link is copied: the button says so, and so does the
 * announcer, since its label is hidden from screen readers.
 */
app.addEventListener('fw-share', (e) => {
  const detail = (e as CustomEvent<{ what: 'site' } | { what: 'word'; wheel: string; path: Path }>).detail;
  const target = e.target as FwToolbar | FwCard;
  const route: Route = detail.what === 'site'
    ? { kind: 'wheel', wheel: table.first, path: null }
    : { kind: 'wheel', wheel: detail.wheel, path: detail.path };
  const title = routeMeta(route, table, data.locale).title;
  const url = new URL(detail.what === 'site' ? '/' : formatRoute(table, route), location.origin).href;
  void shareLink({ title, url }).then((result) => {
    if (result !== 'copied') return;
    target.showCopied();
    announce(t('linkCopied'));
  });
});

/**
 * Wheel and card spec §2: the pill goes back to the word jumped from. The jump marked its entry, so that's a Back;
 * without the mark (a replaced entry), it opens the word as a new entry.
 */
app.addEventListener('fw-back', () => {
  const b = backTo;
  if (b === null || backGoing) return;
  // Focus goes to the card's toggle, which keeps it as the card rebuilds for the word it returns to (a click doesn't
  // focus a link in Safari).
  card.focusToggle();
  if ((history.state as { fwJump?: unknown } | null)?.fwJump) {
    // The pill stays until the Back lands (popstate), taking a double click's second click so it can't go back twice
    // or fall through to the wheel.
    backGoing = true;
    history.back();
  } else {
    applyRoute({ kind: 'wheel', wheel: b.origin.wheel, path: b.origin.path }, 'push');
  }
});

addEventListener('popstate', () => {
  // Wheel and card spec §2: Back or Forward is navigating, so the pill goes; focus on it moves to the card first.
  backTo = null;
  backGoing = false;
  renderBackTo(store.get());
  // A rebuilt tree drops focus to <body> (WCAG 2.4.3); put it back on the new tree.
  const treeHadFocus = $<HTMLElement>('#a11y-tree').contains(document.activeElement);
  applyRoute(parsePath(table, location.pathname).route, 'none');
  if (treeHadFocus && !$<HTMLElement>('#a11y-tree').contains(document.activeElement)) tree.focusSelected();
});

// ── Input & resize ───────────────────────────────────────────────────────
attachGestures(canvas, (intents) => {
  controller.handle(intents);
  // A tap on a spinning wheel stops it ("stop here"), and a stopped spin never settles: catch the tree up.
  if (!camera.moving && intents.some((i) => i.type === 'tap')) tree.rest();
});

/** `onlyIfChanged`: skip when the viewport and options measure the same (the card resizing as it unfolds). */
function remeasure(onlyIfChanged: boolean): void {
  // Hidden behind About, the stage measures 0: keep the last real size (spec §3).
  const box = stage.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return;
  const next = measure();
  if (onlyIfChanged && next.vp.width === vp.width && next.vp.height === vp.height && drawWidthOf(next.vp) === drawWidthOf(vp)
    && next.opts.remPx === opts.remPx && next.opts.portrait === opts.portrait && next.opts.rest === opts.rest
    && next.vp.left === vp.left) return;
  ({ vp, opts } = next);
  renderer.resize(drawWidthOf(vp), vp.height, devicePixelRatio || 1);
  // The card's cap depends on --opened-half, and the opened word's place on the card: set both before the camera.
  setOpenedHalf(store.get());
  opts = { ...opts, openedY: openedYFor(store.get()) };
  controller.setViewport(vp, opts);
  // A resize mid-spin jumps to where the spin was headed, which never settles: catch the tree up.
  if (!camera.moving) tree.rest();
  drawNow();
}

new ResizeObserver(() => remeasure(false)).observe(stage);
// Spec v2.2 §3.2 (final review #1): the aim width follows the card, which a safe-area inset (the app's padding) or a
// text-size change (the card's width) can move without resizing the stage.
const aimWatch = new ResizeObserver(() => remeasure(true));
aimWatch.observe(app);
aimWatch.observe(float);

// ── First load ───────────────────────────────────────────────────────────
applyRoute(parsePath(table, location.pathname).route, 'none');
if (!aboutReady && !new URLSearchParams(location.search).has('nopreload')) loadAbout().catch(() => {});

// ── Offline support (spec §6.5) ─────────────────────────────────────────
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const register = (): void => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Offline support is an enhancement; the app works without it.
    });
  };
  // The app may already have waited for load (the missing-tokens wait above), and a late load listener never fires.
  if (document.readyState === 'complete') register();
  else addEventListener('load', register, { once: true });
}

// ── Test hook (build:test only) ──────────────────────────────────────────
if (TEST) {
  const pointOf = (path: string) => {
    const i = layout.byPath.get(path);
    if (i === undefined) throw new Error(`unknown path ${path}`);
    const seg = layout.segments[i]!;
    const c = camera.current;
    const d = ((seg.inner + seg.outer) / 2) * vp.radius * c.scale;
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left + c.cx + d * Math.cos(seg.mid + c.rotation), y: rect.top + c.cy + d * Math.sin(seg.mid + c.rotation) };
  };
  Object.assign(window, {
    __fw: {
      segmentScreenPoint: pointOf,
      state: () => store.get(),
      camera: () => ({ ...camera.current }),
      viewport: () => ({ ...vp, drawWidth: drawWidthOf(vp) }),
      moving: () => camera.moving || unfold.moving,
      drawTimes: () => drawTimes.slice(),
      pathOf: (i: number | null) => (i === null ? null : layout.segments[i]!.path),
      /** Question-first spec §3: the path of the core word at 3 o'clock where the wheel is headed. */
      coreAtThree: () => layout.segments[controller.coreAtThree()]!.path,
      offCenter: (path: string) => {
        const off = normAngle(layout.segments[layout.byPath.get(path)!]!.mid + camera.current.rotation);
        return Math.min(off, TAU - off);
      },
      wheel: () => layout.wheelId,
      liveWheels: () => live.filter((r) => r.deref() !== undefined).length,
      labelsByRing: () => renderer.stats.labelsByRing.slice(),
      labelSizes: () => renderer.stats.sizes.slice(),
      focusRing: () => renderer.stats.focusRing,
      focusOutline: () => renderer.stats.focusOutline,
      /** Spin preview: whether the floating outline was drawn in the last frame. */
      floatingOutline: () => renderer.stats.floatingOutline,
      /** Spin preview: the opened word's flatness in the last frame, 0 (lifted) to 1 (flat). */
      flatT: () => renderer.stats.flatT,
    },
  });
}
