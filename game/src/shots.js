// The screenshot scenes behind ?shot=title|fight|special|ko. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// driven by the game's own AI, so the frame is what a real match looks like
// and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_KO, EVENT_ROUND } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const BLANK = { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false };

function runAi(world, steps, skill0, skill1) {
  for (let i = 0; i < steps; i += 1) {
    const s = world.state;
    const p0 = world.aiPad(s.fighters[0], s.fighters[1], skill0);
    const p1 = world.aiPad(s.fighters[1], s.fighters[0], skill1);
    world.step(STEP, [p0, p1]);
    if (s.phase === 'roundEnd' || s.phase === 'matchEnd') break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * title: attract-mode AI fight behind the title panel.
 * fight: mid-fight, both fighters trading blows, health partly down.
 * special: both specials fired at once, meeting mid-arena.
 * ko: a round that ends in a knockout, with the K.O. banner up.
 */
export function stageShot(name, world) {
  world.resetMatch();
  const s = world.state;
  if (name === 'fight') {
    runAi(world, Math.round(9 / STEP), { aggression: 1.0, block: 0.25, special: 0.05 }, { aggression: 0.9, block: 0.3, special: 0.05 });
    return { screen: SCREEN_PLAY };
  }
  if (name === 'special') {
    // Place the fighters closer together with full meter and fire both
    // specials, so the frame holds both fighters AND the meeting bolts
    // instead of two small dots in a wide empty middle.
    s.fighters[0].x = FIELD.width / 2 - 260;
    s.fighters[1].x = FIELD.width / 2 + 260;
    s.fighters[0].meter = 100;
    s.fighters[1].meter = 100;
    s.phase = 'fight';
    s.phaseT = 1;
    s.banner = '';
    s.bannerSub = '';
    const p0 = { ...BLANK, special: true };
    const p1 = { ...BLANK, special: true };
    world.step(STEP, [p0, p1]);
    // The bolts meet ~0.56 s after the input; capture just before they touch.
    for (let i = 0; i < Math.round(0.50 / STEP); i += 1) world.step(STEP, [BLANK, BLANK]);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'ko') {
    // Kira fights hard, Bram barely defends: the round ends in a knockout.
    for (let i = 0; i < Math.round(90 / STEP); i += 1) {
      const p0 = world.aiPad(s.fighters[0], s.fighters[1], { aggression: 1.2, block: 0.1, special: 0.12 });
      const p1 = world.aiPad(s.fighters[1], s.fighters[0], { aggression: 0.15, block: 0.05, special: 0, passive: true });
      const events = world.step(STEP, [p0, p1]);
      if ((events & EVENT_ROUND) || s.phase === 'roundEnd') break;
      if (s.phase !== 'fight' && s.phase !== 'intro') break;
    }
    // If the scripted fight did not end in a KO (a timeout, say), finish it:
    // the loser takes one last clean hit while the winner stands over them.
    if (s.phase === 'fight' && !s.fighters[1].ko) {
      s.fighters[1].hp = 4;
      s.fighters[0].x = s.fighters[1].x - 90;
      s.fighters[0].facing = 1;
      s.fighters[1].facing = -1;
      s.fighters[1].blocking = false;
      for (let i = 0; i < Math.round(1.2 / STEP); i += 1) {
        const p0 = { ...BLANK, kick: i === 10 };
        const events = world.step(STEP, [p0, BLANK]);
        if (events & EVENT_KO) break;
      }
    }
    // Let the KO banner settle for a few frames.
    for (let i = 0; i < 10; i += 1) world.step(STEP, [BLANK, BLANK]);
    return { screen: s.phase === 'matchEnd' ? SCREEN_OVER : SCREEN_PLAY };
  }
  // title (and any unknown name): attract mode behind the title panel.
  runAi(world, Math.round(7 / STEP), { aggression: 0.8, block: 0.2, special: 0.04 }, { aggression: 0.8, block: 0.2, special: 0.04 });
  return { screen: SCREEN_TITLE };
}
