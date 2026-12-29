// Stone physics on the orchard sheet: friction, curl, collisions, and the
// signature honey lanes — swept brush trails that stay on the ice for the
// rest of the end, cutting friction (labelled in %) and steering later
// stones that ride them. All coordinates are canvas pixels.

export const SHEET = {
  x0: 168, x1: 1012, y0: 116, y1: 634,
  hackX: 228, hogX: 438, teeX: 868, teeY: 375,
  houseR: 98, stoneR: 18, backX: 1000,
};
export const RING_RADII = [98, 70, 42, 15];

// Balance constants (2026-12-29 review fix): sweeping alone cuts friction
// by at most 25%, and a honey lane only bites at half strength on the stone
// that is painting it right now (later stones get the full cut). Default
// draw weight is calibrated for medium sweeping, so a full sweep carries a
// default draw to the back of the house instead of through it.
export const SWEEP_CUT = 0.25;
export const DRAW_CAL = 0.835; // default-weight calibration (medium sweep)
// Honey lanes are scraped a little by every stone that passes: after each
// settled throw every lane keeps 85% of its cut (labels show the live %).
export const LANE_DECAY = 0.85;
export function laneStrength(sweep, honeyBonus = 0) {
  return Math.min(0.34, 0.07 + 0.19 * sweep + honeyBonus);
}
// Friction multiplier from the lane a stone is freshly painting under
// itself at the given sweep power (half strength, as in stepStones).
export function freshLaneFactor(sweep, honeyBonus = 0) {
  return 1 - 0.5 * laneStrength(sweep, honeyBonus);
}
// Effective friction multiplier for a sliding stone that is being swept at
// `sweep` while painting its own lane — used to calibrate throw weights.
export function sweptFactor(sweep, honeyBonus = 0) {
  return (1 - SWEEP_CUT * sweep) * freshLaneFactor(sweep, honeyBonus);
}

export function makeStone(team, id, x, y) {
  return {
    team, id, x, y, vx: 0, vy: 0, spin: 1, angle: 0,
    moving: false, dead: false, touched: false, root: 1, mass: 1,
    rodeLane: false, settled: true,
  };
}

export function distToButton(s) {
  return Math.hypot(s.x - SHEET.teeX, s.y - SHEET.teeY);
}
export function inHouse(s) {
  return distToButton(s) - SHEET.stoneR <= SHEET.houseR;
}
export function isFreeGuard(s) {
  // Free-guard zone: between hog line and tee, outside the house.
  return !s.dead && s.x > SHEET.hogX && s.x < SHEET.teeX &&
    Math.abs(s.y - SHEET.teeY) < SHEET.houseR + 10 && !inHouse(s);
}

// Friction multiplier a honey lane applies at a point (1 = plain ice).
// A lane bites at half strength on the stone currently painting it
// (lane.owner === stone); every later stone gets the full cut.
export function laneFactorAt(lanes, x, y, stone = null) {
  let factor = 1, steer = null;
  for (const lane of lanes) {
    const dx = x - lane.x, dy = y - lane.y;
    const along = dx * lane.dx + dy * lane.dy;
    const across = Math.abs(-dx * lane.dy + dy * lane.dx);
    if (along > -6 && along < lane.len && across < lane.w) {
      const strength = lane.owner && lane.owner === stone
        ? lane.strength * 0.5 : lane.strength;
      const f = 1 - strength * (1 - across / lane.w);
      if (f < factor) { factor = f; steer = lane; }
    }
  }
  return { factor, steer };
}

// Advance every stone one fixed step. env: {friction, curl, sweepOf(stone)}
// events collects {type:'clack'|'out', ...} for sound and rules.
export function stepStones(stones, lanes, env, dt, events) {
  for (const s of stones) {
    if (s.dead) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed < 0.6) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
    s.moving = true;
    const ux = s.vx / speed, uy = s.vy / speed;
    const sweep = env.sweepOf ? env.sweepOf(s) : 0;
    const lane = laneFactorAt(lanes, s.x, s.y, s);
    if (lane.steer && speed > 40) s.rodeLane = true;
    // env.selfLaneFactor (aim prediction only): the half-strength lane the
    // stone will paint under itself, combined by min like real lanes.
    const laneFactor = Math.min(lane.factor, env.selfLaneFactor ?? 1);
    let friction = env.friction * laneFactor * (1 - SWEEP_CUT * sweep);
    if (s.brakeInHouse && inHouse(s)) friction *= 1.9;
    // Curl: lateral acceleration grows as the stone slows; sweeping holds line.
    const curlAmt = env.curl * 15 * s.spin * Math.max(0, 1 - speed / 430) * (1 - 0.55 * sweep);
    let ax = -ux * friction + -uy * curlAmt;
    let ay = -uy * friction + ux * curlAmt;
    if (lane.steer) { // honey lane gently pulls the stone along its grain
      const pull = 26 * (lane.steer.steerPower || 1);
      ax += (lane.steer.dx - ux) * pull;
      ay += (lane.steer.dy - uy) * pull;
    }
    s.vx += ax * dt; s.vy += ay * dt;
    const ns = Math.hypot(s.vx, s.vy);
    if (ns < 2.2 && speed < 14) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.angle += s.spin * dt * (0.4 + speed / 160);
    if (s.x > SHEET.backX + SHEET.stoneR || s.y < SHEET.y0 - 4 ||
        s.y > SHEET.y1 + 4 || s.x < SHEET.x0 - 30) {
      s.dead = true; s.moving = false;
      events.push({ type: "out", stone: s });
    }
  }
  // Stone-on-stone collisions: equal granite, near-elastic, root/mass aware.
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.dead || b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy), min = SHEET.stoneR * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d, overlap = min - d;
      const ma = a.mass * a.root, mb = b.mass * b.root;
      a.x -= nx * overlap * (mb / (ma + mb)); a.y -= ny * overlap * (mb / (ma + mb));
      b.x += nx * overlap * (ma / (ma + mb)); b.y += ny * overlap * (ma / (ma + mb));
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) {
        const impulse = -(1 + 0.93) * rel / (1 / ma + 1 / mb);
        a.vx -= impulse / ma * nx; a.vy -= impulse / ma * ny;
        b.vx += impulse / mb * nx; b.vy += impulse / mb * ny;
        a.touched = b.touched = true;
        a.moving = b.moving = true;
        events.push({ type: "clack", x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: Math.min(1, -rel / 260) });
      }
    }
  }
}

export function anyMoving(stones) {
  return stones.some((s) => !s.dead && Math.hypot(s.vx, s.vy) > 0.6);
}

// Score an end: only the team closest to the button counts, one point per
// stone nearer than the opponents' best. Returns {team, points, counters}.
export function scoreEnd(stones) {
  const live = stones.filter((s) => !s.dead && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { team: -1, points: 0, counters: [] };
  const team = live[0].team;
  const counters = [];
  for (const s of live) {
    if (s.team !== team) break;
    counters.push(s);
  }
  return { team, points: counters.length, counters };
}

// Simulate a lone stone for the aim guide (no collisions), returning points.
// The guide assumes medium sweeping (sweep 0.5) including the half-strength
// lane the stone will paint under itself, matching how default weight is
// calibrated — so the dotted path is where a normally-swept stone ends up.
export const PREDICT_SWEEP = 0.5;
export function predictPath(x, y, vx, vy, spin, lanes, env) {
  const ghost = makeStone(0, -1, x, y);
  ghost.vx = vx; ghost.vy = vy; ghost.spin = spin;
  const pts = [];
  const events = [];
  const predictEnv = {
    ...env,
    sweepOf: () => PREDICT_SWEEP,
    selfLaneFactor: freshLaneFactor(PREDICT_SWEEP),
  };
  for (let i = 0; i < 900; i++) {
    stepStones([ghost], lanes, predictEnv, 1 / 60, events);
    if (i % 7 === 0) pts.push({ x: ghost.x, y: ghost.y });
    if (ghost.dead || !ghost.moving) break;
  }
  pts.push({ x: ghost.x, y: ghost.y, dead: ghost.dead });
  return pts;
}

// Speed needed for a stone to stop near targetX on plain ice (draw weight).
export function drawSpeed(friction, fromX, toX) {
  return Math.sqrt(2 * friction * Math.max(10, toX - fromX));
}
