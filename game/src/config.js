// Ember Clash — tuning numbers, moves and colours in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 606 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Seconds per round; first fighter to 2 round wins takes the match. */
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export const GRAVITY = 2600;
export const JUMP_SPEED = 980;

/** One fighter's body box (feet-anchored x is the centre). */
export const BODY = { width: 64, height: 148 };

/** Move table, in frames at 60 fps. Range is the reach in front of the fighter. */
export const MOVES = {
  jab: { startup: 5, active: 4, recovery: 10, range: 96, damage: 5, meter: 7, push: 60, hitstop: 3 },
  kick: { startup: 9, active: 5, recovery: 17, range: 138, damage: 9, meter: 10, push: 130, hitstop: 5 },
  special: { startup: 13, active: 2, recovery: 22, range: 0, damage: 12, cost: 50, speed: 560, hitstop: 6 },
};

/** The two fighters: same rules, different reach, speed and weight. */
export const FIGHTERS = [
  {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    color: '#ff7a2f',
    dark: '#c24a12',
    light: '#ffb347',
    bolt: '#ff9a3d',
    speed: 320,
    weight: 1.0,
    jabRange: 100,
    kickRange: 142,
    blurb: 'Fast as a spark, sharp as a fang.',
  },
  {
    id: 'bram',
    name: 'BRAM',
    title: 'the Tide Golem',
    color: '#2fb3a8',
    dark: '#14655f',
    light: '#7fe0d4',
    bolt: '#4fd8e8',
    speed: 225,
    weight: 1.35,
    jabRange: 112,
    kickRange: 158,
    blurb: 'Slow as the tide, heavy as the sea.',
  },
];

export const PALETTE = {
  backdrop: '#160f24',
  skyTop: '#241239',
  skyMid: '#6e2a52',
  skyLow: '#e0703a',
  sun: '#ffb347',
  sunGlow: '#ff7a2f',
  mountainFar: '#452254',
  mountainNear: '#2c1538',
  wall: '#3a2340',
  wallDark: '#2a1830',
  platform: '#4a3550',
  platformTop: '#6b4d6e',
  platformEdge: '#241428',
  crowd: '#1d1026',
  bannerRed: '#a83232',
  bannerTeal: '#1f7a72',
  text: '#fff3e0',
  muted: '#d8bfa8',
  gold: '#f2c94c',
  hpBack: '#2a1a2e',
  hpLow: '#e5534b',
  meter: '#f2c94c',
  chip: '#8b93a3',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the match record is kept between visits (this browser only). */
export const RECORD_KEY = 'ember-clash.record';
