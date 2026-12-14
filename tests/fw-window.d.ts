// The test-only hook main.ts exposes in `vite build --mode test`, plus the perf probes.
export {};

interface FwState { selected: number | null; opened: boolean; view: { mode: string; ring?: number } }

declare global {
  interface Window {
    __fw: {
      segmentScreenPoint(path: string): { x: number; y: number };
      state(): FwState;
      camera(): { scale: number; rotation: number; cx: number; cy: number };
      /** `width` is the camera's aim width; `drawWidth` the canvas's (spec v2.2 §3.1). */
      viewport(): { left?: number; width: number; height: number; radius: number; drawWidth: number };
      moving(): boolean;
      pathOf(i: number | null): string | null;
      offCenter(path: string): number;
      /** The path of the core word at 3 o'clock where the wheel is headed. */
      coreAtThree(): string;
      drawTimes(): number[];
      /** v2: the current wheel's id. */
      wheel(): string;
      /** v2 leak probe: layouts and stores still alive (WeakRefs). */
      liveWheels(): number;
      /** v2.1: labels drawn per ring in the last frame. */
      labelsByRing(): number[];
      /** Good feelings spec §1: lines drawn in place of words in the last frame, and the label size of each ring. */
      lines(): number;
      labelSizes(): number[];
      /** Question-first spec §4: whether the focus ring was drawn in the last frame. */
      focusRing(): boolean;
      focusOutline(): boolean;
      /** Spin preview: whether the floating outline was drawn in the last frame. */
      floatingOutline(): boolean;
      /** Spin preview: the opened word's flatness in the last frame, 0 (lifted) to 1 (flat). */
      flatT(): number;
    };
    /** share.spec.ts: what the stubbed share sheet was given. */
    __shared?: { title: string; url: string };
    /** share.spec.ts: what the stubbed clipboard was given. */
    __copied?: string;
    __rafCount: number;
    __probe: number[];
    gc?: () => void;
  }
}
