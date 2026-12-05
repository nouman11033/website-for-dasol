/**
 * The kingdom is drawn as the game shows it, a diamond: 0:0 at the bottom, X
 * rising to the upper right and Y to the upper left. Checked against alliance
 * positions on a jeabslist map of the same kingdom.
 */
export const BOUND = 1200;

export const toScreen = (x: number, y: number) => ({ sx: x - y + BOUND, sy: 2 * BOUND - x - y });
export const toTile = (sx: number, sy: number) => ({
  x: Math.round((sx - sy + BOUND) / 2),
  y: Math.round((3 * BOUND - sy - sx) / 2),
});

/** The square of the drawing currently on screen. */
export interface View {
  cx: number;
  cy: number;
  size: number;
}

export const WHOLE_MAP: View = { cx: BOUND, cy: BOUND, size: 2 * BOUND };
const MIN_SIZE = 90;
const MAX_SIZE = 2.1 * BOUND;

export const clampView = ({ cx, cy, size }: View): View => ({
  cx: Math.max(0, Math.min(2 * BOUND, cx)),
  cy: Math.max(0, Math.min(2 * BOUND, cy)),
  size: Math.max(MIN_SIZE, Math.min(MAX_SIZE, size)),
});

export const inView = (view: View, x: number, y: number) => {
  const { sx, sy } = toScreen(x, y);
  return Math.abs(sx - view.cx) <= view.size / 2 && Math.abs(sy - view.cy) <= view.size / 2;
};
