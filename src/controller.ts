import { restRotation, ringFocusCamera, wheelCamera, type CameraController, type CameraOpts } from './camera';
import type { Intent } from './input/gestures';
import type { Layout } from './model/layout';
import {
  TAU, angleDiff, drawWidthOf, hitTest, normAngle, rotationToCenter, segmentAt, snapRotation, type Camera, type Viewport,
} from './model/geometry';
import { resolvePinch } from './model/pinch';
import type { Action, State, Store } from './state/store';

export interface Controller {
  handle(intents: Intent[]): void;
  /** Re-targets the current resting state for a new viewport, keeping the intended word centered. */
  setViewport(vp: Viewport, o: CameraOpts): void;
  /** Ends any move at once, where it was headed. */
  land(): void;
  /**
   * Spec v1.3 §4.2: the stage y for the opened word on phones. Springs cy (joining any rotation in flight); outside
   * ring views it is only recorded.
   */
  setOpenedY(y: number | null): void;
  /** Phone start (spec v1.2 §3.2, v2.1 §6.2): on the half-wheel or side view, spin in to the resting rotation. Dispatches nothing. */
  playIntro(): void;
  /** The core word at 3 o'clock where the wheel is headed (the camera's target rotation), for a key pressed from nothing. */
  coreAtThree(): number;
  /**
   * The segment at 3 o'clock while the user turns a ring view with a word open (the word that opens when the wheel
   * stops), else null. Spin preview spec §2.4, §3.
   */
  preview(): number | null;
  /** The selected word when the camera is headed for it at 3 o'clock, where it stays as cells open; else null. */
  held(): number | null;
  /** Turns the camera to make up for cells whose angles changed (`Unfold.step`), without touching the move under way. */
  shift(rotation: number): void;
  readonly camera: CameraController;
}

const MIN_SCALE = 0.8;
const MAX_SCALE_HEADROOM = 1.2;
const WHEEL_SCROLL_RATE = 0.004;
const WHEEL_ZOOM_IDLE_MS = 150;
/**
 * Keys and focus spec: on the whole wheel only keys dispatch these (a swipe there is a spin; pinches act only while
 * opened), so a selection they make turns the wheel to put it at 3 o'clock, where an opened word sits.
 */
const KEY_MOVES = new Set<Action['type']>(['step', 'toChild', 'toParent', 'activate']);
/** The intro spins in over about this many median core widths. */
const INTRO_SEGMENTS = 1.5;
/** A spin opens its word once the ring's outer edge is this close (CSS px) to where it stops. */
const OPEN_WITHIN_PX = 1;
/** The camera is headed for a word at 3 o'clock when its target is this close (radians); the rest is rounding. */
const HELD_WITHIN = 1e-6;

export function createController(
  layout: Layout, store: Store, camera: CameraController, initialVp: Viewport, initialOpts: CameraOpts,
): Controller {
  let vp = initialVp;
  let opts = initialOpts;
  let dragAxis: 'x' | 'y' | null = null;
  let last = { x: 0, y: 0 };
  /**
   * The current pinch / ctrl-wheel gesture: the scale it started at, the camera and point it zooms about,
   * and its latest midpoint.
   */
  let zoom: { startScale: number; base: Camera; ax: number; ay: number; x: number; y: number } | null = null;
  let wheelZoomTimer: ReturnType<typeof setTimeout> | null = null;
  /**
   * State before the most recent tap and the word that tap hit, so a double-tap acts from them: the first tap may
   * already have started moving the camera, so re-hit-testing at the second would find a different word.
   */
  let beforeLastTap: State | null = null;
  let lastTapHit: number | null = null;
  /** A user spin is in flight in a ring view: its settle picks the word at 3 o'clock. */
  let userSpin = false;
  /** A user turn (a drag, a scroll, then its fling) is under way in a ring view with a word open. */
  let previewing = false;
  /**
   * Where the user's last fling (a spin, in any view) aims the rotation. Only while the camera still heads there is
   * the wheel "spinning", so a tap means "stop here" (v1.1 §3); the app's own moves (opening, closing, the keys'
   * turn) re-aim or leave it, and a tap during them acts as usual.
   */
  let spinTarget: number | null = null;
  /** A new opened y arrived while the wheel was turning: the camera moves to it once the turn settles. */
  let cyAfterTurn = false;
  /**
   * The camera's current move is a turn to another word in the same view (a spin, a key, a tap on a neighbor), set
   * where the move starts. Opening and closing aren't turns, even when they only rotate: on the half-wheel, a core
   * view keeps the rest zoom (Lucas, 2026-11-18).
   */
  let turning = false;
  const spinning = (): boolean => camera.moving && spinTarget !== null && camera.target.rotation === spinTarget;

  const cam = camera.current;
  const seg = (i: number) => layout.segments[i]!;
  const ringOf = (s: State): number | null => (s.view.mode === 'ring' ? s.view.ring : null);
  const radiusPx = (ring: number): number =>
    ((layout.rings[ring]!.inner + layout.rings[ring]!.outer) / 2) * vp.radius * cam.scale;
  const centered = (ring: number): number => segmentAt(layout, ring, normAngle(-cam.rotation));
  const maxScale = (): number =>
    Math.max(...layout.rings.map((r) => ringFocusCamera(layout, r.index, vp, 0, opts).scale)) * MAX_SCALE_HEADROOM;
  const clampScale = (s: number): number => Math.min(Math.max(s, MIN_SCALE), maxScale());

  /** The resting camera for a state (spec §3.1): the whole wheel, or the view ring centered on the selection. */
  function restingCamera(s: State): Camera {
    const ring = ringOf(s);
    // Spec v1.2 §3.3: the whole wheel keeps the rotation it is at (or heading to), so closing never spins back.
    if (ring === null) return wheelCamera(layout, vp, camera.moving ? camera.target.rotation : cam.rotation, opts);
    const sel = s.selected;
    const rotation = sel !== null && seg(sel).ring === ring
      ? rotationToCenter(seg(sel), cam.rotation)
      : snapRotation(layout, ring, cam.rotation).rotation;
    return ringFocusCamera(layout, ring, vp, rotation, opts);
  }

  const goToRest = (): void => {
    turning = false;
    camera.animateTo(restingCamera(store.get()));
  };

  const held = (): number | null => {
    const { selected } = store.get();
    return selected !== null && Math.abs(angleDiff(-seg(selected).mid, camera.target.rotation)) < HELD_WITHIN ? selected : null;
  };

  /** The user is about to rotate the camera directly. */
  function grab(): void {
    turning = false;
    camera.stop();
  }

  function zoomAbout(scale: number, x: number, y: number): void {
    const z = zoom!;
    const s = clampScale(scale);
    const k = s / z.base.scale;
    camera.jump({ scale: s, rotation: cam.rotation, cx: x - (z.ax - z.base.cx) * k, cy: y - (z.ay - z.base.cy) * k });
    z.x = x;
    z.y = y;
  }

  function startZoom(x: number, y: number): void {
    if (zoom) return;
    camera.stop();
    userSpin = false;
    previewing = false;
    zoom = { startScale: cam.scale, base: { ...cam }, ax: x, ay: y, x, y };
  }

  /** Spec §3.4: resolve the gesture to a word, its parent/child, the wheel, or nothing; then spring to rest. */
  function endZoom(): void {
    const z = zoom;
    zoom = null;
    if (!z) return;
    const hit = hitTest(layout, cam, vp, z.x, z.y);
    const a = resolvePinch(layout, store.get(), cam.scale / z.startScale, hit);
    if (a) store.dispatch(a);
    goToRest();
  }

  function rotateBy(delta: number): void {
    camera.jump({ ...cam, rotation: cam.rotation + delta });
  }

  /** Pointer velocity (px/s) at the last drag point → angular velocity around the wheel center (rad/s). */
  function angularVelocity(vx: number, vy: number): number {
    const rx = last.x - cam.cx;
    const ry = last.y - cam.cy;
    const r2 = rx * rx + ry * ry;
    return r2 > 0 ? (rx * vy - ry * vx) / r2 : 0;
  }

  function fling(v: number): void {
    const ring = ringOf(store.get());
    userSpin = ring !== null;
    turning = true;
    camera.fling(v, ring, layout);
    spinTarget = camera.target.rotation;
  }

  store.subscribe((s, prev, a) => {
    // Anything but the spin's own settle re-targets the camera, so a later settle from that spin is stale.
    if (a.type !== 'settled') {
      userSpin = false;
      previewing = false;
    }
    if (zoom) return; // endZoom springs to rest itself.
    const viewChanged = s.view.mode !== prev.view.mode || ringOf(s) !== ringOf(prev);
    if (viewChanged) {
      goToRest();
      return;
    }
    const ring = ringOf(s);
    if (ring === null) {
      if (dragAxis === null && s.selected !== null && s.selected !== prev.selected && KEY_MOVES.has(a.type)) {
        camera.animateTo({ rotation: rotationToCenter(seg(s.selected), camera.target.rotation) });
      }
      return;
    }
    if (dragAxis !== null || s.selected === null || a.type === 'settled') return;
    if (s.selected !== prev.selected || camera.moving) {
      if (s.selected !== prev.selected) turning = true;
      camera.animateTo({ rotation: rotationToCenter(seg(s.selected), cam.rotation) });
    }
  });

  /** A spin has stopped, or all but: opens the word at 3 o'clock. */
  function settleOn(ring: number): void {
    userSpin = false;
    previewing = false;
    store.dispatch({ type: 'settled', segment: centered(ring) });
    // The spin chose where to stop before the last of an opening moved its cells, so turn the rest of the way. Even on
    // the word that was already open, for which the store changes nothing.
    const { selected } = store.get();
    if (selected !== null && held() === null) camera.animateTo({ rotation: rotationToCenter(seg(selected), camera.target.rotation) });
  }

  // A spin opens its word once the wheel looks stopped, rather than at the spring's exact rest, whose last pixel
  // crawls for about a third of the wait (Lucas, 2026-12-02). The spring is critically damped, so it never passes the
  // word it is heading to; it keeps easing the last pixel in after the word opens.
  camera.onFrame(() => {
    const ring = ringOf(store.get());
    if (!userSpin || !camera.moving || ring === null) return;
    const outerPx = layout.rings[ring]!.outer * vp.radius * cam.scale;
    if (Math.abs(cam.rotation - camera.target.rotation) * outerPx > OPEN_WITHIN_PX) return;
    settleOn(ring);
  });

  camera.onSettle(() => {
    turning = false;
    previewing = false;
    if (cyAfterTurn) {
      cyAfterTurn = false;
      if (ringOf(store.get()) !== null && !zoom) camera.animateTo({ cy: restingCamera(store.get()).cy });
    }
    const ring = ringOf(store.get());
    if (ring === null || !userSpin) return;
    settleOn(ring);
  });

  function handleOne(i: Intent): void {
    const s = store.get();
    const ring = ringOf(s);
    switch (i.type) {
      case 'tap': {
        const wasMoving = spinning();
        spinTarget = null;
        // Only a spin is caught; the app's own move (opening, closing, a key's turn) carries on to wherever the tap's
        // action sends it, so the wheel never stops part-way zoomed.
        if (wasMoving) camera.stop();
        userSpin = false;
        // The word at 3 o'clock is drawn at full depth in a spin, and stays so once it opens (rim spec).
        const full = previewing && ring !== null ? centered(ring) : s.opened ? s.selected : null;
        previewing = false;
        beforeLastTap = s;
        const hit = hitTest(layout, cam, vp, i.x, i.y, full);
        lastTapHit = hit;
        if (wasMoving && (hit === null || hit === s.selected)) {
          // Tapping a moving wheel means "stop here": never clear, close or open (spec §3.3).
        } else if (hit === null) {
          store.dispatch(s.opened ? { type: 'close' } : { type: 'clear' });
        } else if (s.opened && hit === s.selected) {
          // Keys and focus spec: tapping the opened word closes it, leaving it selected, like tapping off the wheel.
          store.dispatch({ type: 'close' });
        } else {
          store.dispatch(s.opened ? { type: 'open', segment: hit } : { type: 'select', segment: hit });
        }
        if (ringOf(store.get()) !== null && !camera.moving) goToRest();
        return;
      }
      case 'doubleTap': {
        previewing = false;
        const before = beforeLastTap ?? s;
        const hit = beforeLastTap ? lastTapHit : hitTest(layout, cam, vp, i.x, i.y);
        beforeLastTap = null;
        lastTapHit = null;
        // A double tap on the opened word means close (Lucas, 2026-11-14): its first tap already did.
        if (before.opened && hit !== null && hit === before.selected) { /* the first tap closed it */ }
        else if (hit !== null) store.dispatch({ type: 'open', segment: hit });
        else if (before.opened) store.dispatch({ type: 'close' });
        if (!camera.moving) goToRest();
        return;
      }
      case 'dragStart':
        grab();
        userSpin = false;
        dragAxis = i.axis;
        last = { x: i.x, y: i.y };
        return;
      case 'drag': {
        // The spot you grabbed stays under your finger, on the whole wheel and, for up/down drags, with a word opened
        // (even labels and drag spec §2). Left/right drags with a word opened are swipes.
        if (ring === null || dragAxis === 'y') {
          const a0 = Math.atan2(last.y - cam.cy, last.x - cam.cx);
          const a1 = Math.atan2(i.y - cam.cy, i.x - cam.cx);
          let d = a1 - a0;
          if (d > Math.PI) d -= TAU;
          if (d < -Math.PI) d += TAU;
          rotateBy(d);
          if (ring !== null && s.opened) previewing = true;
        }
        last = { x: i.x, y: i.y };
        return;
      }
      case 'dragEnd': {
        let v = 0;
        if (ring === null || dragAxis === 'y') v = angularVelocity(i.vx, i.vy);
        dragAxis = null;
        fling(v);
        return;
      }
      case 'swipe': {
        dragAxis = null;
        if (ring !== null) previewing = false;
        if (ring === null) {
          fling(angularVelocity(i.vx, i.vy));
          return;
        }
        const before = store.get();
        store.dispatch({ type: i.dir === 'left' ? 'toChild' : 'toParent' });
        if (store.get() === before) goToRest();
        return;
      }
      case 'pinch':
        startZoom(i.cx, i.cy);
        zoomAbout(zoom!.base.scale * i.scale, i.cx, i.cy);
        return;
      case 'pinchEnd':
        endZoom();
        return;
      case 'zoomWheel':
        startZoom(i.cx, i.cy);
        // Each wheel event zooms about its own point, from the live camera.
        Object.assign(zoom!, { base: { ...cam }, ax: i.cx, ay: i.cy });
        zoomAbout(cam.scale * i.factor, i.cx, i.cy);
        if (wheelZoomTimer !== null) clearTimeout(wheelZoomTimer);
        wheelZoomTimer = setTimeout(() => {
          wheelZoomTimer = null;
          endZoom();
        }, WHEEL_ZOOM_IDLE_MS);
        return;
      case 'scroll':
        grab();
        rotateBy(ring === null ? -i.dy * WHEEL_SCROLL_RATE : -i.dy / radiusPx(ring));
        if (ring !== null && s.opened) previewing = true;
        return;
      case 'scrollEnd':
        fling(0);
        return;
    }
  }

  function setOpenedY(y: number | null): void {
    if (y === opts.openedY) return;
    opts = { ...opts, openedY: y };
    const s = store.get();
    if (ringOf(s) === null || zoom) return;
    // Known issues, round two (Lucas, 2026-11-18): while the wheel turns (a spin, a key, a tap on another word), its
    // axis stays still; the word re-centers over its new card once the turn stops. Opening and closing aren't turns,
    // so the vertical move joins them.
    if (camera.moving && turning) {
      cyAfterTurn = true;
      return;
    }
    camera.animateTo({ cy: restingCamera(s).cy });
  }

  function setViewport(next: Viewport, o: CameraOpts): void {
    const unchanged = next.width === vp.width && next.height === vp.height && next.radius === vp.radius
      && drawWidthOf(next) === drawWidthOf(vp)
      && o.remPx === opts.remPx && o.portrait === opts.portrait && o.rest === opts.rest
      && o.openedY === opts.openedY && (next.left ?? 0) === (vp.left ?? 0);
    if (unchanged) return;
    vp = next;
    opts = o;
    land();
  }

  function land(): void {
    // Every path below jumps, which ends any move without a settle.
    turning = false;
    previewing = false;
    const s = store.get();
    const ring = ringOf(s);
    if (ring === null) {
      // Mid-close or mid-fling, keep where the wheel was heading; half ↔ side ↔ whole when the device turns.
      camera.jump(wheelCamera(layout, vp, camera.target.rotation, opts));
      return;
    }
    if (userSpin && camera.moving) {
      // Keep the fling's destination, not the pre-fling selection (spec §8).
      const dest = segmentAt(layout, ring, normAngle(-camera.target.rotation));
      camera.jump(ringFocusCamera(layout, ring, vp, rotationToCenter(seg(dest), camera.target.rotation), opts));
      userSpin = false;
      store.dispatch({ type: 'settled', segment: dest });
      return;
    }
    camera.jump(restingCamera(s));
  }

  function playIntro(): void {
    if (ringOf(store.get()) !== null || opts.rest === 'whole') return;
    const widths = layout.rings[0]!.segments.map((k) => seg(k).end - seg(k).start).sort((a, b) => a - b);
    const median = widths[Math.floor(widths.length / 2)]!;
    const rest = restRotation(layout);
    // Only the rotation moves: scale and center are the resting view's throughout.
    camera.jump(wheelCamera(layout, vp, rest - INTRO_SEGMENTS * median, opts));
    userSpin = false;
    camera.animateTo(wheelCamera(layout, vp, rest, opts));
  }

  // Initial resting state.
  // Wheel and card spec §1: every view rests with the start word at 3 o'clock; only phones spin in to it.
  camera.jump(wheelCamera(layout, vp, restRotation(layout), opts));
  camera.jump(restingCamera(store.get()));

  return {
    camera,
    preview() {
      const ring = ringOf(store.get());
      return previewing && ring !== null ? centered(ring) : null;
    },
    held,
    shift(rotation) {
      camera.shift(rotation);
      // The same sum as the camera's target, so the spin is still recognized as this one.
      if (spinTarget !== null) spinTarget += rotation;
    },
    coreAtThree: () => segmentAt(layout, 0, normAngle(-camera.target.rotation)),
    handle(intents) {
      for (const i of intents) handleOne(i);
    },
    setViewport,
    land,
    setOpenedY,
    playIntro,
  };
}
