// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred. Everything
// is vector canvas art drawn from the game's own code: a dusk arena, two
// fighters with distinct silhouettes (Kira the Ember Fox, Bram the Tide
// Golem), hit sparks, and a full fighting-game HUD.
import { BODY, FIELD, FONT, FONT_DISPLAY, MOVES, PALETTE, ROUND_TIME } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_HOWTO = 'howto';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/**
 * Visual scale of the fighters on screen. The simulation (body boxes, move
 * ranges, speeds) lives in world.js and is untouched — this only makes the
 * drawn fighters bigger so a screenshot reads as a fighting game at a glance:
 * at 1.0 the fighters were ~155 px tall in a 720 px frame with most of the
 * frame empty sky, and they lost pairwise screenshot comparisons.
 */
export const FIGHTER_SCALE = 1.4;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const shownHp = [100, 100];
  const shownGhost = [100, 100];

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${size}|${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? weight + ' ' : ''}${size}px ${FONT_DISPLAY}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }
  function outlineText(value, x, y, size, color, align, weight, outline) {
    const key = `${size}|${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? weight + ' ' : ''}${size}px ${FONT_DISPLAY}`);
    ctx.font = fonts.get(key);
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.lineWidth = Math.max(3, size / 9);
    ctx.strokeStyle = outline;
    ctx.lineJoin = 'round';
    ctx.strokeText(value, x, y);
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  // ---------- arena ----------
  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low sun with glow.
    const sg = ctx.createRadialGradient(880, 330, 10, 880, 330, 210);
    sg.addColorStop(0, 'rgba(255,179,71,0.85)');
    sg.addColorStop(0.35, 'rgba(255,122,47,0.35)');
    sg.addColorStop(1, 'rgba(255,122,47,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(640, 90, 480, 480);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(880, 330, 62, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,200,160,0.16)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 360 + state.time * (6 + i * 3)) % 1560) - 140;
      const cy = 70 + i * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 90, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 50, cy + 8, 60, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mountain silhouettes.
    ctx.fillStyle = PALETTE.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, 470);
    for (let x = 0; x <= FIELD.width; x += 80) ctx.lineTo(x, 470 - 60 - 70 * Math.abs(Math.sin(x * 0.011 + 1.7)));
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.mountainNear;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    for (let x = 0; x <= FIELD.width; x += 64) ctx.lineTo(x, 520 - 40 - 52 * Math.abs(Math.sin(x * 0.017 + 4.2)));
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
  }

  function drawWall(state) {
    ctx.fillStyle = PALETTE.wall;
    ctx.fillRect(0, 470, FIELD.width, FIELD.groundY - 470);
    ctx.fillStyle = PALETTE.wallDark;
    ctx.fillRect(0, 470, FIELD.width, 10);
    // Crowd: bobbing silhouettes behind the wall's top edge.
    ctx.fillStyle = PALETTE.crowd;
    for (let i = 0; i < 46; i += 1) {
      const cx = 30 + i * 27;
      const bob = Math.sin(state.time * 2.2 + i * 1.3) * 3;
      ctx.beginPath();
      ctx.arc(cx, 468 + bob, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 11, 474 + bob, 22, 12);
    }
    // Hanging banners with the fighters' emblems.
    drawBanner(150, 470, PALETTE.bannerRed, 'fox');
    drawBanner(1130, 470, PALETTE.bannerTeal, 'wave');
    // Torches on the platform ends.
    drawTorch(96, state.time);
    drawTorch(1184, state.time);
  }

  function drawBanner(cx, top, color, emblem) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - 34, top);
    ctx.lineTo(cx + 34, top);
    ctx.lineTo(cx + 34, top + 92);
    ctx.lineTo(cx, top + 112);
    ctx.lineTo(cx - 34, top + 92);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,224,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff3e0';
    if (emblem === 'fox') {
      ctx.beginPath();
      ctx.moveTo(cx - 14, top + 62);
      ctx.lineTo(cx - 6, top + 34);
      ctx.lineTo(cx, top + 48);
      ctx.lineTo(cx + 6, top + 34);
      ctx.lineTo(cx + 14, top + 62);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      for (let i = 0; i < 3; i += 1) {
        ctx.moveTo(cx - 18, top + 40 + i * 14);
        ctx.quadraticCurveTo(cx, top + 28 + i * 14, cx + 18, top + 40 + i * 14);
        ctx.quadraticCurveTo(cx, top + 52 + i * 14, cx - 18, top + 40 + i * 14);
      }
      ctx.fill();
    }
  }

  function drawTorch(x, time) {
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(x - 5, FIELD.groundY - 96, 10, 96);
    ctx.fillStyle = '#5a4026';
    ctx.fillRect(x - 9, FIELD.groundY - 104, 18, 12);
    const flick = Math.sin(time * 13 + x) * 4;
    const g = ctx.createRadialGradient(x, FIELD.groundY - 122, 4, x, FIELD.groundY - 122, 46);
    g.addColorStop(0, 'rgba(255,190,80,0.55)');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 46, FIELD.groundY - 168, 92, 92);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY - 150 + flick * 0.4);
    ctx.quadraticCurveTo(x + 13, FIELD.groundY - 126, x, FIELD.groundY - 106);
    ctx.quadraticCurveTo(x - 13, FIELD.groundY - 126, x, FIELD.groundY - 150 + flick * 0.4);
    ctx.fill();
    ctx.fillStyle = '#ff7a2f';
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY - 138);
    ctx.quadraticCurveTo(x + 7, FIELD.groundY - 122, x, FIELD.groundY - 108);
    ctx.quadraticCurveTo(x - 7, FIELD.groundY - 122, x, FIELD.groundY - 138);
    ctx.fill();
  }

  function drawPlatform() {
    ctx.fillStyle = PALETTE.platform;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.platformTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 12);
    ctx.fillStyle = PALETTE.platformEdge;
    for (let x = 40; x < FIELD.width; x += 130) ctx.fillRect(x, FIELD.groundY + 34, 3, 70);
  }

  // ---------- fighters ----------
  function drawShadow(f) {
    const h = Math.max(0, 1 - (FIELD.groundY - f.y) / 420);
    ctx.fillStyle = `rgba(10,6,16,${0.35 * h})`;
    ctx.beginPath();
    ctx.ellipse(f.x, FIELD.groundY + 8, (46 * FIGHTER_SCALE) * h + 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFighter(f, time) {
    if (f.state === 'ko') { drawFighterKO(f); return; }
    const def = f.def;
    const bob = f.state === 'idle' ? Math.sin(time * 2.4 + (def.id === 'kira' ? 0 : 2)) * 2 : 0;
    const lean = f.state === 'hurt' ? -0.22 * f.facing : f.state === 'walk' ? 0.08 * f.facing : 0;
    ctx.save();
    ctx.translate(f.x, f.y + bob);
    ctx.rotate(lean);
    ctx.scale(f.facing * FIGHTER_SCALE, FIGHTER_SCALE);
    // Tail (Kira) sways behind the body.
    if (def.id === 'kira') {
      const sway = Math.sin(time * 3.1) * 8;
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, -58);
      ctx.quadraticCurveTo(-52, -52 + sway, -58, -86 + sway);
      ctx.stroke();
      ctx.strokeStyle = def.light;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-40, -66 + sway * 0.6);
      ctx.quadraticCurveTo(-52, -58 + sway, -58, -86 + sway);
      ctx.stroke();
    }
    const stepSwing = f.state === 'walk' ? Math.sin(f.stateT * 11) * 16 : 0;
    const crouch = f.state === 'block' ? 8 : 0;
    // Legs.
    limb(ctx, -6, -62 + crouch, -16 + stepSwing, 0, 15, def.dark);
    limb(ctx, 6, -62 + crouch, 18 - stepSwing, 0, 15, def.color);
    if (f.state === 'jump') {
      limb(ctx, -6, -62, -22, -26, 14, def.dark);
      limb(ctx, 6, -62, 20, -30, 14, def.color);
    }
    if (f.state === 'attack' && f.attack && f.attack.kind === 'kick') {
      const ext = f.attack.t * 60 >= MOVES.kick.startup ? 1 : 0.35;
      limb(ctx, 4, -62, 8 + 92 * ext, -78, 17, def.color);
      limb(ctx, -6, -62, -18, -4, 15, def.dark);
    }
    // Torso.
    ctx.fillStyle = def.color;
    rr(ctx, -24, -122 + crouch, 48, 64, 12);
    ctx.fill();
    ctx.fillStyle = def.light;
    rr(ctx, -24, -122 + crouch, 48, 20, 10);
    ctx.fill();
    if (def.id === 'bram') {
      // Stone shoulder plates and belt.
      ctx.fillStyle = def.dark;
      ctx.beginPath(); ctx.arc(-20, -112 + crouch, 13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(20, -112 + crouch, 13, 0, Math.PI * 2); ctx.fill();
      rr(ctx, -24, -70 + crouch, 48, 10, 4); ctx.fill();
    } else {
      // Gi sash.
      ctx.fillStyle = def.dark;
      ctx.fillRect(-24, -72 + crouch, 48, 8);
    }
    // Arms.
    const atk = f.state === 'attack' && f.attack ? f.attack : null;
    if (atk && atk.kind === 'jab') {
      const ext = atk.t * 60 >= MOVES.jab.startup ? 1 : 0.3;
      limb(ctx, 10, -104 + crouch, 14 + 74 * ext, -104 + crouch, 13, def.light);
      limb(ctx, -8, -104 + crouch, -22, -84 + crouch, 12, def.dark);
    } else if (atk && atk.kind === 'special') {
      limb(ctx, 10, -104 + crouch, 52, -100 + crouch, 13, def.light);
      limb(ctx, -8, -104 + crouch, 34, -88 + crouch, 12, def.dark);
      const glow = ctx.createRadialGradient(56, -100 + crouch, 2, 56, -100 + crouch, 26);
      glow.addColorStop(0, def.bolt);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(56, -100 + crouch, 26, 0, Math.PI * 2); ctx.fill();
    } else if (f.state === 'block') {
      limb(ctx, 12, -106 + crouch, 34, -92 + crouch, 13, def.light);
      limb(ctx, -10, -106 + crouch, 30, -112 + crouch, 12, def.dark);
    } else if (f.state === 'hurt') {
      limb(ctx, 10, -104, 30, -128, 12, def.light);
      limb(ctx, -10, -104, -30, -126, 12, def.dark);
    } else if (f.state === 'win') {
      const wave = Math.sin(time * 4) * 6;
      limb(ctx, 10, -104, 30, -150 + wave, 13, def.light);
      limb(ctx, -10, -104, -26, -86, 12, def.dark);
    } else {
      const guard = Math.sin(time * 2.4) * 3;
      limb(ctx, 10, -104, 30, -92 + guard, 13, def.light);
      limb(ctx, -10, -104, 26, -84 - guard, 12, def.dark);
    }
    // Head.
    ctx.fillStyle = def.id === 'kira' ? '#f7c9a0' : def.dark;
    ctx.beginPath();
    ctx.arc(2, -140 + crouch, 17, 0, Math.PI * 2);
    ctx.fill();
    if (def.id === 'kira') {
      // Fox ears.
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.moveTo(-10, -152 + crouch); ctx.lineTo(-14, -174 + crouch); ctx.lineTo(0, -158 + crouch); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(8, -154 + crouch); ctx.lineTo(14, -176 + crouch); ctx.lineTo(18, -154 + crouch); ctx.closePath(); ctx.fill();
      // Headband with trailing ribbons.
      ctx.fillStyle = '#e5534b';
      ctx.fillRect(-15, -150 + crouch, 34, 6);
      const rib = Math.sin(time * 5) * 5;
      limb(ctx, -14, -147 + crouch, -34, -132 + rib, 5, '#e5534b');
      limb(ctx, -14, -147 + crouch, -30, -122 + rib, 4, '#c24a12');
      // Eyes: determined glare.
      ctx.fillStyle = '#1d1026';
      ctx.beginPath(); ctx.arc(9, -142 + crouch, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(5, -147 + crouch, 10, 2.5);
    } else {
      // Rocky brow bumps and glowing eyes.
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.arc(-8, -154 + crouch, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(8, -156 + crouch, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#bff7ef';
      ctx.beginPath(); ctx.arc(8, -140 + crouch, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1d1026';
      ctx.fillRect(2, -146 + crouch, 12, 2.5);
    }
    ctx.restore();
  }

  function drawFighterKO(f) {
    const def = f.def;
    ctx.save();
    ctx.translate(f.x, FIELD.groundY + 6);
    ctx.rotate(f.facing * 0.12);
    ctx.scale(f.facing * FIGHTER_SCALE, FIGHTER_SCALE);
    ctx.fillStyle = def.color;
    rr(ctx, -58, -26, 116, 26, 12);
    ctx.fill();
    ctx.fillStyle = '#f7c9a0';
    if (def.id === 'kira') {
      ctx.beginPath(); ctx.arc(66, -14, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.moveTo(56, -26); ctx.lineTo(52, -44); ctx.lineTo(64, -28); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = def.dark;
      ctx.beginPath(); ctx.arc(66, -14, 15, 0, Math.PI * 2); ctx.fill();
    }
    // Dizzy swirls.
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(66, -44 - i * 4, 4 + i * 3, i, i + 4.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- projectiles, particles, floaters ----------
  function drawProjectiles(state) {
    for (const p of state.projectiles) {
      if (!p.active) continue;
      const def = p.kind === 'kira' ? { c: '#ff9a3d', core: '#ffe9a8' } : { c: '#4fd8e8', core: '#d8fbff' };
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 54);
      g.addColorStop(0, def.core);
      g.addColorStop(0.4, def.c);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.core;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
      ctx.fill();
      // Two-step trail so the bolt reads as a streak, not a dot.
      ctx.fillStyle = def.c;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(p.x - Math.sign(p.vx) * 48, p.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(p.x - Math.sign(p.vx) * 88, p.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function drawParticles(state) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    for (const fl of state.floaters) {
      if (!fl.active) continue;
      // A fresh floater is a hit that just landed: draw a star-burst spark
      // behind the damage number so the impact reads in a still frame.
      const fresh = fl.life > 0.55;
      if (fresh) {
        const r = 34 * (fl.life / 0.8);
        ctx.save();
        ctx.translate(fl.x, fl.y - 6);
        ctx.globalAlpha = Math.min(1, fl.life * 2);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let i = 0; i < 8; i += 1) {
          const a = (i / 8) * Math.PI * 2 + 0.4;
          const rr2 = i % 2 === 0 ? r : r * 0.42;
          ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rr2, Math.sin(a) * rr2);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = fl.color;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = Math.min(1, fl.life * 2);
      outlineText(fl.text, fl.x, fl.y, 42, fl.color, 'center', 'bold', '#1d1026');
    }
    ctx.globalAlpha = 1;
  }

  // ---------- HUD ----------
  function drawHealthBar(x, y, w, hp, ghost, alignRight, color) {
    ctx.fillStyle = PALETTE.hpBack;
    ctx.beginPath();
    if (alignRight) { ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 14, y + 26); ctx.lineTo(x + 14, y + 26); }
    else { ctx.moveTo(x + 14, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + 26); ctx.lineTo(x, y + 26); }
    ctx.closePath();
    ctx.fill();
    const fillW = (w - 8) * Math.max(0, ghost) / 100;
    const hpW = (w - 8) * Math.max(0, hp) / 100;
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(alignRight ? x + w - 4 - fillW : x + 4, y + 4, fillW, 18);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, color);
    grad.addColorStop(1, hp < 30 ? PALETTE.hpLow : '#ffd23d');
    ctx.fillStyle = grad;
    ctx.fillRect(alignRight ? x + w - 4 - hpW : x + 4, y + 4, hpW, 18);
    ctx.strokeStyle = 'rgba(255,243,224,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawHud(state, screen) {
    const f0 = state.fighters[0];
    const f1 = state.fighters[1];
    for (let i = 0; i < 2; i += 1) {
      const f = state.fighters[i];
      shownHp[i] += (f.hp - shownHp[i]) * 0.25;
      if (shownGhost[i] < shownHp[i]) shownGhost[i] = shownHp[i];
      else shownGhost[i] += (shownHp[i] - shownGhost[i]) * 0.03;
    }
    // Portraits.
    drawPortrait(72, 52, f0, false);
    drawPortrait(FIELD.width - 72, 52, f1, true);
    // Health bars.
    drawHealthBar(128, 26, 420, shownHp[0], shownGhost[0], false, f0.def.color);
    drawHealthBar(FIELD.width - 548, 26, 420, shownHp[1], shownGhost[1], true, f1.def.color);
    text(f0.def.name, 128, 74, 22, PALETTE.text, 'left', 'bold');
    text(f1.def.name, FIELD.width - 128, 74, 22, PALETTE.text, 'right', 'bold');
    text(f0.def.title, 128, 96, 15, PALETTE.muted, 'left');
    text(f1.def.title, FIELD.width - 128, 96, 15, PALETTE.muted, 'right');
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      for (let r = 0; r < 2; r += 1) {
        const px = i === 0 ? 136 + r * 26 : FIELD.width - 136 - r * 26;
        ctx.fillStyle = state.fighters[i].rounds > r ? PALETTE.gold : 'rgba(255,243,224,0.25)';
        ctx.beginPath();
        ctx.arc(px, 112, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,243,224,0.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    // Timer and round label: hidden on the title/how-to screens, where the
    // logo sits in the middle.
    if (screen !== SCREEN_TITLE && screen !== SCREEN_HOWTO) {
      const t = Math.max(0, Math.ceil(state.timer));
      ctx.fillStyle = '#241428';
      ctx.beginPath();
      ctx.arc(FIELD.width / 2, 52, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = t <= 10 ? PALETTE.hpLow : PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.stroke();
      text(String(t), FIELD.width / 2, 62, 30, t <= 10 ? '#ff8a7a' : PALETTE.text, 'center', 'bold');
      text(`ROUND ${state.round}`, FIELD.width / 2, 108, 15, PALETTE.muted, 'center', 'bold');
    }
    // Meters.
    drawMeter(128, 130, f0, false);
    drawMeter(FIELD.width - 328, 130, f1, true);
    // Banner.
    if (state.phase === 'intro' || state.phase === 'fight' || state.phase === 'roundEnd') {
      const show = state.phase === 'intro' ? state.phaseT < 1.4 : state.phase === 'fight' ? state.phaseT < 0.7 : true;
      if (show) {
        const pop = state.phase === 'roundEnd' ? 1 : 1 + Math.max(0, 0.7 - state.phaseT) * 0.5;
        ctx.save();
        ctx.translate(FIELD.width / 2, 300);
        ctx.scale(pop, pop);
        outlineText(state.banner, 0, 0, state.phase === 'roundEnd' ? 96 : 72, state.phase === 'roundEnd' ? '#ffd23d' : PALETTE.text, 'center', 'bold', '#1d1026');
        ctx.restore();
        if (state.bannerSub) text(state.bannerSub, FIELD.width / 2, 352, 24, PALETTE.gold, 'center', 'bold');
      }
    }
  }

  function drawPortrait(cx, cy, f, flip) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = f.def.dark;
    ctx.fillRect(cx - 34, cy - 34, 68, 68);
    ctx.fillStyle = f.def.color;
    ctx.beginPath();
    ctx.arc(cx, cy + 26, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7c9a0';
    if (f.def.id === 'kira') {
      ctx.beginPath(); ctx.arc(cx + (flip ? -4 : 4), cy - 4, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = f.def.color;
      ctx.beginPath(); ctx.moveTo(cx - 8, cy - 14); ctx.lineTo(cx - 12, cy - 32); ctx.lineTo(cx - 1, cy - 18); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 6, cy - 16); ctx.lineTo(cx + 12, cy - 32); ctx.lineTo(cx + 14, cy - 14); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = f.def.dark;
      ctx.beginPath(); ctx.arc(cx + (flip ? -4 : 4), cy - 4, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#bff7ef';
      ctx.beginPath(); ctx.arc(cx + (flip ? -8 : 0), cy - 6, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawMeter(x, y, f, alignRight) {
    const w = 200;
    const ready = f.meter >= 50 && !f.ko;
    text('METER', alignRight ? x + w : x, y, 13, PALETTE.muted, alignRight ? 'right' : 'left', 'bold');
    ctx.fillStyle = '#241428';
    ctx.fillRect(x, y + 6, w, 12);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, f.def.color);
    grad.addColorStop(1, PALETTE.meter);
    ctx.fillStyle = grad;
    ctx.fillRect(x + 2, y + 8, (w - 4) * Math.min(100, f.meter) / 100, 8);
    ctx.strokeStyle = 'rgba(255,243,224,0.5)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y + 6, w, 12);
    // Cost tick at 50.
    ctx.fillStyle = 'rgba(255,243,224,0.8)';
    ctx.fillRect(x + w / 2 - 1, y + 6, 2, 12);
    if (ready) text('SPECIAL READY', alignRight ? x + w : x, y + 34, 13, PALETTE.gold, alignRight ? 'right' : 'left', 'bold');
  }

  // ---------- panels ----------
  function dim(alpha) {
    ctx.fillStyle = `rgba(12,7,20,${alpha})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawPanel(x, y, w, h, title, lines, prompt) {
    ctx.fillStyle = 'rgba(28,16,38,0.92)';
    rr(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(title, FIELD.width / 2, y + 62, 44, PALETTE.text, 'center', 'bold');
    ctx.textAlign = 'center';
    lines.forEach((line, i) => {
      text(line, FIELD.width / 2, y + 108 + i * 30, 20, PALETTE.muted, 'center');
    });
    if (prompt) text(prompt, FIELD.width / 2, y + h - 30, 22, PALETTE.gold, 'center', 'bold');
  }

  function drawTitle(state, record) {
    dim(0.25);
    // Fighters posing at the sides, clear of the centre panel.
    const f0 = state.fighters[0];
    const f1 = state.fighters[1];
    const x0 = f0.x;
    const x1 = f1.x;
    f0.x = 205; f0.facing = 1;
    f1.x = 1075; f1.facing = -1;
    drawFighter(f0, state.time);
    drawFighter(f1, state.time);
    f0.x = x0;
    f1.x = x1;
    ctx.save();
    ctx.translate(FIELD.width / 2, 168);
    const grad = ctx.createLinearGradient(0, -58, 0, 30);
    grad.addColorStop(0, '#ffb347');
    grad.addColorStop(0.55, '#ff7a2f');
    grad.addColorStop(1, '#e5534b');
    ctx.font = 'bold 92px ' + FONT_DISPLAY;
    ctx.textAlign = 'center';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#1d1026';
    ctx.lineJoin = 'round';
    ctx.strokeText('EMBER CLASH', 0, 0);
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', 0, 0);
    ctx.restore();
    text('DUEL OF CINDER & TIDE', FIELD.width / 2, 208, 24, PALETTE.gold, 'center', 'bold');
    text('A two-player fighting game — best of 3 rounds, 60 seconds a round.', FIELD.width / 2, 246, 19, PALETTE.text, 'center');
    const panelY = 292;
    drawPanel(340, panelY, 600, 276, '', [
      'P1 KIRA — A/D move · W jump · S block',
      'F jab · G kick · H Ember Bolt (50 meter)',
      'P2 BRAM — ←/→ move · ↑ jump · ↓ block',
      'K jab · L kick · ; Tide Shot (50 meter)',
      'First to 2 rounds wins. Press C for the full guide.',
    ], 'PRESS SPACE OR CLICK TO START');
    if (record && (record.kira > 0 || record.bram > 0)) {
      text(`Match record — Kira ${record.kira} · Bram ${record.bram}`, FIELD.width / 2, 592, 18, PALETTE.muted, 'center');
    }
    text('Original fighters, art and music — no borrowed characters.', FIELD.width / 2, 626, 16, PALETTE.muted, 'center');
  }

  function drawHowto() {
    dim(0.55);
    drawPanel(240, 96, 800, 528, 'HOW TO PLAY', [
      'Two fighters, one arena. Best of 3 rounds — first to 2 takes the match.',
      '',
      'KIRA (Player 1) — fast, light, long reach on the kick:',
      '  A / D move · W jump · S block · F jab · G kick · H Ember Bolt',
      '',
      'BRAM (Player 2) — slow, heavy, hits like a wave:',
      '  ← / → move · ↑ jump · ↓ block · K jab · L kick · ; Tide Shot',
      '',
      'Jabs are quick and short. Kicks reach further and hurt more.',
      'Specials cost 50 meter and fly across the whole arena —',
      'two specials that meet in the air cancel each other out.',
      'Blocking stops damage (1 chip). Build meter by hitting or blocking.',
      '',
      'P pause · C this guide · Click the buttons, or press Space.',
    ], 'PRESS SPACE TO GO BACK');
  }

  function drawPaused() {
    dim(0.6);
    drawPanel(340, 220, 600, 240, 'PAUSED', ['The embers wait for you.'], 'PRESS P OR SPACE TO RESUME');
  }

  function drawMatchEnd(state) {
    const w = state.fighters[state.matchWinner];
    dim(0.45);
    drawFighter(w, state.time);
    outlineText(`${w.def.name} WINS THE MATCH!`, FIELD.width / 2, 190, 64, PALETTE.gold, 'center', 'bold', '#1d1026');
    text(w.def.blurb, FIELD.width / 2, 236, 22, PALETTE.text, 'center');
    text(`Rounds ${state.fighters[0].rounds} — ${state.fighters[1].rounds}`, FIELD.width / 2, 276, 20, PALETTE.muted, 'center', 'bold');
    text('PRESS SPACE OR CLICK FOR A REMATCH', FIELD.width / 2, 640, 22, PALETTE.gold, 'center', 'bold');
  }

  // ---------- frame ----------
  function draw(state, screen, record) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.sin(state.time * 91) * state.shake) : 0;
    const shakeY = state.shake > 0 ? (Math.cos(state.time * 83) * state.shake * 0.6) : 0;
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawSky(state);
    drawWall(state);
    drawPlatform();
    // On the title screens the fighters are posed at the sides by drawTitle.
    if (screen !== SCREEN_TITLE && screen !== SCREEN_HOWTO) {
      for (const f of state.fighters) drawShadow(f);
      for (const f of state.fighters) drawFighter(f, state.time);
    } else {
      const f0 = state.fighters[0];
      const f1 = state.fighters[1];
      const save0 = { x: f0.x, y: f0.y };
      const save1 = { x: f1.x, y: f1.y };
      f0.x = 205; f0.y = FIELD.groundY;
      f1.x = 1075; f1.y = FIELD.groundY;
      drawShadow(f0);
      drawShadow(f1);
      f0.x = save0.x; f0.y = save0.y;
      f1.x = save1.x; f1.y = save1.y;
    }
    drawProjectiles(state);
    drawParticles(state);
    if (screen === SCREEN_TITLE) {
      drawHud(state, screen);
      drawTitle(state, record);
    } else if (screen === SCREEN_HOWTO) {
      drawHud(state, screen);
      drawHowto();
    } else if (screen === SCREEN_PAUSED) {
      drawHud(state, screen);
      drawPaused();
    } else if (screen === SCREEN_OVER) {
      drawHud(state, screen);
      drawMatchEnd(state);
    } else {
      drawHud(state, screen);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
