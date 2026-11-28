/** Spin preview spec §2.4: the opened word goes flat while a spin previews, and lifts again after. */
export const LIFT_MS = 150;

const easeOut = (t: number): number => 1 - (1 - t) ** 3;

/** Flatness (0 lifted, 1 flat) at progress `p` (0..1) of an ease toward flat (`toFlat`) or back up. */
export function flatAt(toFlat: boolean, p: number): number {
  const e = easeOut(Math.min(1, Math.max(0, p)));
  return toFlat ? e : 1 - e;
}

/** The progress at which an ease in this direction is at flatness `f`, so a reversal mid-ease continues from `f` with no jump. */
export function progressAt(toFlat: boolean, f: number): number {
  const c = Math.min(1, Math.max(0, f));
  return 1 - Math.cbrt(toFlat ? 1 - c : c);
}
