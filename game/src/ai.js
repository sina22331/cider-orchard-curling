// Rival skip brain: reads the house, picks draw / guard / takeout / freeze /
// raise / peel, and throws with error scaled by its draw/takeout ratings.
// It plans against the same physics the player uses, honey lanes included.
import { SHEET, distToButton, inHouse, isFreeGuard, drawSpeed, sweptFactor } from "./physics.js";

export function planAiShot(state, rng) {
  const { stones, end, thrown, hammer } = state;
  const me = 1, foe = 0;
  const live = stones.filter((s) => !s.dead);
  const mine = live.filter((s) => s.team === me).sort((a, b) => distToButton(a) - distToButton(b));
  const theirs = live.filter((s) => s.team === foe).sort((a, b) => distToButton(a) - distToButton(b));
  const myBest = mine.find(inHouse), foeBest = theirs.find(inHouse);
  const stonesLeft = 16 - thrown;
  const lastStone = stonesLeft === 1;
  const myGuard = live.find((s) => s.team === me && isFreeGuard(s));
  const skill = state.skip;

  let call = "draw", target = { x: SHEET.teeX, y: SHEET.teeY };
  let reason = "Draw to the button";
  if (foeBest && (!myBest || distToButton(foeBest) < distToButton(myBest))) {
    // Opponent counting: remove it, freeze on it, or draw around.
    if (thrown < 5 && distToButton(foeBest) < 70) {
      // Early end: never peel your own setup away — draw around and build.
      call = "draw"; target = { x: SHEET.teeX - 6, y: SHEET.teeY + (foeBest.y > SHEET.teeY ? -52 : 52) };
      reason = "Draw around the guard";
    } else if (skill.takeout > 68 || lastStone) {
      call = lastStone && hammer === me ? "takeout" : (thrown >= 8 && rng.next() < 0.3 ? "peel" : "takeout");
      target = { x: foeBest.x, y: foeBest.y };
      reason = call === "peel" ? "Peel it all away" : "Take out the counter";
    } else {
      call = "freeze"; target = { x: foeBest.x - SHEET.stoneR * 2, y: foeBest.y };
      reason = "Freeze onto their stone";
    }
  } else if (myBest && theirs.length && thrown > 3) {
    if (myGuard && rng.next() < 0.4) {
      call = "raise"; target = { x: myGuard.x, y: myGuard.y };
      reason = "Raise our guard in";
    } else {
      call = "guard";
      target = { x: SHEET.teeX - 205, y: SHEET.teeY + (myBest.y - SHEET.teeY) * 0.55 };
      reason = "Guard the counter";
    }
  } else if (hammer === me && thrown < 6 && !foeBest) {
    call = "guard"; target = { x: SHEET.teeX - 215, y: SHEET.teeY + (rng.next() < 0.5 ? -34 : 34) };
    reason = "Corner guard, build the end";
  } else if (myGuard && foeBest) {
    call = "raise"; target = { x: myGuard.x, y: myGuard.y };
    reason = "Raise in for two";
  }
  if (end >= 8 && state.score[me] < state.score[foe] && foeBest && call === "guard") {
    call = "takeout"; target = { x: foeBest.x, y: foeBest.y };
    reason = "Desperate takeout";
  }
  return { call, target, reason };
}

// Turn a plan into a throw: aim point, speed and spin, with rating error.
export function aiThrow(state, plan, rng, env) {
  const skill = state.skip;
  const isHit = ["takeout", "peel", "raise"].includes(plan.call);
  const rating = isHit ? skill.takeout : skill.draw;
  const errScale = (100 - rating) / 100;
  const aimErr = rng.gauss() * 26 * errScale;
  const weightErr = 1 + rng.gauss() * 0.16 * errScale;
  const spin = plan.target.y >= SHEET.teeY ? -1 : 1;
  // Aim off for curl: stones bend toward spin side late in the slide.
  const aimY = plan.target.y - spin * 34 * env.curl;
  const dx = plan.target.x - SHEET.hackX, dy = aimY + aimErr - SHEET.teeY;
  const angle = Math.atan2(dy, dx);
  // Calibrate weight for the sweepers: the stone will be swept at roughly
  // the skip's sweep rating (plus a margin) while painting its own
  // half-strength lane, so bare-ice draw weight would run through the house.
  const sweepEst = Math.min(1, skill.sweep / 110 + 0.08);
  const base = drawSpeed(env.friction * sweptFactor(sweepEst), SHEET.hackX, plan.target.x + 14);
  const mult = { draw: 1.0, guard: 1.0, freeze: 1.03, takeout: 1.34, raise: 1.16, peel: 1.5 }[plan.call];
  const speed = base * mult * weightErr;
  return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, spin, call: plan.call, reason: plan.reason };
}

// How hard the rival sweepers work on their own stone (0..1).
export function aiSweepPower(state, stone) {
  if (!stone || stone.team !== 1) return 0;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 30 || speed > 330) return 0;
  return Math.min(1, state.skip.sweep / 110);
}
