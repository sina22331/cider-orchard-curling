// Cider Orchard Curling — game flow: 4 modes, 8-end matches with hammer and
// free-guard rules, strategy cards, honey-lane sweeping, career ladder.
import { SKIPS, VENUES, CARDS, UPGRADES, FEATS, WEATHER, TRIALS, SHOT_CALLS, COUNTS } from "./data.js";
import { SHEET, makeStone, stepStones, anyMoving, scoreEnd, predictPath, drawSpeed, isFreeGuard, inHouse, distToButton, DRAW_CAL, LANE_DECAY, laneStrength } from "./physics.js";
import { planAiShot, aiThrow, aiSweepPower } from "./ai.js";
import { drawScene, W, H } from "./render.js";
import { makeRng, hashSeed } from "./rng.js";
import { initAudio, toggleMute, clack, swish, chime, setRumble } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const rng = makeRng(hashSeed(params.get("seed") || "cider-orchard-2026"));

const save = (() => {
  try { return JSON.parse(localStorage.getItem("cider-orchard") || "{}"); } catch (e) { return {}; }
})();
function persist() {
  try {
    localStorage.setItem("cider-orchard", JSON.stringify({
      coins: G.coins, careerIdx: G.careerIdx,
      upgrades: [...G.upgradesOwned], feats: [...G.feats], trialBest: G.trialBest,
    }));
  } catch (e) { /* private mode: play on without saving */ }
}

const G = {
  mode: "championship", venue: 0, skip: 9, end: 1, endsTotal: 8,
  score: [0, 0], hammer: 1, thrown: 0, turn: 0, stones: [], lanes: [],
  phase: "aim", aim: { x: SHEET.teeX, y: SHEET.teeY - 36, power: 0.5, spin: 1, call: "draw" },
  hand: [], playedCard: null, coins: save.coins ?? 60, careerIdx: save.careerIdx ?? 0,
  trialIdx: 0, trialBest: save.trialBest ?? 0, streak: 0,
  weather: WEATHER[0], weatherList: [], ledger: [],
  message: "", subMessage: "", sweepPower: 0, activeStone: null,
  floaters: [], particles: [], overlay: null, buttons: [], hover: null,
  upgradesOwned: new Set(save.upgrades || []), feats: new Set(save.feats || []),
  predicted: [], time: 0, frozen: false, aiTimer: 0, aiPlan: null,
  challenge: { text: "Take out 3 pear stones", goal: 3, progress: 0, reward: 40, kind: "takeout" },
  stats: { takeouts: 0 }, ledgerTitle: "", ledgerSub: "", ledgerButton: "Continue ▸",
  nextMatchText: "", matchOver: false,
};
let mouse = { x: SHEET.teeX, y: SHEET.teeY, speed: 0, down: false };
let keys = {};
let guardSnapshot = [];
let thrownAtThrow = 0;
let lanePaintAcc = 0;
let lastLaneLabel = 0;

function env() {
  return {
    friction: 56 * VENUES[G.venue].ice * G.weather.ice,
    curl: VENUES[G.venue].curl * G.weather.curl * (G.upgradesOwned.has("stones") ? 1.1 : 1),
  };
}
function say(message, sub = "") { G.message = message; G.subMessage = sub; }
function floater(x, y, text, color = "#b45309") {
  G.floaters.push({ x, y, text, color, life: 1 });
}
function burst(x, y, color, n = 12) {
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, 6.28), v = rng.range(20, 90);
    G.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, r: rng.range(1.5, 3.5), color, life: 1 });
  }
}
function earnFeat(id) {
  if (G.feats.has(id)) return;
  G.feats.add(id);
  const feat = FEATS.find((f) => f.id === id);
  floater(590, 150, `★ FEAT: ${feat.name}`, "#4e7d3a");
  persist();
}
function drawHand() {
  G.hand = rng.shuffle(CARDS.map((c) => c.id)).slice(0, 3);
  G.playedCard = null;
}

function startMatch(mode) {
  G.mode = mode; G.score = [0, 0]; G.ledger = []; G.end = 1;
  G.endsTotal = mode === "endless" ? 99 : 8;
  G.hammer = rng.next() < 0.5 ? 0 : 1;
  G.matchOver = false; G.overlay = null; G.streak = 0;
  if (mode === "career") { G.skip = Math.min(G.careerIdx, 23); G.venue = G.careerIdx % 12; }
  G.weatherList = Array.from({ length: 8 }, () => rng.pick(WEATHER));
  if (mode === "trials") { startTrial(G.trialIdx); return; }
  startEnd();
  say(mode === "career" ? `Career match vs ${SKIPS[G.skip].name}` :
      mode === "endless" ? "Endless Bonspiel — how long is your streak?" :
      `Championship vs ${SKIPS[G.skip].name}`,
    `${VENUES[G.venue].name} · hammer starts with ${G.hammer === 0 ? "Apple (you)" : "Pear"}`);
}
function startEnd() {
  G.stones = []; G.lanes = []; G.thrown = 0; G.activeStone = null;
  G.weather = G.weatherList[(G.end - 1) % 8] || WEATHER[0];
  G.turn = G.hammer === 0 ? 1 : 0;
  drawHand();
  nextTurn();
}
function startTrial(idx) {
  G.trialIdx = idx;
  const trial = TRIALS[idx];
  G.stones = trial.stones.map(([x, y, team], i) => makeStone(team, i + 1, sheetX(x), sheetY(y)));
  G.lanes = []; G.thrown = 0; G.turn = 0; G.end = 1; G.hammer = 0;
  G.weather = WEATHER[idx % WEATHER.length];
  drawHand();
  G.phase = "aim";
  say(`Trial ${idx + 1}: ${trial.name}`, `You have 2 stones — score ${trial.target}+ to pass. R retries, no pressure.`);
}
function sheetX(u) { return SHEET.hackX + (u / 100) * (SHEET.backX - SHEET.hackX); }
function sheetY(u) { return SHEET.teeY + (u / 50) * SHEET.houseR; }

function nextTurn() {
  if (G.mode === "trials") { G.phase = "aim"; return; }
  if (G.thrown >= 16) { finishEnd(); return; }
  if (G.turn === 0) {
    G.phase = "aim";
    const left = 8 - G.stones.filter((s) => s.team === 0).length;
    say(`End ${G.end} — your stone (${left} left)`,
      G.hammer === 0 && left === 1 ? "Hammer stone: last word of the end." :
      "Aim, pick a shot call, play a card if you like — then throw.");
  } else {
    G.phase = "ai"; G.aiTimer = 1.0;
    G.aiPlan = planAiShot({ stones: G.stones, end: G.end, thrown: G.thrown, hammer: G.hammer, skip: SKIPS[G.skip], score: G.score }, rng);
    say(`${SKIPS[G.skip].name} calls: ${G.aiPlan.reason}`, "Watch their sweepers paint honey lanes too.");
  }
}

function cardMods() {
  const mods = { sweep: 1, laneW: 1, aim: 1, weight: 1, curl: 1, brake: false, root: 1, mass: 1, steer: 1, luck: 0 };
  if (G.playedCard == null) return mods;
  const card = CARDS[G.playedCard], p = card.power;
  if (card.kind === "sweep" || card.kind === "sweep2") mods.sweep = 1 + 0.35 * p;
  if (card.kind === "lane") mods.laneW = 1 + 0.5 * p;
  if (card.kind === "aim") mods.aim = 1 / (1 + 0.8 * p);
  if (card.kind === "weight") mods.weight = 1 / (1 + 0.8 * p);
  if (card.kind === "curl") mods.curl = 1 + 0.3 * p;
  if (card.kind === "brake") mods.brake = true;
  if (card.kind === "root") mods.root = 1 + 0.9 * p;
  if (card.kind === "mass") mods.mass = 1 + 0.35 * p;
  if (card.kind === "steer") mods.steer = 1 + 0.8 * p;
  if (card.kind === "luck") mods.luck = p;
  return mods;
}

function deliver(team, vx, vy, spin, call) {
  const id = G.stones.filter((s) => s.team === team).length + 1;
  const stone = makeStone(team, id, SHEET.hackX, SHEET.teeY);
  stone.vx = vx; stone.vy = vy; stone.spin = spin;
  const mods = team === 0 ? cardMods() : { root: 1, mass: 1, brake: false };
  stone.root = mods.root; stone.mass = mods.mass; stone.brakeInHouse = mods.brake;
  stone.call = call;
  guardSnapshot = G.stones.filter(isFreeGuard).map((s) => ({ stone: s, x: s.x, y: s.y, team: s.team }));
  thrownAtThrow = G.thrown;
  G.stones.push(stone);
  G.activeStone = stone;
  G.phase = "sliding";
  G.sweepPower = 0; lanePaintAcc = 0;
  if (team === 0 && G.playedCard != null) {
    const card = CARDS[G.playedCard];
    floater(SHEET.hackX + 60, SHEET.teeY - 60, card.name + "!", "#92600a");
    G.hand = G.hand.filter((c) => c !== G.playedCard);
    G.hand.push(rng.int(0, 35));
    G.playedCard = null;
  }
}

function playerThrow() {
  if (G.phase !== "aim" || G.overlay) return;
  initAudio();
  const shot = SHOT_CALLS.find((s) => s.id === G.aim.call);
  const mods = cardMods();
  const wobble = (G.upgradesOwned.has("shoes") ? 0.7 : 1) * mods.aim;
  const aimX = G.aim.x + rng.gauss() * 3 * wobble;
  const aimY = G.aim.y + rng.gauss() * 3 * wobble;
  const base = drawSpeed(env().friction, SHEET.hackX, Math.max(SHEET.hackX + 60, aimX));
  const weightErr = 1 + rng.gauss() * 0.012 * mods.weight * (G.upgradesOwned.has("gloves") ? 0.7 : 1);
  const speed = base * shot.power * (0.7 + 0.6 * G.aim.power) * DRAW_CAL * weightErr;
  const angle = Math.atan2(aimY - SHEET.teeY, aimX - SHEET.hackX);
  deliver(0, Math.cos(angle) * speed, Math.sin(angle) * speed, G.aim.spin * mods.curl, shot.id);
  say(`${shot.name} away!`, "Sweep: wiggle the mouse or hold SPACE — paint that honey lane.");
}
function aiDeliver() {
  const t = aiThrow({ skip: SKIPS[G.skip] }, G.aiPlan, rng, env());
  deliver(1, t.vx, t.vy, t.spin, t.call);
  say(`${SKIPS[G.skip].name}: ${t.reason}`, "Their brush is painting a lane of its own…");
}

function settleThrow() {
  const stone = G.activeStone;
  // Honey lanes stay all end but get scraped by passing stones: each
  // settled throw leaves every lane at 85% of its cut, and the lane stops
  // being "fresh" (half strength) for the stone that painted it.
  for (const lane of G.lanes) { lane.strength *= LANE_DECAY; lane.owner = null; }
  // Hog-line rule: a stone stopping short of the hog without contact dies.
  if (stone && !stone.dead && !stone.touched && stone.x < SHEET.hogX && G.mode !== "trials") {
    stone.dead = true;
    floater(stone.x, stone.y - 30, "Hogged — removed", "#b91c1c");
  }
  // Free-guard rule (first 5 stones of the end).
  if (thrownAtThrow < 5 && stone) {
    for (const g of guardSnapshot) {
      if (g.team === stone.team) continue;
      if (g.stone.dead || !isFreeGuard(g.stone) && distToButton(g.stone) > SHEET.houseR + 40) {
        if (g.stone.dead || Math.hypot(g.stone.x - g.x, g.stone.y - g.y) > SHEET.stoneR * 2.4) {
          g.stone.dead = false; g.stone.x = g.x; g.stone.y = g.y; g.stone.vx = g.stone.vy = 0;
          stone.dead = true;
          floater(g.x, g.y - 34, "Free guard! Shooter removed", "#b45309");
          say("Free-guard rule", "Guards are protected for the first 5 stones — guard restored, shooter off.");
        }
      }
    }
  }
  if (stone && stone.team === 0) {
    if (stone.rodeLane && inHouse(stone)) earnFeat("honeylane");
    if (!stone.dead && distToButton(stone) < 18) earnFeat("button");
    const removed = guardSnapshot.length; // takeouts counted via out events below
    void removed;
  }
  G.activeStone = null; G.sweepPower = 0; setRumble(0);
  markCounters();
  if (G.mode === "trials") {
    G.thrown++;
    if (G.thrown >= 2) finishTrial();
    else { G.phase = "aim"; say("One stone left", `Score ${TRIALS[G.trialIdx].target}+ to pass ${TRIALS[G.trialIdx].name}.`); }
    return;
  }
  G.thrown++;
  G.turn = G.turn === 0 ? 1 : 0;
  nextTurn();
}
function markCounters() {
  const result = scoreEnd(G.stones);
  for (const s of G.stones) s.counter = result.counters.includes(s);
  return result;
}
function finishTrial() {
  const result = markCounters();
  const pts = result.team === 0 ? result.points : 0;
  const target = TRIALS[G.trialIdx].target;
  const pass = pts >= target;
  if (pass) {
    G.coins += 15 + G.trialIdx * 2;
    G.trialBest = Math.max(G.trialBest, G.trialIdx + 1);
    chime(true);
  } else chime(false);
  G.ledgerTitle = pass ? `Trial passed: ${TRIALS[G.trialIdx].name}` : `Trial missed: ${TRIALS[G.trialIdx].name}`;
  G.ledgerSub = `You scored ${pts}, target was ${target}. ${pass ? "The orchard applauds." : "No pressure — retry or move on."}`;
  G.ledgerButton = pass && G.trialIdx < 23 ? "Next trial ▸" : "Retry trial ▸";
  G.nextMatchText = `Trials cleared: ${G.trialBest}/24`;
  G.overlay = "ledger"; G.matchOver = true;
  persist();
}
function finishEnd() {
  const result = markCounters();
  const row = [0, 0];
  if (result.team >= 0) { row[result.team] = result.points; G.score[result.team] += result.points; }
  G.ledger[G.end - 1] = row;
  if (result.team === -1 && G.hammer === 0) earnFeat("blank");
  if (result.team === 0 && result.points >= 3) earnFeat("three");
  if (G.weather.id === "market") G.coins += 10;
  const blank = result.team === -1;
  if (!blank) G.hammer = result.team === 0 ? 1 : 0;
  const endText = blank ? "Blank end — hammer stays" :
    `${result.team === 0 ? "Apple" : "Pear"} scores ${result.points}`;
  chime(result.team === 0);
  burst(SHEET.teeX, SHEET.teeY - 60, result.team === 0 ? "#c62f2f" : "#d9a51f", 26);
  const lastEnd = G.mode !== "endless" && G.end >= G.endsTotal;
  if (lastEnd && G.score[0] === G.score[1]) {
    G.endsTotal++; // extra end
    say("Tied! Extra end", "One more end decides the orchard.");
  }
  if (lastEnd && G.score[0] !== G.score[1]) { finishMatch(endText); return; }
  G.ledgerTitle = `End ${G.end}: ${endText}`;
  G.ledgerSub = `Hammer next end: ${G.hammer === 0 ? "Apple (you)" : "Pear"}. Honey lanes are scraped fresh.`;
  G.ledgerButton = `Start end ${G.end + 1} ▸`;
  G.nextMatchText = `${VENUES[G.venue].name} · vs ${SKIPS[G.skip].name}`;
  G.overlay = "ledger";
  G.pendingNextEnd = true;
}
function finishMatch(endText) {
  const won = G.score[0] > G.score[1];
  let prize = 0;
  if (won) {
    prize = SKIPS[G.skip].prize * (G.upgradesOwned.has("barn") ? 1.5 : 1) | 0;
    G.coins += prize;
    earnFeat("firstwin");
    if (G.mode === "career") {
      if (G.skip === 23) earnFeat("king");
      G.careerIdx = Math.min(24, G.careerIdx + 1);
      if (G.careerIdx >= 12) earnFeat("ladder12");
    }
  }
  G.ledgerTitle = won ? `🍎 Apple wins ${G.score[0]}–${G.score[1]}!` : `🍐 Pear wins ${G.score[1]}–${G.score[0]}`;
  G.ledgerSub = `${endText}. ${won ? `Prize 🪙 ${prize} cider coins.` : `${SKIPS[G.skip].name} takes the orchard today.`}`;
  G.ledgerButton = G.mode === "career" && won ? "Next rival ▸" : "Rematch ▸";
  G.nextMatchText = G.mode === "career" ? `Career: ${Math.min(G.careerIdx + 1, 24)}/24 — next ${SKIPS[Math.min(G.careerIdx, 23)].name}` :
    `vs ${SKIPS[G.skip].name} at ${VENUES[G.venue].name}`;
  G.overlay = "ledger"; G.matchOver = true;
  chime(won);
  persist();
}

function update(dt) {
  if (!G.frozen) G.time += dt;
  for (const f of G.floaters) { f.y -= 22 * dt; f.life -= dt * 0.5; }
  G.floaters = G.floaters.filter((f) => f.life > 0);
  for (const p of G.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.life -= dt; }
  G.particles = G.particles.filter((p) => p.life > 0);
  if (G.frozen || G.overlay) return;
  if (G.phase === "ai") {
    G.aiTimer -= dt;
    if (G.aiTimer <= 0) aiDeliver();
  }
  if (G.phase === "aim") {
    const shot = SHOT_CALLS.find((s) => s.id === G.aim.call);
    const base = drawSpeed(env().friction, SHEET.hackX, Math.max(SHEET.hackX + 60, G.aim.x));
    const speed = base * shot.power * (0.7 + 0.6 * G.aim.power) * DRAW_CAL;
    const angle = Math.atan2(G.aim.y - SHEET.teeY, G.aim.x - SHEET.hackX);
    G.predicted = predictPath(SHEET.hackX, SHEET.teeY, Math.cos(angle) * speed, Math.sin(angle) * speed, G.aim.spin, G.lanes, env());
  }
  if (G.phase === "sliding") {
    const stone = G.activeStone;
    // sweep input: mouse wiggle speed or held SPACE / SHIFT
    let target = 0;
    if (stone && stone.team === 0) {
      target = Math.min(1, mouse.speed / 900 + (keys[" "] || keys["Shift"] ? 0.75 : 0));
      if (G.upgradesOwned.has("team")) target = Math.max(target, 0.35);
      target *= cardMods().sweep * (G.upgradesOwned.has("brush2") ? 1.25 : G.upgradesOwned.has("brush1") ? 1.12 : 1);
    } else if (stone) {
      target = aiSweepPower({ skip: SKIPS[G.skip] }, stone);
    }
    G.sweepPower += (Math.min(1, target) - G.sweepPower) * Math.min(1, dt * 7);
    if (G.sweepPower > 0.3 && rng.next() < 0.3) swish(G.sweepPower);
    mouse.speed *= Math.pow(0.02, dt);
    const events = [];
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      stepStones(G.stones, G.lanes, {
        ...env(),
        sweepOf: (s) => (s === stone ? G.sweepPower : 0),
      }, dt / steps, events);
    }
    for (const ev of events) {
      if (ev.type === "clack") { clack(ev.power); burst(ev.x, ev.y, "#ffffff", 5); }
      if (ev.type === "out" && ev.stone.team === 1 && stone && stone.team === 0) {
        G.stats.takeouts++;
        if (G.challenge.kind === "takeout") {
          G.challenge.progress++;
          if (G.challenge.progress >= G.challenge.goal && !G.challenge.done) {
            G.challenge.done = true; G.coins += G.challenge.reward;
            floater(640, 130, `Challenge done +🪙${G.challenge.reward}`, "#4e7d3a");
          }
        }
        if (G.stats.takeouts >= 10) earnFeat("takeout");
      }
    }
    // paint honey lane under the brush
    if (stone && !stone.dead && G.sweepPower > 0.22) {
      const speed = Math.hypot(stone.vx, stone.vy);
      lanePaintAcc += speed * dt;
      if (lanePaintAcc > 30 && speed > 45) {
        lanePaintAcc = 0;
        const mods = stone.team === 0 ? cardMods() : { laneW: 1, steer: 1 };
        const strength = laneStrength(G.sweepPower,
          G.upgradesOwned.has("honey") && stone.team === 0 ? 0.06 : 0);
        G.lanes.push({
          x: stone.x - (stone.vx / speed) * 10, y: stone.y - (stone.vy / speed) * 10,
          dx: stone.vx / speed, dy: stone.vy / speed, len: 36,
          w: (9 + G.sweepPower * 6) * mods.laneW, strength,
          steerPower: mods.steer, team: stone.team, owner: stone,
          label: G.time - lastLaneLabel > 2.4 && stone.x > 360 && stone.x < 740,
        });
        if (G.lanes[G.lanes.length - 1].label) lastLaneLabel = G.time;
        if (G.lanes.length > 110) G.lanes.shift();
      }
    }
    if (stone) setRumble(Math.min(0.2, Math.hypot(stone.vx, stone.vy) / 1600));
    if (!anyMoving(G.stones)) settleThrow();
  }
}

// ---------- input ----------
function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) * (W / rect.width), y: (e.clientY - rect.top) * (H / rect.height) };
}
canvas.addEventListener("mousemove", (e) => {
  const p = canvasPos(e);
  mouse.speed = Math.min(1600, mouse.speed + Math.hypot(p.x - mouse.x, p.y - mouse.y) * 6);
  mouse.x = p.x; mouse.y = p.y;
  G.hover = null;
  for (const b of G.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) G.hover = b.id;
  }
  if (G.phase === "aim" && !G.overlay && p.x > SHEET.x0 && p.x < SHEET.x1 && p.y > SHEET.y0 && p.y < SHEET.y1) {
    G.aim.x = Math.max(SHEET.hackX + 70, p.x);
    G.aim.y = Math.max(SHEET.y0 + 18, Math.min(SHEET.y1 - 18, p.y));
  }
});
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  G.aim.power = Math.max(0, Math.min(1, G.aim.power - Math.sign(e.deltaY) * 0.04));
}, { passive: false });
canvas.addEventListener("click", (e) => {
  initAudio();
  const p = canvasPos(e);
  for (const b of G.buttons.slice().reverse()) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  if (G.phase === "aim" && !G.overlay && p.x > SHEET.x0 && p.x < SHEET.x1 && p.y > SHEET.y0 && p.y < SHEET.y1) {
    playerThrow();
  }
});
function handleButton(id) {
  if (id.startsWith("mode:")) startMatch(id.slice(5));
  else if (id.startsWith("shot:")) G.aim.call = id.slice(5);
  else if (id.startsWith("card:")) {
    const cardIdx = Number(id.slice(5));
    G.playedCard = G.playedCard === cardIdx ? null : cardIdx;
    if (G.playedCard != null) say(`Card played: ${CARDS[cardIdx].name}`, CARDS[cardIdx].blurb + " — now throw.");
  } else if (id === "venue") { G.venue = (G.venue + 1) % VENUES.length; say(VENUES[G.venue].name, VENUES[G.venue].blurb); }
  else if (id === "ladder") G.overlay = "ladder";
  else if (id === "help") G.overlay = "help";
  else if (id === "close") G.overlay = null;
  else if (id === "throw") playerThrow();
  else if (id.startsWith("skip:")) { G.skip = Number(id.slice(5)); G.overlay = null; startMatch("championship"); }
  else if (id.startsWith("upgrade:")) {
    const u = UPGRADES.find((x) => x.id === id.slice(8));
    if (!G.upgradesOwned.has(u.id) && G.coins >= u.cost) {
      G.coins -= u.cost; G.upgradesOwned.add(u.id); persist();
      say(`Bought ${u.name}`, u.blurb);
    } else if (!G.upgradesOwned.has(u.id)) say("Not enough cider coins", `${u.name} costs 🪙 ${u.cost}. Win matches and challenges.`);
  } else if (id === "ledger-next") {
    G.overlay = null;
    if (G.mode === "trials") {
      if (G.ledgerButton.startsWith("Next")) startTrial(Math.min(23, G.trialIdx + 1));
      else startTrial(G.trialIdx);
    } else if (G.pendingNextEnd) {
      G.pendingNextEnd = false; G.end++;
      if (G.mode === "endless") { G.endsTotal = G.end; G.streak++; }
      startEnd();
      say(`End ${G.end} of ${G.mode === "endless" ? "∞" : G.endsTotal}`, `${G.weather.name}: ${G.weather.blurb}`);
    } else {
      startMatch(G.mode);
    }
  }
}
window.addEventListener("keydown", (e) => {
  keys[e.key] = true;
  initAudio();
  const k = e.key.toLowerCase();
  if (k >= "1" && k <= "6") G.aim.call = SHOT_CALLS[Number(k) - 1].id;
  else if (k === "a" || k === "q") G.aim.spin = 1;
  else if (k === "d" || k === "e") G.aim.spin = -1;
  else if (k === "w") G.aim.power = Math.min(1, G.aim.power + 0.04);
  else if (k === "s" && G.phase === "aim") G.aim.power = Math.max(0, G.aim.power - 0.04);
  else if (k === "arrowleft") G.aim.y -= 6;
  else if (k === "arrowright") G.aim.y += 6;
  else if (k === "arrowup") G.aim.x += 8;
  else if (k === "arrowdown") G.aim.x -= 8;
  else if (e.key === " ") { e.preventDefault(); if (G.phase === "aim") playerThrow(); }
  else if (k === "l") G.overlay = G.overlay === "ladder" ? null : "ladder";
  else if (k === "h") G.overlay = G.overlay === "help" ? null : "help";
  else if (k === "b") {
    if (G.overlay === "ledger") G.overlay = null;
    else { G.ledgerTitle = "END LEDGER"; G.ledgerSub = "The orchard book, kept honestly."; G.ledgerButton = "Back to ice ▸"; G.pendingNextEnd = false; G.overlay = "ledger"; }
  }
  else if (k === "m") say(toggleMute() ? "Sound off" : "Sound on", "");
  else if (k === "r") {
    if (G.mode === "trials") startTrial(G.trialIdx);
    else if (!G.matchOver) { startEnd(); say(`End ${G.end} restarted`, "No failure pressure in the orchard."); }
  }
  else if (k === "escape") G.overlay = null;
});
window.addEventListener("keyup", (e) => { keys[e.key] = false; });

// ---------- staging for screenshots (real game state, real rendering) ----------
function stageStone(team, id, x, y, angle = 0) {
  const s = makeStone(team, id, x, y); s.angle = angle; G.stones.push(s); return s;
}
function stageLane(x, y, dx, dy, len, strength, label) {
  G.lanes.push({ x, y, dx, dy, len, w: 13, strength, steerPower: 1, team: 0, label });
}
function stageCover() {
  G.mode = "championship"; G.venue = 10; G.skip = 19; G.end = 6; G.endsTotal = 8;
  G.score = [5, 4]; G.hammer = 1; G.weather = WEATHER[3];
  G.weatherList = [WEATHER[0], WEATHER[1], WEATHER[4], WEATHER[2], WEATHER[5], WEATHER[3], WEATHER[0], WEATHER[1]];
  G.ledger = [[2, 0], [0, 1], [1, 0], [0, 2], [2, 1]];
  G.coins = 214; G.careerIdx = 11;
  G.upgradesOwned = new Set(["brush1", "shoes", "honey", "scout"]);
  G.feats = new Set(["firstwin", "three", "takeout", "button", "honeylane"]);
  G.challenge = { text: "Take out 3 pear stones", goal: 3, progress: 2, reward: 40, kind: "takeout" };
  stageStone(0, 1, 652, 318, 0.4); stageStone(1, 1, 700, 428, 1.2);
  stageStone(0, 2, 838, 342, 2.1); stageStone(1, 2, 884, 404, 0.8);
  stageStone(0, 3, 866, 378, 1.6); stageStone(1, 3, 922, 338, 2.8);
  stageStone(0, 4, 806, 448, 0.2); stageStone(1, 4, 762, 300, 1.9);
  stageStone(0, 5, 906, 436, 2.4); stageStone(1, 5, 604, 402, 0.6);
  stageStone(0, 6, 728, 262, 1.1); stageStone(1, 6, 828, 286, 2.2);
  const active = stageStone(0, 7, 512, 356, 0.9);
  active.vx = 210; active.vy = 14; active.moving = true;
  G.activeStone = active; G.thrown = 12; G.turn = 0;
  stageLane(300, 368, 0.99, 0.05, 210, 0.26, true);
  stageLane(430, 352, 0.98, 0.16, 150, 0.22, false);
  stageLane(560, 330, 0.96, 0.24, 180, 0.18, false);
  stageLane(640, 420, 0.97, -0.18, 170, 0.24, true);
  stageLane(330, 410, 0.99, -0.06, 190, 0.15, false);
  drawHand(); G.hand = [0, 17, 35]; G.playedCard = 17;
  G.aim.call = "draw"; G.aim.power = 0.62; G.aim.spin = 1;
  G.phase = "sliding"; G.sweepPower = 0.76; G.frozen = true; G.time = 2.3;
  markCounters();
  say("End 6 — riding the honey lane!", "Honey lane −26% friction · sweep to hold the line");
}
function stageSweep() {
  // Real mid-slide scene (no inset): sweeper tight on the stone, the honey
  // ribbon forming behind it, sweep floater and friction pill in frame.
  stageCover();
  G.sweepPower = 0.92; G.time = 2.3;
  G.activeStone.x = 648; G.activeStone.y = 362;
  G.lanes = [];
  stageLane(356, 376, 0.995, -0.045, 282, 0.26, true);
  stageLane(420, 430, 0.98, -0.14, 210, 0.19, false);
  stageLane(640, 420, 0.97, -0.18, 170, 0.22, false);
  say("SWEEP! Honey lane −26% friction", "Wiggle mouse / hold SPACE — lanes stay all end");
}
function stageLadder() {
  stageCover(); G.frozen = true; G.overlay = "ladder"; G.phase = "aim";
}
function stageLedger() {
  stageCover(); G.frozen = true; G.phase = "aim";
  G.ledger = [[2, 0], [0, 1], [1, 0], [0, 2], [2, 1], [0, 0], [3, 0], [0, 1]];
  G.score = [8, 5]; G.end = 8;
  G.ledgerTitle = "🍎 Apple wins 8–5!";
  G.ledgerSub = "Pear scores 1 in the last end. Prize 🪙 132 cider coins.";
  G.ledgerButton = "Next rival ▸";
  G.nextMatchText = "Career: 12/24 — next Prue Ashmead at Market Green";
  G.overlay = "ledger";
}

// ---------- self-test (?selftest=1): physics, rules, counts, full end sim ----------
function selfTest() {
  const out = [];
  const check = (name, ok) => out.push(`${ok ? "PASS" : "FAIL"} ${name}`);
  check("counts 24/12/36/9+9/4/6/24", COUNTS.skips === 24 && COUNTS.venues === 12 &&
    COUNTS.cards === 36 && COUNTS.upgrades === 9 && COUNTS.feats === 9 &&
    COUNTS.modes === 4 && COUNTS.shots === 6 && COUNTS.trials === 24);
  // draw weight reaches the house
  const e = { friction: 56, curl: 1 };
  const s1 = makeStone(0, 1, SHEET.hackX, SHEET.teeY);
  s1.vx = drawSpeed(56, SHEET.hackX, SHEET.teeX); s1.spin = 1;
  for (let i = 0; i < 900 && !s1.dead; i++) stepStones([s1], [], { ...e, sweepOf: () => 0 }, 1 / 60, []);
  check("draw stops in house", inHouse(s1));
  // honey lane carries a later stone further (full strength for non-owner)
  const mk = () => { const s = makeStone(0, 1, SHEET.hackX, SHEET.teeY); s.vx = 220; return s; };
  const plain = mk(), honey = mk();
  const lanes = [{ x: 300, y: SHEET.teeY, dx: 1, dy: 0, len: 460, w: 22, strength: 0.26, steerPower: 1 }];
  for (let i = 0; i < 900; i++) { stepStones([plain], [], { ...e, sweepOf: () => 0 }, 1 / 60, []); stepStones([honey], lanes, { ...e, sweepOf: () => 0 }, 1 / 60, []); }
  check("honey lane extends slide", honey.x > plain.x + 40 && honey.rodeLane);
  // collision transfers momentum, takeout removes
  const shooter = makeStone(0, 1, 700, SHEET.teeY); shooter.vx = 330;
  const victim = makeStone(1, 1, SHEET.teeX, SHEET.teeY);
  for (let i = 0; i < 600; i++) stepStones([shooter, victim], [], { ...e, sweepOf: () => 0 }, 1 / 60, []);
  check("takeout moves victim out", victim.dead || !inHouse(victim));
  // scoring: closest team counts
  const a = makeStone(0, 1, SHEET.teeX + 10, SHEET.teeY);
  const b = makeStone(0, 2, SHEET.teeX - 30, SHEET.teeY);
  const p = makeStone(1, 1, SHEET.teeX + 60, SHEET.teeY);
  const sc = scoreEnd([a, b, p]);
  check("scoring counts 2 for apple", sc.team === 0 && sc.points === 2);
  // ---- balance acceptance (2026-12-29 review): default weight + sweeping
  // must keep stones on the sheet. Slide helper mirrors the real game:
  // sweep input, honey-lane painting (owner = sliding stone), lane decay.
  const slide = (all, laneList, active, sweep) => {
    let acc = 0;
    for (let i = 0; i < 1500 && anyMoving(all); i++) {
      stepStones(all, laneList, { ...e, sweepOf: (s) => (s === active ? sweep : 0) }, 1 / 60, []);
      const sp = Math.hypot(active.vx, active.vy);
      if (!active.dead && sweep > 0.22) {
        acc += sp / 60;
        if (acc > 30 && sp > 45) {
          acc = 0;
          laneList.push({
            x: active.x - (active.vx / sp) * 10, y: active.y - (active.vy / sp) * 10,
            dx: active.vx / sp, dy: active.vy / sp, len: 36, w: 9 + sweep * 6,
            strength: laneStrength(sweep), steerPower: 1, team: active.team,
            owner: active, label: false,
          });
        }
      }
    }
    for (const lane of laneList) { lane.strength *= LANE_DECAY; lane.owner = null; }
  };
  const playerDefault = () => {
    // exactly the game's default: Draw call, weight 0.5, aim at the button
    // with the built-in curl allowance, DRAW_CAL calibration
    const s = makeStone(0, 1, SHEET.hackX, SHEET.teeY);
    const angle = Math.atan2(-36, SHEET.teeX - SHEET.hackX);
    const speed = drawSpeed(56, SHEET.hackX, SHEET.teeX) * DRAW_CAL;
    s.vx = Math.cos(angle) * speed; s.vy = Math.sin(angle) * speed; s.spin = 1;
    return s;
  };
  { // solo default Draw, full sweep: stops in the house, not through it
    const s = playerDefault(), laneList = [];
    slide([s], laneList, s, 1);
    check(`balance: default Draw full sweep in house (dist ${Math.round(distToButton(s))})`,
      !s.dead && inHouse(s));
  }
  { // medium sweep lands where the dotted prediction says (within 45px)
    const s = playerDefault(), laneList = [];
    const pts = predictPath(SHEET.hackX, SHEET.teeY, s.vx, s.vy, 1, [], e);
    const pred = pts[pts.length - 1];
    slide([s], laneList, s, 0.5);
    const gap = Math.hypot(s.x - pred.x, s.y - pred.y);
    check(`balance: prediction≈medium sweep (gap ${Math.round(gap)}px)`, gap < 45 && !s.dead);
  }
  { // 4 alternating stones, default weight, full sweep: ≥3 stay on sheet,
    // and the AI's first stone does not run out
    const balRng = makeRng(2026);
    const all = [], laneList = [];
    let aiFirstAlive = false;
    for (let t = 0; t < 4; t++) {
      let s;
      if (t % 2 === 0) {
        const plan = planAiShot({ stones: all, end: 1, thrown: t, hammer: 1, skip: SKIPS[9], score: [0, 0] }, balRng);
        const th = aiThrow({ skip: SKIPS[9] }, plan, balRng, e);
        s = makeStone(1, t / 2 + 1, SHEET.hackX, SHEET.teeY);
        s.vx = th.vx; s.vy = th.vy; s.spin = th.spin;
      } else {
        s = playerDefault(); s.id = (t + 1) / 2;
      }
      all.push(s);
      slide(all, laneList, s, 1);
      if (t === 0) aiFirstAlive = !s.dead;
    }
    const alive = all.filter((s) => !s.dead).length;
    check(`balance: 4 alternating full-sweep stones, ${alive}/4 stay`, alive >= 3);
    check("balance: AI first stone stays on sheet", aiFirstAlive);
  }
  // full end simulation: alternate AI-style throws for both teams, swept
  const simRng = makeRng(1234);
  const stones = [], simLanes = [];
  for (let t = 0; t < 16; t++) {
    const team = t % 2;
    const plan = planAiShot({ stones, end: 3, thrown: t, hammer: 1, skip: SKIPS[12], score: [0, 0] }, simRng);
    const th = aiThrow({ skip: SKIPS[12] }, plan, simRng, e);
    const st = makeStone(team, (t >> 1) + 1, SHEET.hackX, SHEET.teeY);
    st.vx = th.vx; st.vy = th.vy; st.spin = th.spin;
    stones.push(st);
    slide(stones, simLanes, st, Math.min(1, SKIPS[12].sweep / 110));
  }
  check("full 16-stone end settles", !anyMoving(stones) && stones.length === 16);
  const el = document.getElementById("selftest");
  el.textContent = out.join("\n");
  document.title = out.every((l) => l.startsWith("PASS")) ? "SELFTEST PASS" : "SELFTEST FAIL";
}

// ---------- boot ----------
const stage = params.get("stage");
if (stage === "cover") stageCover();
else if (stage === "sweep") stageSweep();
else if (stage === "ladder") stageLadder();
else if (stage === "ledger") stageLedger();
else startMatch("championship");
if (params.get("selftest")) selfTest();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawScene(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
